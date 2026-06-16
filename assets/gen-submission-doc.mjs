// 앱인토스 심사 제출용 "앱 정보" Word 문서(.docx) 생성기 — 의존성 0 (순수 Node).
// 글자수 한도(앱이름/부제 ≤20, 상세설명 ≤500, 키워드 10개)를 검증하고, 진짜 .docx(OOXML)를 손수 만들어요.
// .docx = ZIP(stored) + XML. 외부 패키지 없이 동작하므로 어떤 환경에서도 깨지지 않아요.
//
// 사용:
//   node <스킬>/assets/gen-submission-doc.mjs --config submission.json --out submission
// submission.json 예:
//   {
//     "slug":"my-app",
//     "appNameKo":"줍줍 지도","appNameEn":"Pick Map",
//     "subtitleKo":"동네를 정복하는 수집 게임","subtitleEn":"Collect & conquer",
//     "description":"...(≤500자)...",
//     "keywords":["키워드1", ... 10개]
//   }
// --config 없으면 샘플로 생성(자리표시자). 한도 초과 시 문서는 만들되 경고 + exit code 1.

import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { deflateRawSync } from "node:zlib";

// ---------- 인자 ----------
const args = Object.fromEntries(
  process.argv.slice(2).reduce((a, c, i, arr) => {
    if (c.startsWith("--")) a.push([c.slice(2), arr[i + 1]?.startsWith("--") ? true : arr[i + 1]]);
    return a;
  }, []),
);
const sample = {
  slug: "app",
  appNameKo: "앱이름", appNameEn: "AppName",
  subtitleKo: "한 줄 부제(20자 이내)", subtitleEn: "One-line subtitle",
  description: "여기에 상세 설명을 500자 이내로 작성하세요. 어떤 앱인지, 무엇을 할 수 있는지, 왜 재미있는지.",
  keywords: ["키워드1","키워드2","키워드3","키워드4","키워드5","키워드6","키워드7","키워드8","키워드9","키워드10"],
};
let data = sample;
if (args.config) {
  if (!existsSync(args.config)) {
    console.error(`❌ --config 파일을 찾지 못했어요: ${args.config}`);
    process.exit(1);
  }
  try {
    data = JSON.parse(readFileSync(args.config, "utf8"));
  } catch (err) {
    console.error(`❌ config JSON 파싱 실패: ${args.config}\n   ${err.message}\n   (쉼표/따옴표/괄호를 확인하세요)`);
    process.exit(1);
  }
}
const outDir = resolve(process.cwd(), args.out ?? "submission");
mkdirSync(outDir, { recursive: true });

// ---------- 글자수(코드포인트 기준) ----------
const len = (s) => [...String(s ?? "")].length;
const checks = [
  ["앱 이름 (한글)", data.appNameKo, 20],
  ["앱 이름 (영문)", data.appNameEn, 20],
  ["부제 (한글)", data.subtitleKo, 20],
  ["부제 (영문)", data.subtitleEn, 20],
  ["상세 설명", data.description, 500],
];
const kw = Array.isArray(data.keywords) ? data.keywords : [];
let over = false;
const rows = checks.map(([label, val, limit]) => {
  const n = len(val);
  const ok = n <= limit;
  if (!ok) over = true;
  return { label, val: String(val ?? ""), n, limit, ok };
});
if (kw.length !== 10) { over = true; console.error(`❌ 키워드는 정확히 10개여야 해요 (현재 ${kw.length}개).`); }

// ---------- OOXML ----------
const xesc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function para(runs, { sz = 22, bold = false, color = "000000", before = 80, after = 40 } = {}) {
  // sz는 half-point (22 = 11pt). 여러 run 가능.
  const r = (Array.isArray(runs) ? runs : [runs])
    .map((run) => {
      const t = typeof run === "string" ? { text: run } : run;
      const rpr = `<w:rPr>${t.bold || bold ? "<w:b/>" : ""}<w:sz w:val="${t.sz ?? sz}"/><w:szCs w:val="${t.sz ?? sz}"/><w:color w:val="${t.color ?? color}"/></w:rPr>`;
      return `<w:r>${rpr}<w:t xml:space="preserve">${xesc(t.text)}</w:t></w:r>`;
    })
    .join("");
  return `<w:p><w:pPr><w:spacing w:before="${before}" w:after="${after}"/></w:pPr>${r}</w:p>`;
}

