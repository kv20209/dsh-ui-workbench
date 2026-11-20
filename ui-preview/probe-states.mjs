// 诊断：按钮四态是否落盘 + readStore 是否保留 theme/bgImg
import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const r0 = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })
const t = await r0.json()
const ws = new WebSocket(t.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result) } })
await new Promise((res) => ws.addEventListener('open', res))
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, [res, rej]); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value }
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
async function openPanel() {
  await send('Page.navigate', { url: BASE }); await sleep(9000)
  await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
  await sleep(600)
  await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button')||leaf).click(); return 1 })()`)
  await sleep(2200)
}
const DOC = `JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}')`
const BTNSTYLE = `(() => { const d = ${DOC}; const b = (d.els||[]).find((e)=>e.kind==='button'); return { keys: b && b.style ? Object.keys(b.style) : null, states: b && b.style ? b.style.states : null } })()`
await openPanel()
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await openPanel()

const pos = await ev(`(() => { const el = Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e)=>e.querySelector('.e-btn')); const r = el.getBoundingClientRect(); return { x: Math.round(r.x+r.width/2), y: Math.round(r.y+r.height/2) } })()`)
for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: pos.x, y: pos.y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
await sleep(700)
console.log('section?', await ev(`Array.from(document.querySelectorAll('.uis-right .uis-sect h4')).map((x)=>x.textContent.replace(/\\s+/g,' ').trim())`))
const segPos = await ev(`(() => { const el = Array.from(document.querySelectorAll('.uis-right .uis-mini3 div')).find((x)=>(x.textContent||'').trim()==='悬停'); if(!el) return null; const r=el.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)} })()`)
console.log('segPos', segPos)
for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: segPos.x, y: segPos.y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
await sleep(700)
console.log('preview?', await ev(`(() => { const el = Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e)=>e.querySelector('.e-btn')); return el.className })()`))
await ev(`(() => {
  const rows = Array.from(document.querySelectorAll('.uis-xrow'));
  const row = rows.find((r) => ((r.querySelector('span')||{}).textContent||'').trim() === '背景色');
  const hex = row.querySelector('.uis-hex'); hex.focus();
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(hex, '#ff8800'); hex.dispatchEvent(new Event('input', { bubbles: true })); hex.blur();
  return 1 })()`)
await sleep(1500)
console.log('mem css', await ev(`(() => { const b = document.querySelector('.uis-canvas .e-btn'); return getComputedStyle(b).backgroundColor })()`))
console.log('store1', await ev(BTNSTYLE))
await sleep(1500)
console.log('store2', await ev(BTNSTYLE))
ws.close()
