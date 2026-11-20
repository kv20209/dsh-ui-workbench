import fs from "node:fs"
const p = "CHANGELOG.md"
let s = fs.readFileSync(p, "utf8")
if (!s.includes("图层面板")) {
  s = s.replace(/^## /m, "## v0.11.0 补记\n- 左栏新增「图层」页签：页面/元素树、点行选中并跨页定位、◉/◌ 编辑隐藏、🔒 锁定（仍可选中改属性）、拖到别的页面＝移过去，页签支持 × 关闭与「＋ 新建页面」。\n\n## ")
  fs.writeFileSync(p, s, "utf8")
  console.log("changelog updated")
} else console.log("already")
