import fs from "node:fs"
let s = fs.readFileSync("cr04-group.html", "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a); s = s.replace(a, b) }
rep('style="left:300px;top:292px;width:186px;height:44px;"', 'style="left:306px;top:300px;width:200px;height:42px;"')
rep('style="left:300px;top:246px;"', 'style="left:306px;top:252px;"')
rep('class="rpanel" style="left:1004px;top:64px;"', 'class="rpanel" style="left:940px;top:60px;"')
rep('<div class="dot" style="left:286px;top:286px;">1</div>', '<div class="dot" style="left:292px;top:298px;">1</div>')
rep('<div class="dot" style="left:286px;top:242px;">2</div>', '<div class="dot" style="left:292px;top:250px;">2</div>')
rep('<div class="dot" style="left:456px;top:288px;">3</div>', '<div class="dot" style="left:494px;top:298px;">3</div>')
rep('<div class="dot" style="left:988px;top:60px;">4</div>', '<div class="dot" style="left:924px;top:58px;">4</div>')
// 盖住无关的 DSH 浮层（吉祥物/余额气泡）
rep('  <div class="dot" style="left:0px;top:696px;">5</div>', [
  '  <div style="position:absolute;left:1072px;top:700px;width:222px;height:250px;background:#0f1218;border:1px dashed #2f3744;border-radius:10px;display:grid;place-items:center;text-align:center;color:#5f6878;font-size:10.5px;line-height:1.7;padding:10px">这块是 DSH 的<br>会话浮层，与本功能无关</div>',
  '  <div class="dot" style="left:0px;top:696px;">5</div>',
].join("\n"))
fs.writeFileSync("cr04-group.html", s, "utf8")
console.log("layout adjusted")
