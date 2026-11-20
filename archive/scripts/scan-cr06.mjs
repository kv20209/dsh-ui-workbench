import fs from "node:fs"
const s = fs.readFileSync("plugin/client.js", "utf8")
const lines = s.split("\n")
const show = (re, n = 6) => {
  const hits = []
  lines.forEach((l, i) => { if (re.test(l)) hits.push((i + 1) + ": " + l.trim().slice(0, 150)) })
  console.log("### " + re + " -> " + hits.length)
  hits.slice(0, n).forEach((h) => console.log("  " + h))
}
show(/duration|时长/)
show(/点击行为|clickMode|linkMode|action:/)
show(/pages|currentPage|pageId/)
show(/modal|弹窗|popup|drawer/)
