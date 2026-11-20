import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { await fetch('http://127.0.0.1:9422/json/close/' + t.id) }
const target = await (await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })).json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0; const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) } })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: (r.exceptionDetails.exception || {}).description }; return r.result.value }
const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(HERE, 'shots', n), Buffer.from(r.data, 'base64')); console.log('saved', n) }
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(600)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2500)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload'); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(600)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2500)
// 删除 demo 元素，只留三形状
await ev(`(() => { const ids = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).map(n => n.getAttribute('data-el')); window.__uisDel = ids; return ids.length })()`)
const place = async (spec, x, y) => {
  await ev(`(() => { document.querySelector('[data-add="${spec}"]').click(); return 1 })()`)
  await sleep(500)
  await ev(`(() => { const rows = Array.from(document.querySelectorAll('.uis-right .uis-sect')); const pos = rows.find(s => { const h = s.querySelector('h4'); return h && (h.textContent||'').indexOf('位置与尺寸') === 0 }); const ins = Array.from(pos.querySelectorAll('.uis-num')); const set = (el, v) => { const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.blur() }; set(ins[0], ${x}); set(ins[1], ${y}); return 1 })()`)
  await sleep(500)
}
await sleep(300)
// 先选中并删除 demo 元素：逐个点图层行 + Delete 太慢，这里直接清掉 10 个
await ev(`(() => { localStorage.removeItem('dsh-ui-studio:doc:v1'); return 1 })()`)
await send('Page.reload'); await sleep(8000)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)
await ev(`(() => { const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')); els.forEach(function(){ }); const key = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true }); window.dispatchEvent(key); return els.length })()`)
await sleep(400)
await ev(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })); return 1 })()`)
await sleep(500)
console.log('cleared', JSON.stringify(await ev(`(() => document.querySelectorAll('.uis-canvas > .uis-el').length)()`)))
await place('shape:round', 120, 140)
await place('shape:square', 320, 140)
await place('shape:poly', 520, 140)
console.log('styles', JSON.stringify(await ev(`(() => Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).map(function (e) { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return { k: e.getAttribute('data-kind'), br: cs.borderRadius, clip: cs.clipPath.slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left) } }))()`)))
await shot('52-app-p15-three-shapes.png')
ws.close(); process.exit(0)
