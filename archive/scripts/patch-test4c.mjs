import fs from 'node:fs'
const F = 'ui-preview/test-export-modal4.mjs'
let s = fs.readFileSync(F, 'utf8')
const start = s.indexOf('const box = await js(')
const end = s.indexOf("console.log('rhead:'")
if (start < 0 || end < 0) throw new Error('anchors missing ' + start + '/' + end)
const replacement = [
  "const btnId = await js(\"(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var e=(d.els||[]).filter(function(x){return x.kind==='button'})[0];return e?e.id:''})()\")",
  "console.log('btnId:', btnId)",
  "const box = btnId ? await js(\"(function(){var e=document.querySelector('[data-id=\\\"\" + btnId + \"\\\"]');if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()\") : null",
  "console.log('box:', JSON.stringify(box))",
  "if (box) {",
  "  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 })",
  "  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 })",
  "}",
  "await sleep(900)",
  "",
].join('\n')
s = s.slice(0, start) + replacement + s.slice(end)
fs.writeFileSync(F, s, 'utf8')
console.log('patched; size', s.length)
