import fs from "node:fs"
const s = fs.readFileSync("plugin/client.js", "utf8")
const checks = {
  "本页自动跳转": /本页自动跳转/,
  "点满 N 次再跳": /点满 N 次再跳/,
  "data-link-on": /data-link-on/,
  "data-auto-sec": /data-auto-sec/,
  "autoTimer": /autoTimer=0/,
  "hit[k]": /hit\[k\]/,
}
for (const [k, re] of Object.entries(checks)) console.log(k, re.test(s))
// 用一个假 doc 跑一遍导出片段，检查生成的 JS 语法
const m = s.match(/var EXPORT_JS = \[([\s\S]*?)\]\.join\('\\n'\)/)
if (!m) throw new Error("no block")
const arr = eval("[" + m[1] + "]")
const js = arr.join("\n")
console.log("--- generated js ---")
console.log(js)
new Function(js)
console.log("generated js syntax OK")
