# 통합 레시피 (Extra) — 전면광고 / 공유 / IAP

> ← 핵심 셋업·보상형·배너·루프는 [recipes-integration-core.md](recipes-integration-core.md).

## 7. 빈도형 전면 광고 (`src/hooks/useInterstitialAd.ts`)

N번째 전환마다 1번. 흐름 안 끊김(미설정/미로드/차례 아님 → 즉시 통과).

```ts
import { loadFullScreenAd, showFullScreenAd } from "@apps-in-toss/web-framework";
import { useCallback, useEffect, useRef, useState } from "react";
import { AD_GROUP_ID_INTERSTITIAL } from "../lib/env";
import { EVENT, track } from "../lib/analytics";

let callCount = 0; // 모듈 스코프 → 리마운트 사이 유지
export function useInterstitialAd(frequency = 3) {
  const [ready, setReady] = useState(false);
  const supportedRef = useRef(false);
  const loadingRef = useRef(false); // in-flight 가드: 동일 adGroupId 동시 다중 load 금지
  const unloadRef = useRef<(() => void) | null>(null);
  const load = useCallback(() => {
    if (AD_GROUP_ID_INTERSTITIAL === "") return;
    if (loadingRef.current || ready) return; // 이미 로딩 중이거나 준비됨 → 중복 load 금지
    try {
      if (!loadFullScreenAd.isSupported()) return;
      supportedRef.current = true;
      loadingRef.current = true;
      unloadRef.current = loadFullScreenAd({
        options: { adGroupId: AD_GROUP_ID_INTERSTITIAL },
        onEvent: (e) => { if (e.type === "loaded") { loadingRef.current = false; setReady(true); } },
        onError: (err) => { loadingRef.current = false; console.error(err); },
      });
    } catch (err) { loadingRef.current = false; console.error(err); }
  }, [ready]);
  useEffect(() => { load(); return () => unloadRef.current?.(); }, [load]);

  const maybeShow = useCallback((onContinue: () => void, context?: string) => {
    callCount += 1;
    const isTurn = frequency > 0 && callCount % frequency === 0;
    if (AD_GROUP_ID_INTERSTITIAL === "" || !supportedRef.current || !ready || !isTurn) { onContinue(); return; }
    // 시퀀스 권장: load → show → (dismissed에서) 다음 load. show 도중엔 새 load를 걸지 않아요.
    let done = false; const once = () => { if (!done) { done = true; onContinue(); } };
    try {
      showFullScreenAd({
        options: { adGroupId: AD_GROUP_ID_INTERSTITIAL },
        onEvent: (e) => {
          // impression(노출)이 수익 시점이라 분석과 연결해요.
          if (e.type === "dismissed") { track(EVENT.adInterstitial, { context: context ?? "" }); setReady(false); load(); once(); }
          else if (e.type === "failedToShow") { setReady(false); load(); once(); }
        },
        onError: (err) => { console.error(err); setReady(false); load(); once(); },
      });
    } catch (err) { console.error(err); once(); }
  }, [ready, frequency, load]);

  return { maybeShow };
}
```

## 9. 공유 / 바이럴 (`src/data/share.ts`)

```ts
import { getTossShareLink, share } from "@apps-in-toss/web-framework";
import { isInTossApp } from "../lib/tossEnv";

const SHARE_TEXT = "{공유 카피} 🎯 [{앱이름}]";
export async function shareApp(): Promise<boolean> {
  if (!isInTossApp()) return true; // 브라우저 개발
  try {
    let link = ""; try { link = await getTossShareLink("/"); } catch {}
    await share({ message: link ? `${SHARE_TEXT}\n${link}` : SHARE_TEXT });
    return true;
  } catch { return false; }
}
```

## 10. 인앱결제 (IAP) — 템플릿 `useInAppPurchase` 재활용

> 요구 버전: IAP는 `@apps-in-toss/web-framework` **2.9 라인(이 문서 기준)** + 최신 토스앱(콘솔 결제 모듈 활성)이 필요해요. 결제 모듈은 앱인토스 콘솔 > 수익화 > 인앱결제에서 상품(SKU) 등록 선행.

```ts
import { IAP } from "@apps-in-toss/web-framework";
// 목록:   const { products } = await IAP.getProductItemList();  // {sku,displayName,description,displayAmount,iconUrl}
// 구매:   IAP.createOneTimePurchaseOrder({ options: { sku, processProductGrant: ({orderId}) => { /* 지급 */ return true; } }, onEvent: e => { if (e.type==="success") {...} }, onError });
```

### IAP 운영 필수 규칙

1. **30초 SLA — `processProductGrant` 지연 시 자동 환불.** 결제 성공 후 **30초 이내**에 `processProductGrant`가 호출되어 지급이 완료되지 않으면 토스가 해당 결제를 **자동 환불** 처리해요. 지급 콜백 안에서 무거운 네트워크/대기를 걸지 말고, 지급 로직을 빠르게 끝내거나 서버 비동기 처리와 분리하세요.

2. **앱 진입 시 미결제 복구 루틴을 기본 포함.** 결제 직후 앱이 죽거나 콜백을 놓친 주문을 회수해요. 앱 부팅/포커스 시 1회 실행:
```ts
async function recoverPendingOrders() {
  const { orders } = await IAP.getPendingOrders();
  for (const o of orders) {
    // 서버에 주문 상태를 먼저 물어보고(아래 3번) PAID로 확인되면 지급
    const ok = await grantOnServerVerified(o.orderId);
    if (ok) await IAP.completeProductGrant({ params: { orderId: o.orderId } });
  }
}
```

3. **클라 콜백을 신뢰하기 전 서버 검증을 강제.** `processProductGrant`/`onEvent`의 `success`는 클라이언트 신호일 뿐이에요. 실제 지급 전 반드시 파트너 서버가 토스 `get-order-status`(주문 상태 조회 API)로 `orderId`가 결제 완료(PAID) 상태인지 확인한 뒤 지급하세요. 클라 신호만 믿고 지급하면 위변조·중복 지급 위험.

초기 앱은 IAP를 **광고제거권/코스메틱** 정도로만(현금 보상과 무관). 상품 지급은 위 서버검증을 거치는 게 원칙이에요.
