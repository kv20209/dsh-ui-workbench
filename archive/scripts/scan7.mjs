import fs from "node:fs"
const lines = fs.readFileSync("plugin/client.js", "utf8").split("\n")
const show = (re, n = 20) => {
  const hits = []
  lines.forEach((l, i) => { if (re.test(l)) hits.push((i + 1) + ": " + l.slice(0, 190)) })
  console.log("### " + re + " -> " + hits.length)
  hits.slice(0, n).forEach((h) => console.log(h))
}
show(/function syncPages|function pageSnap|function withPage/)
