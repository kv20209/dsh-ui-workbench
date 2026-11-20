import fs from "node:fs"
for (const f of ["docs/requirements-v1.0.md", "docs/boundary-v1.0.md"]) {
  const lines = fs.readFileSync(f, "utf8").split("\n")
  console.log("==== " + f + " (" + lines.length + " lines)")
  const show = (re, n = 10) => {
    const hits = []
    lines.forEach((l, i) => { if (re.test(l)) hits.push((i + 1) + ": " + l.trim().slice(0, 150)) })
    console.log("  ### " + re + " -> " + hits.length)
    hits.slice(0, n).forEach((h) => console.log("    " + h))
  }
  show(/点击行为|跳转|弹窗/)
  show(/时长|延迟|duration/)
  show(/多画布|页面|画布列表/)
}
