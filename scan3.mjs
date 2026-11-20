import fs from "node:fs"
const lines = fs.readFileSync("plugin/client.js", "utf8").split("\n")
const show = (re, n = 14) => {
  const hits = []
  lines.forEach((l, i) => { if (re.test(l)) hits.push((i + 1) + ": " + l.trim().slice(0, 170)) })
  console.log("### " + re + " -> " + hits.length)
  hits.slice(0, n).forEach((h) => console.log("  " + h))
}
show(/function (addPage|switchPage|renamePage|removePage|pageSnap)/)
show(/function (setAnim|removeAnim|patchEl|docPatch|setTab)/)
show(/function (renderEl|elHtml|elementHtml)/)
show(/function (buildExport|exportHtml|makeHtml|doExport)/)
