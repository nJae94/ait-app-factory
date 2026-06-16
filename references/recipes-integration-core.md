# 통합 레시피 (Core) — 셋업 / Provider / 보상형광고 / 배너 / 도파민 루프

> 📎 전면광고·공유·IAP 등 상세는 [recipes-integration-extra.md](recipes-integration-extra.md).

> 이 파일의 코드는 작성자 참조 앱(`{referenceApp}`, 예: 돛단배)에서 **실제로 동작 검증된** 패턴이에요.
> **참조 앱이 없어도** 아래 코드는 자기완결형이라 그대로 복붙하면 동작해요(이름/문구만 변경). SDK는 `@apps-in-toss/web-framework`, 디자인은 `@toss/tds-mobile`.

## 0. 의존성 & 스크립트 (package.json 발췌)

```jsonc
"dependencies": {
  "@apps-in-toss/web-framework": "^2.9.0",  // 통합광고/IAP 레퍼런스 기준. 3.x는 beta → 마이그레이션 주의(안정판은 2.9 라인 유지)
  "@emotion/react": "^11",
  "@supabase/supabase-js": "^2",          // 백엔드 쓰는 앱만
  "@toss/tds-colors": "^0.1",
  "@toss/tds-mobile": "2.5.0",            // 2.5.0 라인 고정(캐럿 범위로 마이너 드리프트 주의)
  "@toss/tds-mobile-ait": "2.5.0",        // tds-mobile과 동일 라인 유지
  "react": "^18", "react-dom": "^18"
},
// @granite-js/* 는 web-framework가 끌고 오는 1.0.20 라인을 그대로 사용해요(transitive).
// ⚠️ @granite-js/react-native 1.0.32 등 독립 설치로 별도 버전을 끼워 넣으면 버전 혼용 → 런타임 충돌. 직접 설치 금지.
"devDependencies": { "playwright": "^1.60", "@playwright/test": "^1.60", "@ffmpeg-installer/ffmpeg": "^1.1", /* + vite/eslint/ts */ },
"scripts": { "dev": "granite dev", "build": "ait build", "deploy": "ait deploy", "lint": "eslint .", "format": "prettier --write ." }
```

## 1. Provider (`src/main.tsx`)

```tsx
import { TDSMobileAITProvider } from "@toss/tds-mobile-ait";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import config from "../granite.config.ts";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TDSMobileAITProvider brandPrimaryColor={config.brand.primaryColor}>
      <App />
    </TDSMobileAITProvider>
  </StrictMode>,
);
```

## 2. `granite.config.ts`

```ts
import { defineConfig } from "@apps-in-toss/web-framework/config";

export default defineConfig({
  appName: "{slug}",
  brand: {
    displayName: "{한글 앱 이름}",   // 화면 노출용
    primaryColor: "#XXXXXX",        // 타깃 세대 팔레트 (review-submission.md)
    icon: "",                       // 배포 시 아이콘 URL
  },
  web: { host: "localhost", port: 5173, commands: { dev: "vite dev", build: "vite build" } },
  permissions: [],
  outdir: "dist",
  navigationBar: { withBackButton: true, withHomeButton: false },
});
```

토스 네이티브 상단바 back을 인앱 라우터에 연결 (App 셸에서):
```tsx
import { closeView, graniteEvent } from "@apps-in-toss/web-framework";
useEffect(() => {
  try {
    return graniteEvent.addEventListener("backEvent", {
      onEvent: () => { canGoBack ? back() : (() => { try { closeView(); } catch {} })(); },
    });
  } catch { return undefined; }
}, [back, canGoBack]);
```

> ⚠️ **외부 호스팅 URL을 웹뷰로 띄우면 `graniteEvent`가 `undefined`가 되어 backEvent를 받을 수 없어요.** 이 API는 Granite 번들 **내부에서 로드된 화면에서만** 유효해요(외부 origin iframe/웹뷰 ✕).
> 또한 종료 직전 종료 확인 얼럿을 띄우는 패턴은 **`navigate({ replace: true })` / `history.replaceState`를 최소화**하는 컨벤션을 따르세요. replace로 히스토리를 갈아끼우면 뒤로가기 종료 흐름이 깨질 수 있어요.
> (원인: 종료 직전 confirm을 막는 건 토스 버그가 아니라 **WHATWG spec 한계 + iOS WebKit이 해당 동작을 아직 구현하지 않은 것**이에요. "토스가 패치했다/안 했다"로 단정하지 마세요.)

## 3. 환경 변수 (`.env.example` + `src/lib/env.ts`)

