import fs from "node:fs"
const s = fs.readFileSync("plugin/client.js", "utf8")
const lines = s.split("\n")
console.log("bytes", s.length, "lines", lines.length)
for (const re of [/新建页面/, /animDur: v/, /className: 'x'/, /uis-pagetab add/]) {
  const hits = []
  lines.forEach((l, i) => { if (re.test(l)) hits.push((i + 1) + ": " + l.trim().slice(0, 130)) })
  console.log("## " + re + " -> " + hits.length)
  hits.slice(0, 6).forEach((h) => console.log("   " + h))
}
