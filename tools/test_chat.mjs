// Checks the chat's decisions against tools/chat_cases.json, plus two rules
// that must hold for every entry in kb.js:
//   - each guide's and topic's own title, in English and Nepali, leads to it
//     (a shared link to an answer is its title, so this keeps links working);
//   - each keyword alone leads to its entry, or to a question that offers it.
// Usage: node tools/test_chat.mjs [--verbose]. Exits 1 if anything fails.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const verbose = process.argv.includes("--verbose");

const context = { window: {} };
vm.createContext(context);
for (const file of ["static/js/kb.js", "static/js/answer.js"]) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, file), "utf8"), context, { filename: file });
}
const KB = context.window.NG_KB;
const A = context.window.NG_ANSWER;

const describe = (r) => (r.kind === "clarify" ? `clarify:${r.choices.join(",")}` : r.id ? `${r.kind}:${r.id}` : r.kind);

function check(q, expect) {
  const r = A.decide(q);
  const [kind, ids = ""] = expect.split(":");
  const want = ids.split(",").filter(Boolean);
  let ok = r.kind === kind;
  if (ok && kind === "clarify") ok = want.every((id) => r.choices.includes(id));
  else if (ok && want.length) ok = r.id === want[0];
  return { ok, got: describe(r), r };
}

const failures = [];
let total = 0;
function run(group, q, expect, accept) {
  total++;
  const { ok, got, r } = check(q, expect);
  const fine = ok || (accept && accept(r));
  if (!fine) failures.push({ group, q, expect, got, why: r.why, scores: r.scores.slice(0, 4) });
  else if (verbose) console.log(`  ok  ${q}  →  ${got}`);
}

// 1. The written cases.
const { cases } = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/chat_cases.json"), "utf8"));
for (const c of cases) run("case", c.q, c.expect);

// 2. Titles lead to their entry.
const entries = [...KB.services.map((s) => ["answer", s]), ...(KB.topics || []).map((t) => ["topic", t])];
for (const [kind, item] of entries) {
  for (const l of ["en", "ne"]) run("title", item.title[l], `${kind}:${item.id}`);
}

// 3. A keyword alone leads to its entry, or to a question that offers it.
for (const [kind, item] of entries) {
  for (const k of item.keywords || []) {
    run("keyword", k, `${kind}:${item.id}`, (r) =>
      (r.kind === "clarify" && r.choices.includes(item.id)) || (r.kind === "office" && r.id === item.id));
  }
}

const ids = entries.map(([, item]) => item.id);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) failures.push({ group: "ids", q: "", expect: "unique ids", got: dupes.join(", ") });

if (failures.length) {
  console.log(`chat: ${failures.length} of ${total} checks failed`);
  for (const f of failures) {
    console.log(`  [${f.group}] “${f.q}”\n      expected ${f.expect}, got ${f.got}${f.why ? ` (${f.why})` : ""}${f.scores ? `  scores ${JSON.stringify(f.scores)}` : ""}`);
  }
  process.exit(1);
}
console.log(`chat: all ${total} checks passed (${cases.length} written cases, ${entries.length} guides and topics)`);
