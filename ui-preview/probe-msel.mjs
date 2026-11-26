// 多选标识保持验证：Ctrl+A 全选 → 按在其中一个元素上，虚线标识不应消失
import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const DOC_KEY = 'dsh-ui-studio:doc:v1'
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { try { await fetch('http://127.0.0.1:9422/json/close/' + t.id) } catch (e) {} }
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0; const pend = new Map(); const errs = []
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') errs.push(((m.params.exceptionDetails.exception || {}).description || '').slice(0, 160)); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : null }
const msel = () => ev("document.querySelectorAll('.uis-canvas .uis-el.is-msel').length")

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(2500)
await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
await send('Page.reload'); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(900)
for (let i = 0; i < 3; i++) {
  await ev("(function(){var n=document.querySelector('[data-add=\"rect\"]'); if(n){n.click();return true} return false})()")
  await sleep(450)
}
const els = await ev("document.querySelectorAll('.uis-canvas .uis-el').length")
// Ctrl+A 全选
await ev("document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'a',code:'KeyA',ctrlKey:true,bubbles:true})); 1")
await sleep(500)
const n1 = await msel()
// 按住其中一个（不按 Shift）——修复前这一下会清空多选
const down = await ev(`(function(){
  var el=document.querySelectorAll('.uis-canvas .uis-el')[0];
  var r=el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,button:0,buttons:1,pointerId:1}));
  return 'sent';
})()`)
await sleep(300)
const n2 = await msel()
await ev("window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:800,clientY:400,button:0,buttons:0,pointerId:1})); 1")
await sleep(300)
const n3 = await msel()
console.log(JSON.stringify({ els, ctrlA: n1, down, afterDown: n2, afterUp: n3, errs }))
console.log(n1 >= 3 && n2 >= 3 ? 'PASS 多选标识保持' : 'FAIL 多选标识被清空')
ws.close(); process.exit(0)
