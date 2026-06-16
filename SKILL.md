---
name: ait-app-factory
description: >-
  앱인토스(토스) 미니앱을 아이디어 발상 → 기획 → 프로젝트 생성(create-ait-app) → 게이미피케이션·광고 수익 구현 →
  검증 → 심사 제출 자료(앱 이름/부제/상세설명/키워드 Word + 600×600 아이콘 + 1932×828 썸네일) → GitHub
  포트폴리오 배포까지 한 번에 끝내는 원스톱 공장(factory) 스킬. 사용자가 "토스 미니앱을 새로 만들어줘 / 앱인토스 앱 기획하고
  구현해줘 / 광고 수익 나는 미니앱 찍어줘 / 심사 자료랑 아이콘 만들어줘" 같은 요청을 할 때 사용해요.
  Use for end-to-end creation of a revenue-optimized, gamified Apps-in-Toss WebView mini-app.
---

# 앱인토스 미니앱 공장 (AIT App Factory)

> **목표:** 스킬 한 번 호출로 **아이디어 → 기획 → 생성 → 구현 → 검증 → 심사 자료 → 배포**까지 원스톱.
> 10대 / 20~30대 / 40~50대가 **자발적으로 광고를 보게 만드는 게이미피케이션 루프**로 **안정적인 광고 수익**을 내는
> 미니앱을 빠르게 "찍어내는" 것이 이 스킬의 존재 이유예요.

이 스킬은 작성자의 참조 앱(`{referenceApp}`, 예: 돛단배)에서 검증된 실제 코드 패턴을 재사용해요.
**핵심 코드·SQL·README 템플릿은 `references/`에 모두 인라인**되어 있어, 참조 앱이 없는 다른 컴퓨터에서도 그대로 동작해요.
> ⚠️ **공유/이식 주의:** 이 스킬은 작성자 환경(경로·깃 계정·이메일)에 기본값이 맞춰져 있어요. 다른 사람/컴퓨터에서 쓸 땐 **반드시 아래 Phase 0(환경 설정)을 먼저** 거쳐 `config.local.json` 값으로 치환하세요. (배경: [[next-apps-roadmap]])

---

## 0. 핵심 원칙 (모든 결정의 기준)

1. **광고 수익 극대화 = 보상형(rewarded) 광고를 코어 루프의 게이트로.** 배너는 보조, 전면(interstitial)은 자연스러운 전환 지점에서만.
   자세한 가중치/배치 규칙은 `references/playbook-monetization.md`.
2. **현금 보상은 지금 안 줘요.** 초기 비용 0. 도파민은 **가상 보상**(레벨·랭크·칭호·수집·스트릭·코스메틱 가챠)으로 만들고,
   광고 수익이 안정되면 그때 실제 토스포인트로 전환(서버 유저키 기준 중복지급 방지). → `playbook-monetization.md`의 "보상 사다리".
3. **심사(검수) 리스크를 0에 가깝게.** <!-- mirror of playbook-monetization.md §3.0 (단일 출처) --> **금칙어 전체 목록(사행성·가챠·만남)은 `playbook-monetization.md` §3.0 참조** — 카피·인앱·스토어 전부 0건. 만남·연애·1:1채팅 프레이밍 금지(과거 "소개팅" 분류로 반려된 적 있음),
   토스 네이티브(만보기·행운퀴즈·출석)와 **메커니즘** 중복 금지(카피 한 줄 차별로는 부족). **기본 템플릿 = 결정형 보상 + 수집/도감 경제(가챠 없음). 등급 가중 가챠는 미드코어 opt-in 모듈로만**(확률 공개 + GRAC 자체등급분류 게이트 뒤, 아래 §4). 체크리스트는 `references/review-submission.md`.
4. **그레이스풀 디그레이데이션.** 광고/Supabase 키가 비어 있어도 브라우저에서 흐름이 끊기지 않게(개발 편의). 실제 코드 패턴은 `references/recipes-integration-core.md`.
5. **다작.** 한 앱에 과투자하지 말고 MVP를 빠르게 출시 → 지표 보고 키울지 결정. 공통 지표 이벤트는 모든 앱에 동일하게 심어요.

---

## ⚙️ Phase 0 — 환경 설정 로드 (어떤 작업이든 가장 먼저)

