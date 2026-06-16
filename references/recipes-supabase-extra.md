# Supabase 레시피 — 동네지배자 / 스트릭 / 토스포인트 / 연결끊기 (고급)

> ← 클라이언트·스키마·점수·리더보드 기본은 [recipes-supabase-core.md](recipes-supabase-core.md).

## 4. ⭐ "동네 지배자" + 몇 주 연속 지배 (`0004_rulers.sql`)

매주 마감 시 지역별 1위를 **지배자**로 스냅샷. 연속 지배 주차를 계산해 경쟁심을 자극.

```sql
create table if not exists public.rulers (
  region text not null,
  week_start date not null,          -- 그 주의 KST 월요일
  user_id uuid references public.profiles(id) on delete set null,
  nickname text,
  points int,
  primary key (region, week_start)
);
alter table public.rulers enable row level security;
create policy "지배자 공개 읽기" on public.rulers for select using (true);

-- 지난 주 지역별 1위를 지배자로 확정(멱등 — 여러 번 호출 안전). 스케줄러(pg_cron)나 진입 시 lazy 호출.
create or replace function public.crown_previous_week()
returns void language plpgsql security definer set search_path=public as $$
declare v_week date := (date_trunc('week', now() at time zone 'Asia/Seoul') - interval '7 day')::date;
begin
  insert into public.rulers(region, week_start, user_id, nickname, points)
  select s.region, v_week, s.user_id, p.nickname, s.pts
  from (
    select region, user_id, sum(amount)::int pts,
           row_number() over (partition by region order by sum(amount) desc) rn
    from public.scores
    where region is not null
      and created_at >= (v_week::timestamp) at time zone 'Asia/Seoul'
      and created_at <  ((v_week + 7)::timestamp) at time zone 'Asia/Seoul'
    group by region, user_id
  ) s
  join public.profiles p on p.id = s.user_id
  where s.rn = 1
  on conflict (region, week_start) do nothing;   -- 멱등
end; $$;

-- 현재 지배자(=지난 주 확정 1위) + 연속 지배 주차
create or replace function public.ruler_status(p_region text)
returns table(nickname text, user_id uuid, weeks_in_a_row int, since date)
language plpgsql security definer set search_path=public stable as $$
declare v_uid uuid; v_nick text; v_streak int := 0; v_since date; r record;
begin
  select user_id, nickname into v_uid, v_nick from public.rulers
   where region = p_region order by week_start desc limit 1;
  if v_uid is null then return; end if;
  for r in select user_id, week_start from public.rulers
            where region = p_region order by week_start desc loop
    exit when r.user_id is distinct from v_uid;
    v_streak := v_streak + 1; v_since := r.week_start;
  end loop;
  return query select v_nick, v_uid, v_streak, v_since;
end; $$;
```

UI 카피 예: `"이번 주 강남구 지배자 ⚡{닉네임} ({n}주 연속)"`, `"이번 주 1위에 {x}P 부족! 📺 광고 보고 추격하기"` → **순위 위협 → 자발적 광고**.

## 5. 스트릭 (연속 출석) (`0005_streak.sql`)

```sql
alter table public.profiles add column if not exists streak int default 0;
alter table public.profiles add column if not exists last_checkin date;

create or replace function public.daily_checkin()
returns table(streak int, is_new boolean)
language plpgsql security definer set search_path=public as $$
declare v_uid uuid := auth.uid(); v_today date; v_last date; v_streak int;
begin
  if v_uid is null then raise exception '로그인이 필요해요.'; end if;
  v_today := (now() at time zone 'Asia/Seoul')::date;
  select last_checkin, streak into v_last, v_streak from public.profiles where id = v_uid;
  if v_last = v_today then return query select v_streak, false; return; end if;          -- 오늘 이미
  v_streak := case when v_last = v_today - 1 then coalesce(v_streak,0) + 1 else 1 end;   -- 연속/리셋
  update public.profiles set streak = v_streak, last_checkin = v_today where id = v_uid;
  return query select v_streak, true;
end; $$;
```

