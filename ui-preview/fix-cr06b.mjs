import fs from "node:fs"
const p = "cr06-plan.html"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a); s = s.replace(a, b) }
rep('  <div class="mask">这块是 DSH 的<br>会话浮层，与本功能无关</div>',
    '  <div class="mask" style="left:932px;top:432px;width:362px;height:520px;background:#0c0f14;color:#5f6878;font-size:11px;line-height:1.9">右栏其余部分保持原样<br>（本次只改「点击行为 / 动效 / 归属」三块）<br><br>底下那块是 DSH 的会话浮层，与本功能无关</div>')
rep(".legend{height:182px;", ".legend{height:196px;")
fs.writeFileSync(p, s, "utf8")
console.log("mask2 added")
