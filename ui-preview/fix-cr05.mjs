import fs from "node:fs"
const p = "cr05-layers.html"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a); s = s.replace(a, b) }
rep('.lp{position:absolute;left:8px;top:92px;width:262px;', '.lp{position:absolute;left:8px;top:92px;width:262px;height:612px;display:flex;flex-direction:column;')
rep('    <div class="lfoot"><span>拖动行可排序</span><span>／ 组合可折叠</span></div>',
[
 '    <div class="lfoot"><span>拖动行可排序</span><span>／ 组合可折叠</span></div>',
 '    <div style="flex:1;border-top:1px solid #232a34;display:grid;place-items:center;color:#4d5563;font-size:10.5px;text-align:center;line-height:1.8;padding:10px">下面这半个面板<br>（画布尺寸 W/H）保持不变</div>',
].join("\n"))
fs.writeFileSync(p, s, "utf8")
console.log("lp filled")
