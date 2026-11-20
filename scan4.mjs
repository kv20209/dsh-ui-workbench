import fs from "node:fs"
const lines = fs.readFileSync("plugin/client.js", "utf8").split("\n")
const show = (re, n = 12) => {
  const hits = []
  lines.forEach((l, i) => { if (re.test(l)) hits.push((i + 1) + ": " + l.trim().slice(0, 170)) })
  console.log("### " + re + " -> " + hits.length)
  hits.slice(0, n).forEach((h) => console.log("  " + h))
}
show(/function renderOne|function elNode|function drawEl|innerHTML = html|\.jump/)
show(/function (doExport|exportNow|toHTML|buildHTML|makeIndex)/)
show(/DOCTYPE|index\.html/)
show(/function (load|normalizeDoc|defDoc|blankDoc)/)
