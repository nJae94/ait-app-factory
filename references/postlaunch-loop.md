# 출시 후 운영 루프 (Post-Launch Loop)

> **범위:** 이 파일은 **배포 이후**(factory Phase 0~7이 끝난 뒤) 활동이에요.
> AIT App Factory는 "만들어서 배포까지"의 **one-shot 공장**이라, 운영 루프 본체는 여기로 분리했어요.
> ⚠️ **향후 `ait-postlaunch` 별도 스킬로 분리 예정** — 지금은 개념·게이트 정의만 제공(에이전트가 자동 실행하지 않음).

이 루프의 **임계값(kill/scale 숫자)** 은 factory **Phase 2 기획.md**에서 앱별로 *먼저* 확정해 둬요(여기서는 표준 골격만).

---

## 1. 측정 전제 (KPI sink)

- factory Phase 4에서 심은 KPI 이벤트(`ad_rewarded` / `ad_interstitial_shown` / `ad_banner_impression` / `signup_complete` / `share_completed` / `notify_consent` + 앱 고유)는 **반드시 sink(분석 대시보드/콘솔)에 도달**해야 판단 가능해요. "심기"만 하고 안 보면 측정 불가.
- 최소 지표: **D1 / D7 리텐션 · ARPDAU · 보상형 시청률(rewarded view rate) · 세션당 전면 노출 · 공유 전환**.
- 실광고 eCPM/노출은 **토스 앱·샌드박스에서만** 실측(로컬 불가) → 라이브 데이터로만 판단.

---

## 2. 단계 게이트 (14일 / 30일)

| 시점 | 판단 | 기준(앱별 Phase 2 숫자로 치환) |
|---|---|---|
| **D14** | kill / keep | `D1 < X%` **또는** `ARPDAU < $Y` → **kill**(폐기·아카이브). 그 외 → iterate. |
| **D14~D30** | iterate | 보상형 게이트 위치·전면 빈도·코어 루프 길이 **A/B 1~2개**만(과투자 금지). |
| **D30** | scale | `D7 ≥ Z%` **&** `ARPDAU ≥ $W` → **scale**: 토스포인트 전환 검토 + 크로스-프로모 노출 확대. |

- **kill을 두려워하지 않기**: factory의 "다작" 원칙 — 안 되는 앱은 빨리 접고 다음 앱에 자원 투입.
- **scale 시에만 현금성 전환**: 가상 보상 → 토스포인트는 광고 수익 안정화 확인 후(서버 user-key dedup 필수).

---

## 3. Calibration — 실측을 ideation 점수로 환류

> 사용자 생태계의 `keyword-feedback`(실유입 CSV로 score 가중치 보정) 패턴과 동형.

- factory Phase 1 발산 점수 5축(광고수익성·심사리스크·구현난이도·리텐션·바이럴)은 **사전 추정치**예요.
- 출시 앱들의 **실측 ARPDAU·D7**을 모아, 어떤 렌즈/세대/코어동사 조합이 실제로 높았는지 대조 → 다음 발상의 **점수 가중치를 보정**(예: 실측 리텐션이 높았던 장르의 `리텐션` 가중을 상향).
- 산출물: `calibration.json`(렌즈·세대별 보정계수) → 다음 factory Phase 1 발산이 참조. (현재는 수동/개념, 자동화는 `ait-postlaunch` 스킬에서.)

---

## 4. 라이브 검증 재확인 (출시 직후 1회)

factory Phase 5의 "출시 후 라이브 검증" 항목을 실제 출시 환경에서 다시:
CORS · 네트워크 호출 · 권한(위치/알림) · 로그인 세션 지속 · **실결제** 흐름 — 샌드박스/로컬과 다를 수 있음.
