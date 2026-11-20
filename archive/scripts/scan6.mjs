import fs from "node:fs"
const lines = fs.readFileSync("plugin/client.js", "utf8").split("\n")
const show = (re, n = 12) => {
  const hits = []
  lines.forEach((l, i) => { if (re.test(l)) hits.push((i + 1) + ": " + l.trim().slice(0, 170)) })
  console.log("### " + re + " -> " + hits.length)
  hits.slice(0, n).forEach((h) => console.log("  " + h))
}
show(/function stylePatch/)
show(/画布背景|画布尺寸|未选中/)
show(/function setAnim|setAnim\(/)
show(/ANIM_MAP\[selected\.style\.anim\]/, 5)