> 작성자 환경(작성자 고정값: GitHub `garsu-garsu`, `market.infocar@gmail.com`)과 **다른 사람/컴퓨터**는 경로·깃 계정·이메일이 달라요. 그래서 **어떤 작업이든 가장 먼저** `config.local.json`으로 환경값을 확정해요. (이 Phase 0를 건너뛰면 이후 모든 경로·명령이 틀어져요.)

1. 스킬 폴더의 **`config.local.json`**(이 SKILL.md와 같은 폴더)을 읽어요.
   필드: `os` · `workspaceRoot` · `skillRoot` · `git.{host,owner,commitName,visibility}` · `supportEmail` · `referenceApp` (각 의미는 `config.example.json`의 `_help`).
2. **파일이 없으면**: `config.example.json`을 참고해 아래를 사용자에게 물어 `config.local.json`을 만든 뒤 진행 —
   - 앱을 만들 폴더 `workspaceRoot` + OS(`os`)
   - GitHub 사용자/조직 `git.owner`, 커밋 이름 `git.commitName`, 공개여부 `git.visibility`
   - 심사용 고객센터 이메일 `supportEmail`
   - (선택) 참조 앱 경로 `referenceApp` — 없으면 빈 값
3. 이후 이 문서의 자리표시자 **`{workspaceRoot}` · `{skillRoot}` · `{git.owner}` · `{git.commitName}` · `{git.visibility}` · `{supportEmail}` · `{referenceApp}`** 를 config 값으로 치환해 실행.
4. **OS 적응:** 아래 명령은 **mac(zsh) 기준**이에요(예: `workspaceRoot=/Users/me/dev`, `cd ~/dev`, 슬래시 경로). `os`가 mac이면 그대로, Windows(git-bash)면 **부록 A**의 대안 예시(`C:/AIT`, `cd /c/AIT`, 역슬래시)로 치환하세요.

> 자리표시자 빠른 참조: `{workspaceRoot}`=앱 생성 폴더 · `{skillRoot}`=이 스킬 폴더(assets 실행) · `{git.owner}`=깃 계정 · `{supportEmail}`=고객센터 이메일 · `{referenceApp}`=참조 앱(있으면).

---

## 1. 실행 흐름 한눈에

```
Phase 0  환경 설정 로드       → config.local.json  (없으면 사용자에게 묻고 생성 — 경로·깃·이메일)
Phase 1  아이디어 발상·수렴   → references/playbook-ideation.md  (발산 15+ → 점수화 → Top3 → 사용자 확정)
Phase 2  기획서 작성          → {앱폴더}/기획.md
Phase 3  프로젝트 생성        → npx create-ait-app {slug}  + 자산 이식(recipes-integration-core.md)
Phase 4  구현                 → 코어 루프 + 광고 게이트 + 가상 보상 (+ Supabase: recipes-supabase-core.md)
Phase 5  검증                 → tsc / lint / build / Playwright 스모크 + 심사 셀프오딧
Phase 6  심사 자료 생성       → assets/gen-submission-doc.mjs (Word) + assets/gen-icon-thumbnail.mjs (아이콘·썸네일)
Phase 7  Git 배포({git.owner}) → 포트폴리오 README(readme-portfolio.md) + 스크린샷/데모 + gh repo push
```

> **인터랙션 정책(멈춤 지점):** ① Phase 1 **아이디어 1회 확정**(AskUserQuestion), ② Phase 3 **`create-ait-app` 마법사가 비대화형으로 안 풀릴 때만**(TTY 필요 시 — 1차 경로인 템플릿 직접 materialize가 막혔을 때 한정), ③ Phase 7 **푸시 직전 1회 확인**.
> 나머지는 자율 진행해요(반자율 — 본질적으로 사람/실환경이 필요한 단계는 명시적으로 멈춤). 사용자가 데모/아이디어/데모그래픽을 이미 지정했으면 Phase 1 확정도 생략 가능.

---

## 2. 시작 전 입력 정리

스킬 호출 시 사용자 메시지에서 아래를 추출하고, 없으면 기본값으로 진행(필요 시 Phase 1 확정 질문에 포함):