스트릭은 **잃을 게 생기는 구조**(손실 회피) → 매일 복귀 → 매일 광고 노출. "스트릭 살리기" 보상형 광고 게이트와 결합 가능.

## 6. (나중에) 토스포인트 현금 보상 — 중복지급 방지

현금 전환 단계에서만. 콘솔 프로모션 API + **유저키 기준 멱등 지급**(커뮤니티 최다 빈출 이슈).

```sql
create table if not exists public.point_grants (
  id bigint generated always as identity primary key,
  user_key text not null,            -- 토스 user key
  idem_key text not null,            -- 'weekly_ruler:강남구:2026-06-08' 같은 1회성 키
  amount int not null,
  granted_at timestamptz default now(),
  unique (user_key, idem_key)        -- 같은 사유 중복 지급 차단
);
```
지급은 Edge Function에서 `point_grants` insert(중복 시 충돌→스킵) 성공 시에만 프로모션 API 호출.

## 7. 회원탈퇴(연결 끊기) & Realtime

- 토스 "연결 끊기" 처리 = `toss-disconnect` Edge Function 패턴(`{referenceApp}/supabase/functions/toss-disconnect` 있으면 참조). 모든 테이블 `on delete cascade`.

### 연결 끊기 통지 콜백 (콘솔 등록 unlink URL)

토스 콘솔에 **unlink 콜백 URL**(GET/POST, **Basic Auth** 보호)을 등록하면, 토스가 `referrer`로 연결 끊기 사유를 통지합니다. `referrer`는 다음 세 가지:

| referrer | 의미 | 처리 |
|---|---|---|
| `UNLINK` | 로그아웃 | 세션 무효화(데이터는 보존 가능) |
| `WITHDRAWAL_TERMS` | 서비스 연결 해제 | 우리 서비스 측 연결만 해제 |
| `WITHDRAWAL_TOSS` | 토스 탈퇴 | 데이터/세션 삭제 |

> ⚠️ **`removeByUserKey` / `removeByAccessToken`은 파트너 서버가 호출하는 토스 REST API**입니다(클라 SDK 메서드가 아님). 서버에서 호출하세요. 또한 **연결 끊기 후에도 동일 사용자가 재연결하면 `userKey`가 동일하게 유지될 수 있으므로**, 삭제 핸들러는 반드시 **멱등**(여러 번 호출/재연결에도 안전)하게 작성합니다.

```ts
// 콘솔 등록 unlink 콜백 핸들러 (파트너 서버 측, GET/POST + Basic Auth)
function verifyBasicAuth(authHeader: string | null): boolean {
  if (!authHeader?.startsWith("Basic ")) return false;
  const [user, pass] = atob(authHeader.slice(6)).split(":");
  return user === UNLINK_BASIC_USER && pass === UNLINK_BASIC_PASS;
}

export async function handleUnlink(req: Request) {
  if (!verifyBasicAuth(req.headers.get("authorization"))) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { referrer, userKey } = await parseUnlinkPayload(req); // GET=query, POST=body

  switch (referrer) {
    case "UNLINK":            // 로그아웃: 세션만 무효화
      await invalidateSessions(userKey);
      break;
    case "WITHDRAWAL_TERMS":  // 서비스 연결 해제
      await removeServiceLink(userKey);   // 멱등: 이미 해제돼 있어도 OK
      break;
    case "WITHDRAWAL_TOSS":   // 토스 탈퇴: 데이터/세션 삭제
      await deleteUserData(userKey);      // 멱등: profiles on delete cascade
      await invalidateSessions(userKey);
      break;
    default:
      return new Response("Unknown referrer", { status: 400 });
  }
  return new Response("OK", { status: 200 });
}
```

- 리더보드 실시간: `supabase.channel('lb').on('postgres_changes', {event:'INSERT', schema:'public', table:'scores'}, refetch).subscribe()`.
- 함수는 `supabase/config.toml`에서 외부호출용 `verify_jwt = false`.
