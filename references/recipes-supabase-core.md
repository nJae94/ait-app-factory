# Supabase 레시피 — 클라이언트 / 스키마 / 점수 / 리더보드 (기본)

> 📎 동네지배자·스트릭·토스포인트·연결끊기는 [recipes-supabase-extra.md](recipes-supabase-extra.md).

> 경쟁·저장이 필요한 앱(리더보드, "동네 지배자", 누적 수집)만 백엔드를 써요. 단순 클라이언트 게임은 `localStorage`로 충분.
> 모든 SQL은 **마이그레이션 파일**(`supabase/migrations/000X_*.sql`)로 관리. 패턴은 작성자 참조 앱(`{referenceApp}/supabase`, 있으면 참조)에서 검증됨 — **없어도 이 문서 SQL로 충분**.
> 시간 경계는 **항상 한국시간**: `date_trunc('day'|'week', now() at time zone 'Asia/Seoul')`. 클라 시계 신뢰 금지.

## 0. 클라이언트 (`src/lib/supabase.ts`)

```ts
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY, HAS_SUPABASE } from "./env";
export const supabase = HAS_SUPABASE ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
```
- 로그인: **토스 로그인**은 `toss-auth` Edge Function 패턴 이식(`{referenceApp}/supabase/functions/toss-auth` 있으면 참조, mTLS+AES-256-GCM). 브라우저 개발은 **익명 로그인** 폴백(`supabase.auth.signInAnonymously()`), 콘솔에서 Anonymous sign-in 활성화.
- "동네"는 토스 로그인 인구통계로 못 받으니, **사용자가 직접 선택**(시/구 드롭다운)하거나 `getCurrentLocation` 권한으로 1회 받아 `profiles.region`에 저장.

### 토스 로그인 정확한 흐름 (공식 login/develop.html 근거)

1. **클라(SDK)**: `appLogin()` 호출 → `authorizationCode` 수령(**10분 유효·1회용**). 이 값은 **즉시 서버로 전달**만 하고 클라에 보관하지 않음.
2. **서버**: `POST /generate-token`에 `authorizationCode` + `referrer`를 실어 호출 → `accessToken`(유효 **1h**) + `refreshToken`(유효 **14d**) 발급.
3. **서버**: 발급받은 `accessToken`으로 `/login-me` 호출 → `userKey` + PII(닉네임/연락처 등) 조회.
4. `accessToken`/`refreshToken`은 **서버에서만 보관**(클라로 반환 금지). 클라에는 세션(Supabase JWT 등)만 내려줌.

> ⚠️ **`generate-token`은 mTLS 클라이언트 인증서가 필요**합니다. 관리형 Supabase **Edge Function(Deno)은 클라이언트 인증서 기반 mTLS를 지원하지 않아** 이 단계를 단독 처리할 수 없어요. 따라서 **별도 mTLS 프록시(Express/API 게이트웨이 등)** 경로를 두고, Edge Function은 그 프록시를 호출하거나 토큰 교환 자체를 프록시에서 수행해야 합니다. **브라우저 개발 환경에서는 위 mTLS 흐름 없이 `signInAnonymously` 폴백**을 그대로 사용하세요.

## 1. 기본 스키마 + RLS (`0001_init.sql`)

```sql
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  toss_user_key text unique,
  nickname text,
  region text,                       -- "동네" (예: '서울 강남구')
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "본인 프로필 조회/수정" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "리더보드용 공개 읽기" on public.profiles
  for select using (true);          -- 닉네임/지역만 노출(민감정보 컬럼 두지 말 것)
```

## 2. 점수 누적 RPC (어뷰징 캡 포함) (`0002_scores.sql`)

클라가 점수를 직접 INSERT하지 못하게 **SECURITY DEFINER RPC로만** 적립. 일일 캡으로 봇/우회 폭주 제한.

```sql
create table if not exists public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  region text,
  amount int not null check (amount between 1 and 100),
  reason text,                       -- 'grind' | 'ad_bonus' | 'box' ...
  created_at timestamptz default now()
);
alter table public.scores enable row level security;
create policy "본인 점수 읽기" on public.scores for select using (auth.uid() = user_id);
create index on public.scores (user_id, created_at);

-- 오늘(KST) 적립 합계
create or replace function public.points_today(p_uid uuid)
returns int language sql security definer set search_path=public stable as $$
  select coalesce(sum(amount),0)::int from public.scores
  where user_id = p_uid
    and created_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
$$;

-- 적립 (일일 캡 = 어뷰징 방지. 광고 보상도 이 안에서)
create or replace function public.add_points(p_amount int, p_reason text default 'grind')
returns int language plpgsql security definer set search_path=public as $$
declare v_uid uuid := auth.uid(); v_region text; v_cap int := 500;
begin
  if v_uid is null then raise exception '로그인이 필요해요.'; end if;
  -- 캡 검사~insert를 사용자별로 직렬화(TOCTOU 방지). 동시 RPC가 같은 합계를 읽고 둘 다 통과해
  -- 일일 캡을 넘기는 레이스를 차단. 트랜잭션 종료 시 자동 해제. (null uid는 위에서 이미 차단)
  perform pg_advisory_xact_lock(hashtextextended('add_points:' || v_uid::text, 0));
  if p_amount < 1 or p_amount > 100 then raise exception '잘못된 적립값'; end if;
  if public.points_today(v_uid) + p_amount > v_cap then
    raise exception '오늘 적립 한도에 도달했어요.';
  end if;
  select region into v_region from public.profiles where id = v_uid;
  insert into public.scores(user_id, region, amount, reason) values (v_uid, v_region, p_amount, p_reason);
  return public.points_today(v_uid);
end; $$;
```

> ⚠️ **한계(정직하게):** 클라가 호출하는 적립은 100% 서버검증이 안 돼요(광고 시청 자체를 서버가 확인 못 함). 그래서 ① **일일 캡**으로 폭주를 막고, ② 핵심 보상은 **가상재화**라 현금 손실이 없게 설계해요. 현금(토스포인트) 전환 단계(§6)에서만 엄격 검증을 추가.

## 3. 주간 리더보드 (현재 순위) (`0003_leaderboard.sql`)

```sql
-- 이번 주(KST, 월요일 시작) 지역 내 순위
-- ⚠️ user_id(uuid)는 공개 리더보드에 노출하지 않아요(사용자 enumeration 표면 제거).
--    대신 `is_me`로 내 행만 표시 가능하게 하고, 내 순위 조회는 my_rank가 담당.
create or replace function public.weekly_standings(p_region text)
returns table(rank int, nickname text, points int, is_me boolean)
language sql security definer set search_path=public stable as $$
  with wk as (
    select s.user_id, sum(s.amount)::int as pts
    from public.scores s
    where s.region = p_region
      and s.created_at >= date_trunc('week', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'
    group by s.user_id
  )
  select (row_number() over (order by wk.pts desc))::int, p.nickname, wk.pts, (wk.user_id = auth.uid())
  from wk join public.profiles p on p.id = wk.user_id
  order by wk.pts desc
  limit 100;
$$;

-- 내 순위 한 줄 (user_id를 노출하지 않고 is_me로 본인 행 식별)
create or replace function public.my_rank(p_region text)
returns table(rank int, points int)
language sql security definer set search_path=public stable as $$
  select rank, points from public.weekly_standings(p_region) where is_me;
$$;
```

클라: `supabase.rpc('weekly_standings', { p_region })`. 실시간 갱신은 `scores` 테이블 Realtime 구독.