| 입력 | 설명 | 기본값 |
|---|---|---|
| `slug` | 영문 kebab 폴더/패키지명 (`{workspaceRoot}/{slug}`, git repo명) | 아이디어 확정 후 자동 제안 |
| `displayName` | 화면 노출 한글 앱 이름 (≤20자) | 기획에서 결정 |
| 타깃 | 10대 / 20~30대 / 40~50대 / 상관없음 (※토스 미니앱은 **14세+ 노출**(받은 등급 기준, 파트너가 콘솔에서 직접 설정 불가) → **미성년 실유저가 있을 수 있으니 '전 유저 성인' 전제 금지·미성년 부적합 설계 금지**. "10대" 타깃은 감성/톤뿐 아니라 실제 미성년 보호도 고려) | 상관없음(발산 시 전 세대) |
| 백엔드 | 리더보드·로그인·동네지배자 등 경쟁요소 필요? | 코어 루프가 경쟁/저장 필요하면 Supabase, 아니면 클라이언트만 |
| 테마 | 사용자가 특정 소재를 줬으면 | 자유 |

---

## 3. Phase별 상세

### Phase 1 — 아이디어 발상 → 수렴
1. `references/playbook-ideation.md`를 읽고, **발산 프롬프트**로 렌즈×세대×안전테마 조합 **15개 이상** 발산.
2. 각 아이디어를 5축으로 점수화: **광고수익성 · 심사리스크(역) · 구현난이도(역) · 리텐션 · 바이럴**.
3. Top 3 추천(1위 강추) + 각 한 줄 코어루프·광고전략·심사리스크 요약.
4. **AskUserQuestion 1회**로 확정(첫 옵션 = 추천 "(추천)"). 사용자가 이미 아이디어를 줬으면 이 단계는 검증만.
5. (ultracode 옵션) 더 풍부한 발산을 원하면 Workflow로 5렌즈 병렬 발산 + 심사관 검증 후 수렴해도 됨.

> ✅ 산출: 확정 아이디어 1개 + 한 줄 컨셉 + 타깃 세대 + 백엔드 필요 여부 + `slug`/`displayName` 후보.

### Phase 2 — 기획서
`{workspaceRoot}/{slug}/기획.md`에 자기완결형 1-pager 작성(`playbook-ideation.md`의 기획 템플릿 사용). 반드시 포함:
- **코어 루프** 다이어그램(그라인드 → 가상보상 → 수집/랭크 → 복귀)
- **광고 배치 지도**: 어느 액션에 보상형/전면/배너를 붙이는지 (`playbook-monetization.md`의 게이트 규칙 준수)
- **가상 보상 경제**: 재화·레벨·칭호·수집·스트릭 설계(현금 0). 나중에 토스포인트로 전환할 지점 표시.
- **리텐션·바이럴**: 일일 리셋/스트릭/푸시/공유 카드 중 최소 2개
- **(백엔드 시) 데이터 모델**: 리더보드/동네지배자/스트릭 스키마 (`recipes-supabase-core.md`)
- **심사 차별점**: 토스 네이티브와 안 겹치는 한 줄 + 사행성/만남 회피 확인
- **KPI 이벤트**: `signup_complete / ad_rewarded / ad_interstitial_shown / ad_banner_impression / share_completed / notify_consent` + 앱 고유 이벤트
- **kill / scale 임계(숫자 강제)**: 출시 후 판단 기준을 **수치로 명시**. 예) `kill: D1 리텐션 < X% 또는 ARPDAU < $Y (14일 시점)면 폐기`, `scale: D7 ≥ Z% & ARPDAU ≥ $W면 토스포인트 전환·확장`. (값은 방향성 기본치 — 실행 루프 본체는 `references/postlaunch-loop.md`에 위임.)

### Phase 3 — 프로젝트 생성 & 자산 이식

> ⚠️ **비대화형 차단 주의:** `create-ait-app`은 **TTY 마법사**라 에이전트가 Bash로 그냥 실행하면 stdin 프롬프트에서 **무한 대기(hang)**해요. 아래 **1차 경로(materialize)** 를 기본으로 쓰고, 마법사는 비대화형 확인이 끝난 뒤에만.

**1차 경로 — 레시피 템플릿 직접 materialize (권장, 자기완결형·비대화형):**
`references/recipes-integration-core.md`의 `package.json`/디렉터리 구조/Provider 코드는 자기완결형이라, 마법사 없이 `{workspaceRoot}/{slug}/`에 폴더·`package.json`·`src/` 골격을 **직접 생성**하고 `npm install` → 곧바로 Phase 4로. (참조 앱·마법사 불필요.)

