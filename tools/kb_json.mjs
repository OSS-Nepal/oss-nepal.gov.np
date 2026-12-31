// Prints static/js/kb.js as JSON, for build.py to make a page per guide and topic.
// Usage: node tools/kb_json.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(ROOT, "static/js/kb.js"), "utf8"), context, { filename: "kb.js" });
process.stdout.write(JSON.stringify(context.window.NG_KB));
