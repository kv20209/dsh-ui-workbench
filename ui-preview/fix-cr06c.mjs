import fs from "node:fs"
const p = "cr06b-pages-modal.html"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a); s = s.replace(a, b) }
rep(".tabbar{position:absolute;left:292px;top:58px;", ".tabbar{position:absolute;left:292px;top:94px;")
rep('<div class="call" style="left:292px;top:104px;">', '<div class="call" style="left:292px;top:138px;">')
rep('<div class="dot" style="left:270px;top:62px;">1</div>', '<div class="dot" style="left:270px;top:98px;">1</div>')
rep("位置就在原顶栏那一行，不加高。", "把原来挤在顶栏里的小页签挪成独立一排，预设/撤销/预览那一行不动。")
rep("验收点是「一眼看到 +，点一下真的多一页」。", "验收点是「一眼看到「＋新建页面」，点一下真的多一页、且能改名/关掉」。")
fs.writeFileSync(p, s, "utf8")
console.log("tabbar moved")