**2차 경로 — `create-ait-app` 마법사 (TTY 필요, 비대화형 플래그 확인 후):**
```bash
cd {workspaceRoot}                  # mac(zsh) 기준. Windows는 부록 A 참고
timeout 60 npx create-ait-app --help </dev/null   # 먼저 비대화형 플래그(--template/--yes 등) 존재 확인
# 비대화형 플래그가 있으면: npx create-ait-app {slug} --yes --template <...>  (플래그명은 --help 결과대로)
# 비대화형 플래그가 없으면 → 인터랙션 정책 멈춤 지점 ②: 사용자에게 TTY에서 직접 실행 요청
cd {slug} && npm install
```
**마법사가 뜰 때 응답 가이드** (TTY에서 사용자가 응답 / 비대화형 플래그로 매핑):
- **(a) TDS(토스 디자인 시스템) 사용 여부** — 비게임 WebView 앱은 **on이 기본**(토스 네이티브 룩&필 + 접근성). 캔버스/픽셀 게임 중심이면 off도 가능.
- **(b) AI 도구 선택** — `Cursor` / `Claude Code` / `Codex` / `none` 중 사용 환경에 맞게(Claude Code 단독이 아님). 잘 모르면 `none`으로 두고 나중에 붙여도 됨.
- **(c) 예제 코드 멀티셀렉트** — `iap`(인앱결제) · `iaa`(인앱광고)를 코어 루프에 필요한 만큼 **둘 다 또는 필요한 것만** 선택. 광고 수익이 핵심이면 최소 `iaa`는 포함.
- 템플릿 베이스: Granite + React18 (+ 선택 시 TDS·iap·iaa 예제).

**`granite.config.ts` 필수 필드** — 생성 직후 **실제 파일을 Read로 먼저 확인**한 뒤 채워요. `create-ait-app@0.0.2`는 초기 버전이라 스키마가 바뀔 수 있어, 아래 의미를 실제 키 이름에 매핑하세요:
- **top-level `appName` = `{slug}` 전용**(패키지/앱 식별자 — 콘솔 등록 식별자와 일치).
- **화면 노출 한글명 단일 출처 = `brand.displayName`** — 콘솔 등록명과 **글자 하나까지 정확히 일치**. ⚠️ **이 불일치가 심사 반려 1위 원인**(displayName은 `brand.displayName` 한 곳에만 두고 다른 곳에서 중복 정의 금지).
- **`icon` 미입력 시 배포 빌드 실패** — 아이콘 경로/필드를 반드시 채워요(Phase 6에서 생성한 600×600 사용).
- (그 외) `brand.primaryColor`(타깃 팔레트), `navigationBar.withBackButton:true` 등은 실제 스키마에 존재하면 설정.
- `.env.example` 작성: `VITE_AD_GROUP_ID_BANNER/_INTERSTITIAL/_REWARDED`, (백엔드 시)`VITE_SUPABASE_URL/_ANON_KEY`, (푸시 시)`VITE_NOTIFY_TEMPLATE_CODE`. 그대로 `cp .env.example .env`.
- **공통 자산 이식**(`references/recipes-integration-core.md` 그대로 복붙·소폭 수정):
  `src/lib/env.ts`, `src/lib/analytics.ts`, `src/lib/tossEnv.ts`,
  `src/hooks/useAdGate.ts`(보상형 게이트), `src/hooks/useInterstitialAd.ts`(빈도 전면), `src/components/BannerAd.tsx`,
  `src/data/share.ts`. **인앱광고/결제 예제**(`useInAppAds`, `useInAppPurchase`, `InAppAdsPage`, `InAppPurchasePage`)는 템플릿에 포함되어 있으니 코어 루프에 맞게 재활용.
- `main.tsx`: `<TDSMobileAITProvider brandPrimaryColor={config.brand.primaryColor}>`로 감쌈(템플릿 기본).

