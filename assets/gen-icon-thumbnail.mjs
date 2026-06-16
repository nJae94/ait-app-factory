// 앱 아이콘(600×600, 여백/라운드 없음) + 마케팅 썸네일(1932×828) PNG 생성기.
// Playwright(Chromium)로 HTML을 정확한 픽셀로 렌더 → 스크린샷. (deviceScaleFactor=1 → CSS px = 출력 px)
//
// 사용:
//   node <스킬>/assets/gen-icon-thumbnail.mjs --slug my-app --out submission \
//        --name "앱이름" --subtitle "한 줄 소개" --emoji "🎯" --c1 "#7C4DFF" --c2 "#18FFFF"
//   또는: --config icon.config.json  (CLI 인자가 config를 덮어써요)
//
// 출력: <out>/icon-600.png, <out>/thumbnail-1932x828.png
// 사전: 실행하는 "프로젝트"에 playwright 설치(create-ait-app 템플릿 포함). 없으면:
//   npm i -D playwright && npx playwright install chromium
//
// playwright는 process.cwd()(프로젝트) 기준으로 resolve 하므로, 스킬 폴더에서 직접 실행해도 프로젝트 node_modules를 사용해요.
//
// [폰트 사전조건]
//   mac 로컬: 시스템 폰트(Apple SD Gothic Neo / Apple Color Emoji)로 한글·이모지가 정상 렌더돼요. 추가 설치 불필요.
//   Linux/CI: 한글·이모지가 □(tofu)로 깨지지 않도록 아래 폰트를 먼저 설치하세요(약 70MB):
//     sudo apt-get install -y fonts-noto-cjk fonts-noto-color-emoji && fc-cache -f
//   (fc-cache 미실행 시 새로 설치한 폰트가 인식되지 않을 수 있어요.)

import { mkdirSync, existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

// ---- 인자 파싱 ----
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => {
    if (cur.startsWith("--")) acc.push([cur.slice(2), arr[i + 1]?.startsWith("--") ? true : arr[i + 1]]);
    return acc;
  }, []),
);
let cfg = {};
if (args.config) {
  if (!existsSync(args.config)) {
    console.error(`❌ --config 파일을 찾지 못했어요: ${args.config}`);
    process.exit(1);
  }
  try {
    cfg = JSON.parse(readFileSync(args.config, "utf8"));
  } catch (err) {
    console.error(`❌ config JSON 파싱 실패: ${args.config}\n   ${err.message}\n   (쉼표/따옴표/괄호를 확인하세요)`);
    process.exit(1);
  }
}
const slug = args.slug ?? cfg.slug ?? "app";
const name = args.name ?? cfg.name ?? slug;
const subtitle = args.subtitle ?? cfg.subtitle ?? "";
const emoji = args.emoji ?? cfg.emoji ?? "✨";
// CLI/config 색상은 HTML/CSS에 직접 주입되므로, hex 형식이 아니면 기본값으로 fallback(CSS 인젝션 표면 차단).
const HEX_RE = /^#[0-9a-fA-F]{3,8}$/;
const safeColor = (val, fallback, label) => {
  if (val == null) return fallback;
  if (HEX_RE.test(String(val))) return val;
  console.warn(`⚠️  ${label} 값 "${val}"이 hex(#RRGGBB) 형식이 아니어서 기본값 ${fallback}으로 대체해요.`);
  return fallback;
};
const c1 = safeColor(args.c1 ?? cfg.c1, "#6C4DF6", "--c1"); // 그라데이션 시작
const c2 = safeColor(args.c2 ?? cfg.c2, "#22D3EE", "--c2"); // 그라데이션 끝
const fg = safeColor(args.fg ?? cfg.fg, "#FFFFFF", "--fg"); // 텍스트색
const outDir = resolve(process.cwd(), args.out ?? cfg.out ?? "submission");
mkdirSync(outDir, { recursive: true });

const FONT = `-apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif`;
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

