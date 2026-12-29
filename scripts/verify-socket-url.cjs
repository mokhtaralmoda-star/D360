// v84: تحقق سريع من أن الباندل المبني يتصل بسيرفر السوكت الصحيح (xe9k) وليس القديم (5ski)
// يفك مصفوفة نصوص الـ obfuscator بتنفيذ دوالها الحقيقية داخل sandbox
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const assetsDir = path.join(__dirname, "..", "dist", "assets");
const jsFile = fs.readdirSync(assetsDir).find((f) => f.endsWith(".js"));
if (!jsFile) { console.error("NO_BUNDLE"); process.exit(1); }
const s = fs.readFileSync(path.join(assetsDir, jsFile), "utf8");

// 1) استخرج مصفوفة النصوص المشفرة: function NAME(){const e=["...","..."]}
const arrMatch = s.match(/function\s+(\w+)\(\)\s*\{\s*(?:const|var|let)\s+\w+\s*=\s*(\[(?:"[^"]*"(?:,"[^"]*")*)\])/);
if (!arrMatch) { console.error("NO_STRING_ARRAY"); process.exit(1); }
const arrFnName = arrMatch[1];
const arrLiteral = arrMatch[2];

// 2) استخرج دالة فك التشفير RC4: function NAME(a,b){...e-=N;const o=ARRFN();...}
// نجرب كل دالة تُرجع فك ترميز: نبحث عن نمط 'e-=NNNN' أو 'e+=NNNN' مع استدعاء ARRNAME
const decRe = new RegExp("function\\s+(\\w+)\\((\\w+),(\\w+)\\)\\{\\2(-=|\\+=)(\\d+);const\\s+(\\w+)=" + arrFnName + "\\(\\)", "");
const decMatch = decRe.exec(s);
if (!decMatch) { console.error("NO_DECODER"); process.exit(1); }
const decFnName = decMatch[1];
const op = decMatch[3];
const offset = parseInt(decMatch[4], 10);

// استخرج جسم دالة الفك كاملاً (brace matching)
const decStart = decMatch.index;
let depth = 0, decEnd = -1;
for (let k = decStart; k < s.length; k++) {
  const c = s[k];
  if (c === "{") depth++;
  else if (c === "}") { depth--; if (depth === 0) { decEnd = k; break; } }
}
const decBody = s.slice(decStart, decEnd + 1);

// 3) نفّذ داخل sandbox: عرّف دالة المصفوفة ودالة الفك ثم فك كل الفهارس الممكنة
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  "function " + arrFnName + "(){return " + arrLiteral + "}" + decBody,
  sandbox
);

// 4) اجمع كل النصوص المفكوكة عبر كل المفاتيح المستخدمة في مواضع الاستدعاء
const callRe = new RegExp(decFnName + "\\((\\d+),\"([^\"]+)\"", "g");
const calls = [...s.matchAll(callRe)];
const decoded = new Set();
for (const m of calls) {
  const idx = parseInt(m[1], 10);
  const key = m[2];
  try {
    const v = sandbox[decFnName](idx, key);
    if (typeof v === "string") decoded.add(v);
  } catch (e) { /* تجاهل المفاتيح الخاطئة */ }
}

// 5) تحقق من العناوين
const all = [...decoded].join("\n");
const hasXe9k = all.includes("xe9k");
const has5ski = all.includes("5ski");
const hasOnrender = all.includes("onrender");

console.log("bundle:", jsFile);
console.log("decoded_strings:", decoded.size);
console.log("call_sites:", calls.length);
console.log("has_xe9k:", hasXe9k);
console.log("has_5ski:", has5ski);
console.log("has_onrender:", hasOnrender);
if (hasOnrender) {
  const urls = [...decoded].filter((v) => v.includes("onrender"));
  console.log("socket_urls:", JSON.stringify(urls));
}
process.exit(hasXe9k && !has5ski ? 0 : 2);