### Phase 4 — 구현
- **코어 루프**를 TDS 컴포넌트로 구현(`references/recipes-integration-core.md`의 TDS Provider·컴포넌트 예시 참조: Button/Top/ListRow/BottomSheet/Toast/Result 등).
- **광고 게이트 도파민 루프**(핵심): `recipes-integration-core.md`의 "ad-gated loop" 패턴.
  - 진행/해금/재도전/2차기회 = `useAdGate().watchThen(onReward, 'context')`
  - 화면 전환 가끔 = `useInterstitialAd().maybeShow(onContinue, 'context')`
  - 탭 화면 하단 = `<BannerAd slot="..."/>` (한 화면 1개만)
- **가상 보상 경제**: 클라이언트(또는 Supabase)로 재화/레벨/수집/스트릭 상태 관리. 현금 0.
- **(백엔드 시)** `supabase/migrations/000X_*.sql`로 리더보드/동네지배자/주간윈도우/스트릭/KST리셋 구현(`recipes-supabase-core.md` 기본 + `recipes-supabase-extra.md` 지배자/스트릭). 토스 로그인 필요하면 `toss-auth` Edge Function 패턴 이식.
- **분석 이벤트** 심기(`analytics.ts`의 `track`/`trackScreen`).

### Phase 5 — 검증 (Goal-driven, 통과까지 루프)
```bash
npx tsc --noEmit          # 타입
npm run lint              # eslint
npm run build             # vite/ait 빌드 (.ait 산출)
```
- **Playwright 스모크 + 스크린샷**: `{referenceApp}/scripts/screenshots.mjs` 패턴(참조 앱이 있으면 참고, 없으면 동일 패턴으로 새로 작성)을 앱 플로우에 맞게 변형해 `dev` 서버 띄우고 전 화면 캡처(→ README/심사용). 다음을 **반드시 포함**:
  - **(a) 흰 화면 감지** — 루트 화면의 **특정 요소 존재를 assert**(예: 코어 루프 버튼/타이틀 `await expect(page.getByRole(...))`). **빌드 통과 ≠ 동작 완료** — 런타임 에러로 빈 화면이 떠도 빌드는 통과해요.
  - **(b) 모바일 뷰포트 고정** — `viewport: { width: 390, height: 844 }`, `deviceScaleFactor: 3`, `isMobile: true`, `hasTouch: true`. 캡처 직전 `await page.evaluate(() => document.fonts.ready)`로 폰트 로드 대기(폰트 깜빡임/레이아웃 밀림 방지).
  - **(c) 라우팅 경로 일치** — Granite **파일 기반 라우팅**의 실제 경로(예: `src/pages/...`)와 스모크가 방문하는 URL 경로가 일치하는지 검증(존재하지 않는 경로 방문 시 404/빈 화면).
  - **safe-area / dvh:** `100dvh` 무조건 적용 금지. 종료 얼럿·safe-area·뷰포트 높이 동작은 **실기기(토스 앱) 검증 필수**로만 기록(로컬 브라우저 결과를 신뢰하지 않음). 상세 배경은 `recipes-integration-core.md`.