`.env.example` (그대로 `.env`로 복사, 비워도 동작):
```
# 백엔드 쓰는 앱만
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
# 앱인토스 콘솔 > 수익화 > 인앱광고. 비우면 해당 광고는 무시(보상형은 즉시 통과 → 개발/브라우저 안 끊김)
VITE_AD_GROUP_ID_BANNER=
VITE_AD_GROUP_ID_INTERSTITIAL=
VITE_AD_GROUP_ID_REWARDED=
# 콘솔 > 스마트 발송 알림 동의 템플릿(비우면 동의 요청 건너뜀)
VITE_NOTIFY_TEMPLATE_CODE=
```

`src/lib/env.ts`:
```ts
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";
export const AD_GROUP_ID_BANNER = import.meta.env.VITE_AD_GROUP_ID_BANNER ?? "";
export const AD_GROUP_ID_INTERSTITIAL = import.meta.env.VITE_AD_GROUP_ID_INTERSTITIAL ?? "";
export const AD_GROUP_ID_REWARDED = import.meta.env.VITE_AD_GROUP_ID_REWARDED ?? "";
export const NOTIFY_TEMPLATE_CODE = import.meta.env.VITE_NOTIFY_TEMPLATE_CODE ?? "";
export const HAS_SUPABASE = SUPABASE_URL !== "" && SUPABASE_ANON_KEY !== "";
```

## 4. 환경 판별 (`src/lib/tossEnv.ts`)

```ts
/** 토스 앱(WebView) 안인지. 브라우저 둘러보기 분기에 사용. */
export function isInTossApp(): boolean {
  return typeof window !== "undefined" &&
    (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView != null;
}
```

## 5. 분석 (`src/lib/analytics.ts`)

```ts
import { eventLog } from "@apps-in-toss/web-framework";
type Primitive = string | number | boolean;
type Params = Record<string, Primitive | null | undefined>;
type LogType = "event" | "screen" | "click" | "impression";

// ⚠️ ARPDAU/수익의 "진실 원천"은 광고망 SSV(server-side verification)·콘솔 리포트예요.
// 아래 클라 track(eventLog)은 위변조·중복 가능하므로 퍼널(offered→shown→earned/declined)·전환율
// 분석 용도로만 쓰고, 정산/현금 지급 근거로 삼지 마세요.

// 세션 식별자(앱 1회 실행 = 1 세션). 코호트/세션당 지표 분석용. WebView SPA라 SSR 하이드레이션 무관.
const SESSION_ID = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
let userKey = ""; // 토스 로그인 후 setUserKey(서버 userKey)로 주입. 비면 익명(세션만).
export function setUserKey(key: string | null | undefined): void { userKey = key ?? ""; }

function clean(p: Params): Record<string, Primitive> {
  const o: Record<string, Primitive> = { session_id: SESSION_ID }; // 모든 이벤트에 세션 부착
  if (userKey) o.user_key = userKey;                                // 로그인 시 사용자 부착(코호트)
  for (const [k, v] of Object.entries(p)) if (v != null) o[k] = v;
  return o;
}
export function track(name: string, params: Params = {}, type: LogType = "event"): void {
  try { void eventLog({ log_name: name, log_type: type, params: clean(params) }).catch(() => {}); } catch {}
}
export function trackScreen(name: string, params: Params = {}): void { track(`screen_${name}`, params, "screen"); }

// 모든 앱 공통(앱 간 비교 가능) + 앱 고유 이벤트 추가
export const EVENT = {
  signup: "signup_complete",            // { method: 'toss'|'guest' }
  adRewardedOffered: "ad_rewarded_offered",   // { context } 보상형 게이트 제안 시점(퍼널 분모)
  adRewarded: "ad_rewarded",            // { context } userEarnedReward(수익 시점, 퍼널 분자)
  adRewardedDeclined: "ad_rewarded_declined", // { context } 끝까지 안 보고 이탈(전환율 보정)
  adInterstitial: "ad_interstitial_shown", // { context }
  adBannerImpression: "ad_banner_impression", // { slot }
  shareCompleted: "share_completed",    // { context }
  notifyConsent: "notify_consent",      // { result }
} as const;
```

---

> ⚠️ **버전 게이트 (광고 §6~§8 공통).** 통합광고 2.0(ver2)은 **토스앱 v5.247.0+, WebView SDK v1.6.0+** 를 요구해요(임계값은 변동될 수 있음 — 콘솔/릴리스 노트 확인). 이 버전 미만에선 광고가 아예 미노출돼요.
> 실광고가 안 보일 때는 **코드 문제가 아니라 버전/실기기/fill(채움률) 의존**인 경우가 대부분이에요. 먼저 테스트 ID로 노출을 검증하세요:
> - 전면: `ait-ad-test-interstitial-id` · 보상형: `ait-ad-test-rewarded-id` · 배너: `ait-ad-test-banner-id` · 네이티브 이미지: `ait-ad-test-native-image-id`
> 테스트 ID는 뜨는데 실광고만 안 뜨면 버전/실기기/fill 이슈로 좁혀서 보세요.