// ---- 아이콘 600×600 (full-bleed, 라운드/여백 없음 — 토스가 마스킹) ----
const iconHTML = `<!doctype html><meta charset="utf-8">
<style>
  html,body{margin:0;padding:0}
  .box{width:600px;height:600px;display:flex;flex-direction:column;align-items:center;justify-content:center;
       background:linear-gradient(135deg,${c1} 0%,${c2} 100%);font-family:${FONT};overflow:hidden;position:relative}
  .glow{position:absolute;width:520px;height:520px;border-radius:50%;
        background:radial-gradient(circle,rgba(255,255,255,.28),transparent 60%)}
  .emoji{font-size:300px;line-height:1;filter:drop-shadow(0 12px 30px rgba(0,0,0,.25));z-index:1}
  .wm{margin-top:18px;color:${fg};font-weight:800;font-size:64px;letter-spacing:-1px;z-index:1;
      text-shadow:0 4px 14px rgba(0,0,0,.22);max-width:540px;text-align:center}
</style>
<div class="box"><div class="glow"></div><div class="emoji">${esc(emoji)}</div>${
  name && String(name).length <= 6 ? `<div class="wm">${esc(name)}</div>` : ""
}</div>`;

// ---- 썸네일 1932×828 (좌 텍스트 / 우 글리프) ----
const thumbHTML = `<!doctype html><meta charset="utf-8">
<style>
  html,body{margin:0;padding:0}
  .box{width:1932px;height:828px;display:flex;align-items:center;justify-content:space-between;
       background:linear-gradient(120deg,${c1} 0%,${c2} 100%);font-family:${FONT};padding:0 130px;box-sizing:border-box;
       color:${fg};position:relative;overflow:hidden}
  .blob{position:absolute;right:-120px;top:-120px;width:760px;height:760px;border-radius:50%;
        background:radial-gradient(circle,rgba(255,255,255,.20),transparent 62%)}
  .left{max-width:1120px;z-index:1}
  .title{font-size:128px;font-weight:900;line-height:1.05;letter-spacing:-2px;margin:0;
         text-shadow:0 6px 22px rgba(0,0,0,.22)}
  .sub{font-size:52px;font-weight:600;margin:34px 0 0;opacity:.95;line-height:1.3}
  .badge{display:inline-block;margin-top:46px;padding:16px 34px;border-radius:999px;
         background:rgba(255,255,255,.18);font-size:38px;font-weight:700;backdrop-filter:blur(2px)}
  .art{font-size:420px;line-height:1;z-index:1;filter:drop-shadow(0 16px 40px rgba(0,0,0,.28))}
</style>
<div class="box"><div class="blob"></div>
  <div class="left">
    <h1 class="title">${esc(name)}</h1>
    ${subtitle ? `<p class="sub">${esc(subtitle)}</p>` : ""}
    <span class="badge">토스에서 만나요</span>
  </div>
  <div class="art">${esc(emoji)}</div>
</div>`;

// ---- playwright를 프로젝트(cwd) 기준으로 resolve ----
let chromium;
try {
  const require = createRequire(pathToFileURL(resolve(process.cwd(), "noop.js")).href);
  const pw = await import(pathToFileURL(require.resolve("playwright")).href);
  // 정적 import는 named export(chromium)를 주지만, CJS 엔트리를 동적 import하면 default 아래에 올 수 있어요.
  chromium = pw.chromium ?? pw.default?.chromium;
  if (!chromium) throw new Error("chromium export not found");
} catch {
  console.error(
    "❌ playwright(chromium)를 찾지 못했어요. 프로젝트에서 설치 후 다시 실행하세요:\n" +
      "   npm i -D playwright && npx playwright install chromium",
  );
  process.exit(1);
}

async function shoot(html, w, h, file) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: "networkidle" });
    // 폰트 로드 완료 대기(한글·이모지 tofu 방지). FontFaceSet은 직렬화 대상이 아니므로 boolean 반환.
    await page.evaluate(async () => { await document.fonts.ready; return true; });
    await page.waitForTimeout(150);
    const path = resolve(outDir, file);
    await page.screenshot({ path, clip: { x: 0, y: 0, width: w, height: h } });
    console.log("🖼  ", path);
  } finally {
    await browser.close(); // 에러 발생 시에도 Chromium 프로세스 누수 방지
  }
}

await shoot(iconHTML, 600, 600, "icon-600.png");
await shoot(thumbHTML, 1932, 828, "thumbnail-1932x828.png");
console.log("✅ 아이콘·썸네일 생성 완료 →", outDir);