- **심사 셀프오딧**: `review-submission.md`의 거부-리스크 자가점검 통과.
- 실패 시 고치고 다시 — 빌드/타입/린트 **모두 통과** + 흰 화면 assert 통과가 완료 기준.
- **🛑 무한루프 방지 게이트:** 동일 검증(빌드/타입/린트/스모크)이 **3회 연속 실패**하면 루프 중단 → **에러 원문 그대로** + 원인 추정·대안 **3가지**(원인 분석 / 대안 API·설정 / 우회 경로) 제시 후 사용자 선택 요청(ai-failure-patterns #6 준용). 같은 방법 4회째 재시도 금지.

> **🚪 출시 게이트 (Phase 5 통과 후, Phase 7 푸시 직전 필수 확인):**
> - **번들 크기:** `.ait` **압축 해제 기준 100MB 이하**. 초과하면 대용량 리소스를 CDN으로 분리하거나 지연 로딩(lazy import)으로 초기 번들에서 제외.
> - **검수 요청 전 테스트 최소 1회** 실행(빌드 + 스모크).
> - **검수 소요:** 영업일 기준 **최대 3일** — 일정에 반영.
> - **출시 후 라이브 검증:** CORS · 네트워크 호출 · 권한(위치/알림) · 로그인 유지(세션 지속) · **실결제** 흐름을 실제 출시 환경에서 다시 확인(샌드박스·로컬과 다를 수 있음).

### Phase 6 — 심사 제출 자료 생성
모두 `{workspaceRoot}/{slug}/submission/`에 출력. (콘솔 심사에 등록할 고객센터 이메일 = `{supportEmail}`)
1. **앱 정보 Word 문서**: `node {skillRoot}/assets/gen-submission-doc.mjs --config submission.json --out submission`
   - 입력 JSON(앱명 KO/EN ≤20자, 부제 KO/EN ≤20자, 상세설명 ≤500자, 키워드 10개)을 만들고 **글자수 검증 후** `.docx` 생성. 규격·예시·키워드 전략은 `review-submission.md`.
2. **아이콘 600×600 + 썸네일 1932×828**: `node {skillRoot}/assets/gen-icon-thumbnail.mjs --slug {slug} --out submission`
   - Playwright(Chromium)로 SVG/HTML을 **정확한 픽셀**로 렌더→PNG. 여백/라운드 없는 아트워크 600×600, 마케팅 썸네일 1932×828. 디자인 방향은 `review-submission.md`의 팔레트/타이포 가이드.
   - 사전: 해당 프로젝트나 스킬 폴더에 `playwright`가 있어야 함(create-ait-app 템플릿에 보통 포함). 없으면 `npm i -D playwright` 후 `npx playwright install chromium`.
3. **개인정보처리방침 + 이용약관 (형식 반려 방지)**: `submission/privacy-policy.md` · `submission/terms.md` 생성(수집 항목·보관·연결끊기·고객센터 `{supportEmail}` 명시). ⚠️ **제출 형식은 서비스 유형별로 다름** — 콘솔 기본 앱정보 등록 필드엔 방침 URL 전용 칸이 확인되지 않고(앱이름·고객센터·로고/썸네일 등만), 채팅·중고거래 등 일부 서비스는 **약관(개인정보처리방침 포함)을 채널톡으로 제출**해요. **GitHub Pages 등 외부 호스팅 URL 인정 여부는 공식 문서에 미규정** → 방침을 외부 URL로 둘지/앱 내 포함할지/콘솔·채널톡 제출인지는 **콘솔 채널톡 또는 `cert.support@toss.im` 문의로 확정 필요**(GitHub Pages 가능을 사실로 단정 금지). 게임이면 **자체등급분류증명서(PDF) 또는 스토어 URL + 자체등급분류 정보를 콘솔 제출**(GRAC) — 권한·절차는 사용자 확인 필요.
4. **🚪 출시 게이트 — `node {skillRoot}/assets/verify-release.mjs` 실행 후 통과해야 Phase 7로**(스크립트는 fe-security 작성). 번들 100MB·보상 멱등·금칙어 grep·산출물 누락을 일괄 점검.

### Phase 7 — Git 배포 ({git.owner}) + 포트폴리오 README
1. **포트폴리오 README**: `references/readme-portfolio.md` 템플릿으로 `README.md` 작성(뱃지·데모GIF·아키텍처 mermaid·기술스택·엔지니어링 하이라이트·심사/안전·로컬실행·구조·로드맵). 최신 트렌드 + 1인 풀스택 서사 강조.
2. **데모/스크린샷**: Phase 5 스크린샷을 `screenshots/`에, (선택) `{referenceApp}/scripts/make-demo.mjs` 패턴(있으면)으로 `docs/demo.gif`.
3. **`.gitignore`** 확인(`.env`, `node_modules`, `dist`, `*.ait` 제외). 시크릿 절대 커밋 금지.
4. **푸시 (outward-facing → 직전 1회 확인)**:
   ```bash
   git init && git add -A
   git -c user.name={git.commitName} commit -m "Initial commit: {displayName} 미니앱"
   ```
   - **`gh` CLI 분기** — mac은 `gh`가 기본 설치돼 있지 않을 수 있어요. 먼저 `gh auth status`:
     - **성공 + `{git.owner}` 로그인 확인** → `gh repo create {git.owner}/{slug} --{git.visibility} --source=. --remote=origin --push`
     - **다른 계정으로 로그인** → 사용자에게 `! gh auth login` 요청 후 위 명령.
     - **`gh` 미설치(command not found)** → `brew install gh` 후 `gh auth login`, **또는** 웹에서 빈 레포 먼저 생성하고 수동 push:
       ```bash
       git remote add origin {git.host}:{git.owner}/{slug}.git   # https면 https://{git.host}/{git.owner}/{slug}.git
       git branch -M main && git push -u origin main
       ```
   - 커밋 메시지 끝에 `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`.

---

## 4. 가드레일 (반드시 지킬 것)

- **광고 정책:** 한 화면에 배너 **1개**. 보상형은 사용자가 "보겠다"고 선택한 게이트에만. 전면은 자연 전환 지점, 1~3분 세션이면 **세션당 ≤1**. **배너 여러 개 쌓기 금지**(정책·UX 위반). 근거·대안은 `playbook-monetization.md`.
- **사행성 금지:** <!-- mirror of playbook-monetization.md §3.0 (단일 출처) --> 금칙어 0건(카피·**인앱**·스토어 전부) — **전체 목록은 `playbook-monetization.md` §3.0**. 보상은 "참여/달성 보상", **가상**만. **⭐ 광고 보상은 '결정적(deterministic)'으로만**(`+1/2배/+N회/연속 지키기` ✅ · `확률↑·리롤·더 좋은 상자` ❌). **기본=결정형+수집/도감(가챠 없음); 등급 가중 가챠는 opt-in 모듈로만 + 확률(드롭률) 공개 + GRAC 게이트.** "꽝 없음"은 면죄부 **아님**. (토스 미니앱은 **14세+ 노출** → 미성년 보호 측면에서도 가챠 기본 OFF가 안전.)
- **만남·연애·1:1채팅 프레이밍 금지** (이름·부제·설명·스크린샷 전부).
- **보상 적립 멱등성(가상 포함):** 가상 보상도 **멱등키(event-id/user-key+action)로 재지급·이중지급 방지**. `watchThen` 보상 콜백·`add_points`류는 동일 보상 1회만 반영(TOCTOU 레이스 차단). 현금은 추가로 서버 검증.
- **현금 0 (초기):** 실제 돈/토스포인트 지급은 광고 수익 안정화 후. 그 전까지 가상 보상만. (클라 이벤트/빈-id 즉시지급은 **가상 전용**, 현금은 서버 검증+user-key dedup.)
- **토스 네이티브 중복 회피:** 만보기/행운퀴즈/**출석 앱테크**/소비분석과 **메커니즘**이 같지 않게(코어 동사·승리조건이 달라야). "출석/연속출석" 표현 금지 → "연속 기록".
- **연결끊기(회원탈퇴) = 서버:** `removeByUserKey`/`removeByAccessToken`은 **파트너 서버**가 호출하는 REST API(클라 콜백 아님). `toss-disconnect` Edge Function 패턴으로 구현(`recipes-supabase-extra.md`).
- **`removeByUserKey`/`removeByAccessToken`을 클라이언트 SDK 메서드/콜백으로 생성 금지** — 둘 다 **파트너 서버가 호출하는 REST API**예요. 클라에서 직접 호출하는 코드를 만들면 안 돼요.
- **동네/위치 = 개인정보 표면:** "동네" 리더보드는 **사용자 직접 선택(시/구) 기본**. 위치 권한 쓰면 개인정보처리방침 명시·최소수집, 몰래 수집 금지.
- **양산 주의(정책 봉쇄, 검증 2026-06):** 색만 바꾼 메커니즘 동일 클론은 중복/유사 서비스 반려. 더 나아가 토스는 **동일 워크스페이스 유사 핵심기능·동일 브랜드 다중 미니앱을 금지** + **외부 광고 네트워크 금지(토스 보상형/전면/배너만)** + **외부 리다이렉트·자사 앱 설치 유도 금지** → "클론 다수 + 상호 하우스애드 포트폴리오" 모델은 정책상 봉쇄돼요. 유입은 ASO·디스커버리 + **`intoss://` 내부 공유 딥링크**(`getTossShareLink`/`openURL`)로만. 양산은 렌즈·코어 동사·승리조건이 의미 있게 다른 변주로. (출처: `intro/guide.html`; 자사앱 추천 자체 허용은 채널톡 확인 — 검증 필요)
- **수치 면책:** eCPM·리텐션·빈도 숫자는 **방향성 참고치**(실광고는 토스 앱/샌드박스에서만 렌더 → 로컬 검증 불가). 정책 상한처럼 코딩 금지.
- **시크릿:** `.env`·인증서·service_role 키 커밋 금지. 공개 레포 전제(`SETUP.md`에 키 복구법 문서화).
- **시간 검증:** 일일/주간 리셋은 `getServerTime`/서버 타임스탬프 기준(클라 시계 신뢰 금지).

---

## 5. 산출물 체크리스트 (완료 정의)

- [ ] `{workspaceRoot}/{slug}/기획.md` — 코어루프·광고지도·보상경제·심사차별점
- [ ] 동작하는 프로젝트(`npx tsc --noEmit` / `npm run lint` / `npm run build` 통과)
- [ ] 브라우저 스모크 스크린샷(`screenshots/`)
- [ ] `submission/{slug}-앱정보.docx` (KO/EN 이름·부제 ≤20자, 설명 ≤500자, 키워드 10개 — 글자수 검증됨)
- [ ] `submission/icon-600.png` (600×600, 여백/라운드 없음)
- [ ] `submission/thumbnail-1932x828.png`
- [ ] `submission/privacy-policy.md` + `submission/terms.md` (제출 형식=서비스별·외부 URL 인정 여부 미규정 → 채널톡/`cert.support@toss.im` 확정) · (게임 시) 자체등급분류증명서·스토어 URL 콘솔 제출(GRAC)
- [ ] `verify-release.mjs` 출시 게이트 통과(번들 ≤100MB · 보상 멱등 · 금칙어 0 · 산출물 누락 0)
- [ ] 포트폴리오 `README.md` + (선택) `docs/demo.gif`
- [ ] `{git.host}/{git.owner}/{slug}` 푸시 완료

---

## 6. 참조 파일 (필요할 때 로드)

| 파일 | 언제 |
|---|---|
| `config.local.json` (없으면 `config.example.json`) | **Phase 0** — 환경값(경로·깃 계정·이메일·참조앱) 로드/생성 |
| `references/playbook-ideation.md` | Phase 1 발상·수렴, Phase 2 기획 템플릿 |
| `references/playbook-monetization.md` | Phase 2·4 광고 배치·보상 경제 설계 |
| `references/recipes-integration-core.md` | Phase 3·4 광고(보상형)·배너·TDS·Provider·도파민 루프 필수 레시피 |
| `references/recipes-integration-extra.md` | Phase 4 전면광고·공유·IAP(인앱결제) 상세 |
| `references/recipes-supabase-core.md` | Phase 4 클라이언트·토스로그인·스키마·점수·주간 리더보드 |
| `references/recipes-supabase-extra.md` | Phase 4 동네지배자·스트릭·토스포인트·연결끊기·Realtime |
| `references/review-submission.md` | Phase 5 심사 셀프오딧, Phase 6 자료 규격·아이콘/썸네일 가이드 |
| `references/readme-portfolio.md` | Phase 7 포트폴리오 README 템플릿 |
| `references/postlaunch-loop.md` | **출시 후** kill/iterate/scale 게이트 + calibration(향후 `ait-postlaunch` 스킬로 분리 예정) |
| `assets/gen-submission-doc.mjs` | Phase 6 Word 앱정보 생성 |
| `assets/gen-icon-thumbnail.mjs` | Phase 6 아이콘·썸네일 PNG 생성 |
| `assets/verify-release.mjs` | **Phase 6 출시 게이트** — 번들·보상 멱등·금칙어 grep·산출물 누락 일괄 점검(fe-security 작성) |

---

## 부록 A — Windows(git-bash) 대안 예시

본문은 mac(zsh) 기준이에요. `os`가 Windows면 경로·쉘 문법만 아래로 치환하세요(절차는 동일):
- `workspaceRoot`: `/Users/me/dev` → `C:/AIT` (작성자 기본값)
- Phase 3 `cd`: `cd ~/dev` → `cd /c/AIT`, 이후 `cd {slug}`
- 경로 구분자: 슬래시 유지(git-bash는 `/` 사용), 역슬래시 경로는 git-bash에서 `/c/...`로 표기
- Phase 7 `gh` 미설치 시: `brew install gh` 대신 [winget/공식 인스톨러](https://cli.github.com)로 설치하거나, 본문 수동 push 분기(`git remote add` → `git push`) 사용
