import fs from "node:fs"
const s = fs.readFileSync("plugin/client.js", "utf8")
const L = s.split("\n")
const at = (needle, back, count) => {
  let idx = -1
  for (let i = 0; i < L.length; i++) if (L[i].includes(needle)) { idx = i; break }
  if (idx < 0) return console.log("NOT FOUND: " + needle + "\n")
  for (let k = Math.max(0, idx - back); k < Math.min(L.length, idx + count); k++) console.log((k + 1) + ": " + L[k])
  console.log("")
}
console.log("=== syncPages")
at("function syncPages", 0, 18)
console.log("=== 新建页面 render")
at("新建页面", 12, 4)
console.log("=== link card")
at("点击跳转", 0, 40)
