// 앱인토스 출시 전 자동 게이트 — 의존성 0 (순수 Node).
// reviewer-policy 반려 사유(개인정보처리방침 URL·연결끊기/mTLS 공백·이름 불일치)와
// 누적 보안 레슨(callBackUrl 빈 문자열·무검증 타입 단언)을 "빌드 실패(exit 1)"로 차단해요.
//
// 사용:
//   node <스킬>/assets/verify-release.mjs --root . --submission submission.json
// 옵션:
//   --root <dir>          프로젝트 루트(기본: cwd)
//   --submission <file>   심사 제출 JSON(기본: <root>/submission.json). privacyPolicyUrl·appNameKo를 읽어요.
//   --has-supabase        백엔드앱으로 강제 간주(미지정 시 .env의 VITE_SUPABASE_URL/환경변수로 자동 판별)
//
// 종료 코드: 모든 검사 통과 0, 하나라도 실패 1.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";

// ---------- 인자 ----------
const args = Object.fromEntries(
  process.argv.slice(2).reduce((a, c, i, arr) => {
    if (c.startsWith("--")) a.push([c.slice(2), arr[i + 1]?.startsWith("--") ? true : arr[i + 1]]);
    return a;
  }, []),
);
const root = resolve(process.cwd(), args.root ?? ".");
const submissionPath = resolve(root, args.submission ?? "submission.json");
const forceSupabase = "has-supabase" in args; // 값 없이 와도(마지막 인자) presence로 인식

// ---------- 결과 수집 ----------
const results = [];
const pass = (label, detail = "") => results.push({ ok: true, label, detail });
const fail = (label, detail = "") => results.push({ ok: false, label, detail });

const readText = (p) => { try { return readFileSync(p, "utf8"); } catch { return null; } };
// undefined = 파일 없음, null = JSON 파싱 실패, object = 성공
const readJson = (p) => { const t = readText(p); if (t == null) return undefined; try { return JSON.parse(t); } catch { return null; } };
const rel = (f) => f.replace(root + "/", "");

// 프로젝트 소스 재귀 수집 (node_modules/.git/dist/build 제외)
function walk(dir, acc = []) {
  let ents;
  try { ents = readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of ents) {
    if (["node_modules", ".git", "dist", "build", ".next"].includes(e.name)) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx|js|jsx|mjs|sql)$/.test(e.name)) acc.push(full);
  }
  return acc;
}
const srcFiles = walk(root);
const grepFiles = (re) => srcFiles.filter((f) => { const t = readText(f); return t != null && re.test(t); });

// ---------- 1) 개인정보처리방침 URL (콘솔 형식 반려 사전 차단) ----------
const submission = readJson(submissionPath);
if (submission === undefined) {
  fail("개인정보처리방침 URL", `submission.json을 찾지 못했어요: ${submissionPath}`);
} else if (submission === null) {
  fail("개인정보처리방침 URL", `submission.json JSON 파싱 실패: ${submissionPath}`);
} else if (typeof submission.privacyPolicyUrl !== "string" || !/^https?:\/\/\S+/.test(submission.privacyPolicyUrl)) {
  fail("개인정보처리방침 URL", "submission.json의 privacyPolicyUrl이 비었거나 http(s) URL이 아니에요 (콘솔 형식 반려 사유).");
} else {
  pass("개인정보처리방침 URL", submission.privacyPolicyUrl);
}

// ---------- 2) displayName 단일 출처 정합성 (brand.displayName === appNameKo) ----------
const graniteText = readText(resolve(root, "granite.config.ts")) ?? readText(resolve(root, "granite.config.js"));
const dnMatch = graniteText ? graniteText.match(/displayName\s*:\s*["'`]([^"'`]*)["'`]/) : null;
const displayName = dnMatch ? dnMatch[1] : null;
if (graniteText == null) {
  fail("displayName 정합성", "granite.config.ts(.js)를 찾지 못했어요.");
} else if (displayName == null) {
  fail("displayName 정합성", "granite.config의 brand.displayName을 찾지 못했어요 (단일 출처).");
} else if (submission && typeof submission === "object" && submission.appNameKo) {
  if (displayName === submission.appNameKo) pass("displayName 정합성", `"${displayName}"`);
  else fail("displayName 정합성", `granite brand.displayName("${displayName}") ≠ submission appNameKo("${submission.appNameKo}"). 단일 출처는 brand.displayName이에요.`);
} else {
  pass("displayName 정합성", `granite="${displayName}" (submission appNameKo 없어 cross-check 생략)`);
}

// ---------- 3) 백엔드앱이면 연결끊기(unlink) 핸들러 + mTLS 토큰교환 프록시 ----------
const envText = readText(resolve(root, ".env")) ?? "";
const envHasSupabase = /^\s*VITE_SUPABASE_URL\s*=\s*\S+/m.test(envText);
const hasSupabase = forceSupabase || envHasSupabase || !!process.env.VITE_SUPABASE_URL;
if (!hasSupabase) {
  pass("백엔드 연결끊기/mTLS", "프런트 전용 앱(Supabase 미사용) — 해당 없음");
} else {
  const hasUnlink = grepFiles(/handleUnlink|toss-disconnect/).length > 0 ||
    existsSync(resolve(root, "supabase/functions/toss-disconnect"));
  const mtlsEnv = /^\s*TOSS_MTLS_PROXY_URL\s*=\s*\S+/m.test(envText) || !!process.env.TOSS_MTLS_PROXY_URL;
  if (hasUnlink) pass("연결끊기(unlink) 핸들러");
  else fail("연결끊기(unlink) 핸들러", "백엔드앱인데 handleUnlink/toss-disconnect 핸들러가 없어요 (토스 연결끊기 처리 불가 → 반려).");
  if (mtlsEnv) pass("mTLS 토큰교환 프록시");
  else fail("mTLS 토큰교환 프록시", "백엔드앱인데 TOSS_MTLS_PROXY_URL이 미설정 (generate-token mTLS 경로 부재 → 실로그인 불가).");
}

// ---------- 4) 누적 보안 레슨 grep ----------
// (a) callBackUrl 빈 문자열 (sunoapi.org는 빈 문자열을 missing으로 거부)
const cbHits = grepFiles(/callBackUrl:\s*["']{2}/);
if (cbHits.length) fail("callBackUrl 빈 문자열", cbHits.map(rel).join(", "));
else pass("callBackUrl 빈 문자열 없음");

// (b) 무검증 타입 단언 (as ...Response / inline as { ... }) → zod .parse()로 교체 필요
const castHits = grepFiles(/as\s+\w*Response\b|as\s*\{[^}]*\}/);
if (castHits.length) fail("무검증 타입 단언", `${castHits.length}개 파일 — zod .parse()로 교체 권장: ${castHits.slice(0, 5).map(rel).join(", ")}${castHits.length > 5 ? " …" : ""}`);
else pass("무검증 타입 단언 없음");

// ---------- 출력 ----------
console.log("\n🔍 출시 전 검증 (verify-release)\n");
let failed = 0;
for (const r of results) {
  console.log(`  ${r.ok ? "✅" : "❌"} ${r.label}${r.detail ? ` — ${r.detail}` : ""}`);
  if (!r.ok) failed++;
}
console.log("");
if (failed) {
  console.error(`❌ ${failed}개 검사 실패. 출시 전 위 항목을 해결한 뒤 다시 실행하세요.`);
  process.exit(1);
}
console.log("✅ 모든 출시 게이트 통과");
