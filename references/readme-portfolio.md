# 포트폴리오 README 템플릿 (Phase 7)

> `{git.host}/{git.owner}/{slug}`에 올릴 `README.md`. 최신 개발자 트렌드(뱃지·mermaid·접이식 하이라이트·데모GIF) + **1인 풀스택 서사**.
> 검증된 구조: 작성자 참조 앱의 README(`{referenceApp}/README.md`, 있으면 참고). 아래 `{{...}}`를 채우고 불필요한 섹션은 빼요(백엔드 없는 앱은 데이터 모델/아키텍처 축소).

## 작성 원칙
- **읽는 사람 = 채용/협업자.** "무엇을·왜·어떻게 혼자 다 했는가"가 30초 안에 보이게.
- 데모 GIF를 최상단에(없으면 스크린샷 그리드). 본문은 "엔지니어링 하이라이트"(접이식)로 의사결정·트레이드오프를 보여줌.
- 사행성/현금/광고-어그로 워딩은 README에도 쓰지 말 것(가상 보상·게이미피케이션으로 표현). 공개 레포이므로 시크릿/내부 키 언급 금지.
- 뱃지는 실제 스택만. mermaid는 GitHub에서 렌더됨.

---

## 템플릿

````markdown
<div align="center">

# {{이모지}} {{한글앱이름}} ({{EnglishName}})

