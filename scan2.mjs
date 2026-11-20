import fs from "node:fs"
const lines = fs.readFileSync("plugin/client.js", "utf8").split("\n")
const show = (re, n = 8) => {
  const hits = []
  lines.forEach((l, i) => { if (re.test(l)) hits.push((i + 1) + ": " + l.trim().slice(0, 160)) })
  console.log("### " + re + " -> " + hits.length)
  hits.slice(0, n).forEach((h) => console.log("  " + h))
}
show(/href|linkTo|goto|jump|scrollTo|target:/, 12)
show(/style\.anim|anim:/, 10)
show(/ANIM_MAP|ANIM_LIST/, 6)