const body = [];
body.push(para(`${data.appNameKo || data.slug} — 앱인토스 심사 제출 정보`, { sz: 36, bold: true, color: "0064FF", before: 0 }));
body.push(para(`slug: ${data.slug}`, { sz: 18, color: "888888" }));
for (const row of rows) {
  body.push(
    para(
      [
        { text: `■ ${row.label}  `, bold: true, sz: 24 },
        { text: `(${row.n}/${row.limit}자) `, sz: 20, color: row.ok ? "1AA260" : "D32F2F" },
        { text: row.ok ? "OK" : "⚠ 초과", sz: 20, bold: true, color: row.ok ? "1AA260" : "D32F2F" },
      ],
      { before: 160, after: 20 },
    ),
  );
  body.push(para(row.val || "(비어 있음)", { sz: 24, before: 0, after: 40 }));
}
body.push(para([{ text: "■ 검색 키워드  ", bold: true, sz: 24 }, { text: `(${kw.length}/10)`, sz: 20, color: kw.length === 10 ? "1AA260" : "D32F2F" }], { before: 160, after: 20 }));
kw.forEach((k, i) => body.push(para(`${String(i + 1).padStart(2, " ")}. ${k}`, { sz: 22, before: 0, after: 10 })));
body.push(para("— 본 문서는 ait-app-factory 스킬이 자동 생성했어요. 콘솔 제출 폼에 그대로 붙여넣고 글자수를 재확인하세요.", { sz: 18, color: "888888", before: 200 }));

const documentXml =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>` +
  body.join("") +
  `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>` +
  `</w:body></w:document>`;

const contentTypes =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
  `<Default Extension="xml" ContentType="application/xml"/>` +
  `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
  `</Types>`;

const rels =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
  `</Relationships>`;

// ---------- ZIP (deflate) ----------
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return (buf) => { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
})();

function zip(files) {
  const DATE = 0x4d21, TIME = 0; // 고정 DOS 날짜(2018-09-01), 시간 0 — 유효
  const locals = [], centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, "utf8");
    const raw = Buffer.from(f.data, "utf8");
    const comp = deflateRawSync(raw);
    const crc = CRC(raw);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); // UTF-8 flag
    lh.writeUInt16LE(8, 8); lh.writeUInt16LE(TIME, 10); lh.writeUInt16LE(DATE, 12);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    locals.push(lh, name, comp);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(8, 10); ch.writeUInt16LE(TIME, 12); ch.writeUInt16LE(DATE, 14);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(raw.length, 24);
    ch.writeUInt16LE(name.length, 28); ch.writeUInt16LE(0, 30); ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34); ch.writeUInt16LE(0, 36); ch.writeUInt32LE(0, 38); ch.writeUInt32LE(offset, 42);
    centrals.push(ch, name);
    offset += lh.length + name.length + comp.length;
  }
  const cdStart = offset;
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(0, 4); eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8); eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(cdStart, 16); eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, cd, eocd]);
}

const docx = zip([
  { name: "[Content_Types].xml", data: contentTypes },
  { name: "_rels/.rels", data: rels },
  { name: "word/document.xml", data: documentXml },
]);

const outName = `${data.slug || "app"}-앱정보.docx`;
const outPath = resolve(outDir, outName);
writeFileSync(outPath, docx);

// 사람이 읽기 쉬운 .md 미러도 함께
const md =
  `# ${data.appNameKo || data.slug} — 심사 제출 정보\n\n` +
  rows.map((r) => `### ${r.label} (${r.n}/${r.limit}자) ${r.ok ? "✅" : "⚠️ 초과"}\n${r.val}\n`).join("\n") +
  `\n### 키워드 (${kw.length}/10)\n` + kw.map((k, i) => `${i + 1}. ${k}`).join("\n") + "\n";
writeFileSync(resolve(outDir, `${data.slug || "app"}-앱정보.md`), md);

console.log("📄 ", outPath);
console.log("📝 ", resolve(outDir, `${data.slug || "app"}-앱정보.md`));
for (const r of rows) console.log(`   ${r.ok ? "✅" : "❌"} ${r.label}: ${r.n}/${r.limit}`);
console.log(`   ${kw.length === 10 ? "✅" : "❌"} 키워드: ${kw.length}/10`);
if (over) { console.error("\n❌ 글자수 한도 초과 또는 키워드 개수(정확히 10개) 불일치가 있어요. 수정 후 다시 생성하세요."); process.exit(1); }
console.log("✅ 완료");