**{{한 줄 컨셉 — 누가 무엇을 왜}}**

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
{{백엔드 시}}[![Supabase](https://img.shields.io/badge/Supabase-Postgres·RLS·Realtime-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Apps in Toss](https://img.shields.io/badge/Apps_in_Toss-WebView_MiniApp-0064FF?logo=toss&logoColor=white)](https://apps-in-toss.toss.im)

{{토스 앱 속 WebView 미니앱 한 줄 소개}}

<br />

### 🎬 데모

<img src="docs/demo.gif" alt="{{앱이름}} 데모" width="280" />

<sub>{{핵심 플로우 한 줄}}</sub>

</div>

---

## 📑 목차
- [한눈에 보기](#-한눈에-보기) · [스크린샷](#-스크린샷) · [핵심 기능](#-핵심-기능) · [기술 스택](#-기술-스택)
- [아키텍처](#-아키텍처) · [엔지니어링 하이라이트](#-엔지니어링-하이라이트) · [로컬 실행](#-로컬-실행) · [구조](#-프로젝트-구조) · [로드맵](#-로드맵)

---

## 🎯 한눈에 보기

> {{코어 루프 한 줄 — 그라인드 → 가상보상 → 랭크/수집 → 복귀}}

| | |
|---|---|
| **무엇을** | {{앱의 한 문장 정의}} |
| **어디서** | 토스 앱 내 미니앱 (3,000만 토스 유저 노출) |
| **누구를 위해** | {{타깃 세대 + 동기}} |
| **누가** | 1인 기획·개발 (프론트엔드 + {{백엔드/인프라}} + 게임경제 설계 + 운영 정책) |

---

## 📸 스크린샷

| {{화면1}} | {{화면2}} | {{화면3}} | {{화면4}} |
|:---:|:---:|:---:|:---:|
| ![](screenshots/01.png) | ![](screenshots/02.png) | ![](screenshots/03.png) | ![](screenshots/04.png) |

---

## ✨ 핵심 기능
- **{{코어 루프}}** — {{설명}}
- **{{게이미피케이션}}** — 레벨·수집·스트릭·{{동네 지배자 등}}으로 자발적 재방문 유도
- **{{광고 게이트}}** — 진행/2차기회를 보상형 광고로 해금(선택형, 강제 광고벽 없음)
- {{백엔드 시}}**실시간 리더보드** — Supabase Realtime로 순위 즉시 반영
- **{{리텐션}}** — 일일 리셋 / 스트릭 / 데일리 푸시

---

## 🛠 기술 스택

| 영역 | 사용 기술 |
|---|---|
| **언어** | TypeScript 5.7 (strict) |
| **프론트엔드** | React 18, Vite 6, Emotion |
| **디자인 시스템** | TDS Mobile (토스 디자인 시스템) |
| **플랫폼 SDK** | `@apps-in-toss/web-framework` (Granite 런타임 · WebView 브릿지 · 인앱광고/결제) |
| {{백엔드 시}}**백엔드** | Supabase — Postgres, Row Level Security, Realtime, Edge Functions(Deno) |
| **수익화** | 인앱 광고(보상형·전면·배너) — 게이미피케이션 기반 자발적 노출 |
| **품질** | ESLint(flat config), Prettier, Playwright(E2E 스크린샷 회귀) |
| **배포** | `ait build` → `.ait` 아티팩트 → `ait deploy` |

---

## 🏗 아키텍처
{{백엔드 있을 때만 — 없으면 이 섹션 생략하고 "클라이언트 상태 머신" 한 단락으로 대체}}

```mermaid
flowchart TD
    subgraph Client["📱 WebView 미니앱 (React + TDS)"]
        UI[화면/라우터/상태]
        SDK[Toss SDK · 광고 / 공유 / 로그인 / 푸시]
    end
    subgraph Supabase["☁️ Supabase"]
        DB[(Postgres + RLS)]
        RT[Realtime]
        Fn[Edge Functions: toss-auth · toss-disconnect]
    end
    UI -->|"점수·랭킹 (RLS·RPC)"| DB
    UI -->|구독| RT
    RT -->|순위 변동| UI
    SDK -->|보상형 광고 시청| UI
```

**설계 의도**
- 클라이언트는 **RLS + SECURITY DEFINER RPC** 뒤에서만 DB 접근 — 점수 위·변조 방지 + 일일 캡
- 광고는 **선택형 게이트**로 — 사용자가 가상 보상을 위해 자발적으로 시청 (강제 광고벽 없음)
- 일일/주간 경계는 **서버 시각(KST)** 기준 — 클라 시계 신뢰 안 함

---

## 💡 엔지니어링 하이라이트

<details open>
<summary><b>1. {{게임경제 — 자발적 광고 시청 루프}}</b></summary>

> {{광고를 강제하지 않고도 보게 만든 설계: 가상 보상을 광고 뒤에 배치, 순위 위협으로 동기 부여. 현금 보상 없이 도파민 루프를 구성한 의사결정.}}
</details>

<details>
<summary><b>2. {{서버 강제 점수·랭킹 (어뷰징 방지)}}</b></summary>

> {{점수 적립을 SECURITY DEFINER RPC로만 + KST 일일 캡으로 봇/우회 폭주 차단. '동네 지배자/연속 지배' 주간 스냅샷 멱등 처리.}}
</details>

<details>
<summary><b>3. {{그레이스풀 디그레이데이션}}</b></summary>

> {{광고/백엔드 키가 없어도 브라우저에서 흐름이 끊기지 않게 — isSupported 가드 + 빈 키 즉시 통과로 로컬 개발/둘러보기 보장.}}
</details>

<details>
<summary><b>4. {{앱별 고유 기술 결정}}</b></summary>

> {{예: dvh 안전 레이아웃, URL 없는 스택 라우터, Playwright 시각 회귀 등 — 해당되는 것만.}}
</details>

---

## 🚀 로컬 실행

```bash
npm install
cp .env.example .env   # 값은 비워둬도 '둘러보기'로 흐름 확인 가능
npm run dev
```
```bash
npm run build   # vite/ait 빌드 → .ait 아티팩트
npm run deploy  # 앱인토스 콘솔로 배포
```
{{백엔드 시}}백엔드(Supabase)·토스 로그인·배포 전체 절차는 **[`SETUP.md`](SETUP.md)** 참고.

---

## 📂 프로젝트 구조

```
src/
├─ lib/         env · analytics · tossEnv {{· supabase}}
├─ hooks/       useAdGate · useInterstitialAd {{· 게임 상태}}
├─ components/  BannerAd · {{공통 UI}}
├─ features/    {{화면별 모듈}}
{{백엔드 시}}supabase/  migrations(스키마·RLS·RPC) · functions(toss-auth · toss-disconnect)
scripts/       Playwright 스크린샷 · 데모 GIF
```

---

## 🗺 로드맵
- [ ] {{광고 그룹 ID 연결 → 수익화 활성화}}
- [ ] {{데일리 리마인드 푸시(스마트 발송)}}
- [ ] {{지표 안정화 후 토스포인트 보상 도입(서버 중복지급 방지)}}

---

<div align="center">

**개인 포트폴리오 목적으로 공개한 저장소예요.**
앱인토스 미니앱 · {{게임경제·풀스택}} · 운영 정책까지 1인 개발한 사례로 봐주세요. {{이모지}}

</div>
````