## 6. 보상형 광고 게이트 (`src/hooks/useAdGate.ts`) — **수익의 핵심**

"광고 보고 → 액션 실행". 진행/해금/재도전/2차기회에 붙여요. 미설정·미지원 환경은 즉시 통과(개발 편의).

```ts
import { loadFullScreenAd, showFullScreenAd } from "@apps-in-toss/web-framework";
import { useToast } from "@toss/tds-mobile";
import { useCallback, useEffect, useRef, useState } from "react";
import { AD_GROUP_ID_REWARDED } from "../lib/env";
import { EVENT, track } from "../lib/analytics";

export function useAdGate() {
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const supportedRef = useRef(false);
  const loadingRef = useRef(false); // in-flight 가드: 동일 adGroupId 동시 다중 load 금지
  const unloadRef = useRef<(() => void) | null>(null);

  const load = useCallback(() => {
    if (AD_GROUP_ID_REWARDED === "") return;
    if (loadingRef.current || ready) return; // 이미 로딩 중이거나 준비됨 → 중복 load 금지
    try {
      if (!loadFullScreenAd.isSupported()) return;
      supportedRef.current = true;
      loadingRef.current = true;
      unloadRef.current = loadFullScreenAd({
        options: { adGroupId: AD_GROUP_ID_REWARDED },
        onEvent: (e) => { if (e.type === "loaded") { loadingRef.current = false; setReady(true); } },
        onError: (err) => { loadingRef.current = false; console.error("광고 로드 실패:", err); },
      });
    } catch (err) { loadingRef.current = false; console.error(err); }
  }, [ready]);
  // mount 1회만 load 시작 + unmount 시 1회 해제. load를 deps에 넣으면(load는 [ready] 의존)
  // ready false→true 전환마다 effect가 재실행되어 cleanup이 "방금 loaded된 핸들"을 unload해버려요.
  // 최신 load는 ref로 호출하므로 stale 없이 [] 유지.
  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => { loadRef.current(); return () => unloadRef.current?.(); }, []);

  const watchThen = useCallback((onReward: () => void, context?: string) => {
    const ctx = context ?? "";
    track(EVENT.adRewardedOffered, { context: ctx }); // 퍼널 분모: 게이트가 제안된 시점
    if (AD_GROUP_ID_REWARDED === "" || !supportedRef.current) { onReward(); return; } // 미설정/미지원 → 통과
    if (!ready) { toast.openToast("광고를 준비 중이에요. 잠시 후 다시 시도해 주세요."); load(); return; }
    // 시퀀스 권장: load → show → (dismissed에서) 다음 load. show 도중엔 새 load를 걸지 않아요.
    let rewarded = false;
    let granted = false; // once 가드: dismissed가 2회 발사돼도 보상/지급은 1회만
    const grantOnce = () => { if (!granted) { granted = true; onReward(); } };
    try {
      showFullScreenAd({
        options: { adGroupId: AD_GROUP_ID_REWARDED },
        onEvent: (e) => {
          // 보상 지급은 'userEarnedReward'에서만. impression(노출)이 곧 수익 시점이라 이 이벤트를 분석과 연결해요.
          if (e.type === "userEarnedReward") { rewarded = true; track(EVENT.adRewarded, { context: ctx }); }
          // 'dismissed'(닫힘)만으로는 절대 지급 금지 — 광고를 끝까지 안 봐도 닫힘은 발생해요.
          else if (e.type === "dismissed") {
            setReady(false); load();
            if (rewarded) grantOnce();
            else track(EVENT.adRewardedDeclined, { context: ctx }); // 끝까지 안 봄 → 이탈(전환율 보정)
          }
          else if (e.type === "failedToShow") { setReady(false); load(); }
        },
        onError: (err) => { console.error(err); setReady(false); load(); },
      });
    } catch (err) { console.error(err); }
  }, [ready, load, toast]);

  return { ready, watchThen };
}
```

## 8. 배너 광고 (`src/components/BannerAd.tsx`) — 한 화면 1개만

