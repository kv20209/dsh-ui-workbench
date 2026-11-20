import fs from "node:fs"
const p = "cr06b-pages-modal.html"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a); s = s.replace(a, b) }
rep(".tabbar{position:absolute;z-index:6;left:292px;top:94px;width:968px;", ".tabbar{position:absolute;z-index:6;left:292px;top:10px;width:968px;")
rep('<div class="call" style="left:292px;top:138px;">', '<div class="call" style="left:292px;top:54px;">')
rep('<div class="dot" style="left:270px;top:98px;">1</div>', '<div class="dot" style="left:270px;top:14px;">1</div>')
rep("把原来挤在顶栏里的小页签挪成独立一排，预设/撤销/预览那一行不动。", "顶栏重排成一行：左边页面标签（原「插件版 + 预设」收进「尺寸」下拉），右边撤销/预览/导出不动。")
fs.writeFileSync(p, s, "utf8")
console.log("topbar reworked")
