import fs from "node:fs"
const p = "cr06-plan.html"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a); s = s.replace(a, b) }
rep(".rp{position:absolute;left:940px;top:60px;width:340px;", ".rp{position:absolute;left:932px;top:58px;width:352px;overflow:hidden;")
rep(".rp .kv label{width:54px;color:#8a93a3;font-size:11px;flex:0 0 54px}", ".rp .kv label{width:50px;color:#8a93a3;font-size:11px;flex:0 0 50px}")
rep(".rp .inp.sm{width:66px;justify-content:flex-end}", ".rp .inp.sm{width:60px;justify-content:flex-end;flex:0 0 60px}")
rep(".legend{height:150px;", ".legend{height:182px;")
rep(".legend .it{display:flex;gap:8px;align-items:flex-start;width:calc(50% - 12px);color:#aeb7c6;font-size:11.5px;line-height:1.6}", ".legend .it{display:flex;gap:8px;align-items:flex-start;width:calc(50% - 14px);color:#aeb7c6;font-size:11.5px;line-height:1.55;margin-bottom:2px}")
rep('<div class="dot" style="left:922px;top:196px;">4</div>', '<div class="dot" style="left:914px;top:190px;">4</div>')
fs.writeFileSync(p, s, "utf8")
console.log("polished")