```tsx
import { TossAds } from "@apps-in-toss/web-framework";
import { useEffect, useRef, useState } from "react";
import { AD_GROUP_ID_BANNER } from "../lib/env";
import { EVENT, track } from "../lib/analytics";

// initialize는 앱 전체에서 단 1회만. 모듈 스코프 싱글톤으로 끌어올려 중복 호출 방지.
let adsInitialized = false;
function ensureAdsInitialized() {
  if (adsInitialized) return;
  try { if (TossAds.initialize.isSupported()) { TossAds.initialize({}); adsInitialized = true; } } catch {}
}

export function BannerAd({ slot }: { slot?: string }) {
  const targetRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const target = targetRef.current;
    if (AD_GROUP_ID_BANNER === "" || target == null) return;
    let detach: (() => void) | undefined;
    try {
      if (!TossAds.attachBanner.isSupported()) return;
      ensureAdsInitialized(); // initialize는 여기서 1회만, 컴포넌트는 attachBanner만 담당
      const { destroy } = TossAds.attachBanner(AD_GROUP_ID_BANNER, target, {
        theme: "auto", variant: "card",
        callbacks: {
          onAdRendered: () => { setVisible(true); track(EVENT.adBannerImpression, { slot: slot ?? "" }, "impression"); },
          onAdFailedToRender: (p) => { console.error(p.error); setVisible(false); },
          onNoFill: () => setVisible(false),
        },
      });
      detach = destroy;
    } catch (err) { console.error(err); }
    return () => { try { detach?.(); } catch {} };
  }, [slot]);
  if (AD_GROUP_ID_BANNER === "") return null;
  return <div ref={targetRef} style={{ minHeight: visible ? undefined : 0, overflow: "hidden" }} />;
}
```

> **정책:** 탭/메인 화면 **하단에 1개**만. 콘텐츠 사이에 여러 개 끼워 넣거나 한 화면에 2개 이상 금지. 근거·대안은 `playbook-monetization.md`.
> **`initialize`는 앱 전체에서 1회만** — BannerAd를 여러 화면에 써도 위 싱글톤 가드(`ensureAdsInitialized`)가 중복 호출을 막아요. 컴포넌트는 `attachBanner`만 담당.

---

## 11. ⭐ 광고 게이트 도파민 루프 (이 스킬의 핵심 조립 패턴)

가상 보상을 **광고 뒤에 배치**해 사용자가 자발적으로 광고를 보게 해요. 예: 그라인드 → 광고로 보너스/2차기회 → 가챠 → 수집/랭크.

```tsx
function CoreLoopScreen() {
  const { watchThen } = useAdGate();
  const { maybeShow } = useInterstitialAd(3);
  const [points, setPoints] = useState(0);

  const grind = () => setPoints((p) => p + 1);                 // 무료 그라인드(클릭/프로그래스)
  const bonusByAd = () => watchThen(() => setPoints((p) => p + 5), "bonus"); // 보상형: +5 (선택형 게이트)
  // 기본은 결정적(deterministic) 보상 — 10P 쓰면 "정해진" 수집품 1개 해금. 도박성 없음.
  const collect = () => {
    if (points < 10) return;
    setPoints((p) => p - 10);
    maybeShow(() => grantNextCollectible(), "collect");        // 가끔 전면, 그 뒤 결정형 수집 해금
  };
  // opt-in: 가챠(등급 가중 랜덤)를 쓰려면 ① 드롭률을 화면에 공개하고 ② 보상은 코스메틱/가상재화만,
  // ③ '확률↑·리롤·더 좋은 상자·황금상자' 류 금지(simulated gambling). 기본 템플릿은 collect(결정형)를 권장.
  //   const openGacha = () => { if (points < 10) return; setPoints((p) => p - 10); maybeShow(() => grantGachaCosmetic(), "gacha"); };

  return (
    <>
      <Top title={<Top.TitleParagraph size={22}>{`보유 ${points}P`}</Top.TitleParagraph>} />
      <Button onClick={grind}>줍기</Button>
      <Button variant="weak" onClick={bonusByAd}>📺 광고 보고 +5P</Button>       {/* 자발적 광고 */}
      <Button onClick={collect} disabled={points < 10}>🎁 수집품 해금 (10P)</Button>{/* 결정형 보상=코스메틱 */}
      <BannerAd slot="core" />  {/* 화면당 1개 */}
    </>
  );
}
```

**규칙**: ① 광고는 항상 "더 받기/2차기회/스킵"처럼 **사용자 선택**으로. 강제 광고벽 금지. ② **기본 보상은 결정적(deterministic)** — `광고 보고 +1 상자 / 재료 2배 / +N회 / 정해진 수집품 해금`. **`확률↑·리롤·더 좋은 상자·황금상자` 절대 금지**(simulated gambling). 가챠는 **opt-in**이며 채택 시 등급 가중 랜덤이면 **확률(드롭률) 공개 필수** + 코스메틱/가상재화만(현금 금지). ③ 보상형 게이트마다 `track(EVENT.adRewardedOffered/adRewarded/adRewardedDeclined,{context})`로 퍼널·전환율 측정. (자세한 정책: `playbook-monetization.md` §3.4)
