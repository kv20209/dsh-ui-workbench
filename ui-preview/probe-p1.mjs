// 诊断：为什么拖右下控点会把元素改成 8×8。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })
const target = await r.json()

const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })
let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) }
})
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })

async function ev(expression) {
  const out = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (out.exceptionDetails) throw new Error(JSON.stringify(out.exceptionDetails).slice(0, 400))
  return out.result.value
}
async function mouse(type, x, y) {
  await send('Input.dispatchMouseEvent', { type, x: Math.round(x), y: Math.round(y), button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
}

await send('Page.navigate', { url: BASE })
await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find((el) => /^(继续|知道了)$/.test((el.textContent || '').trim())); if (b) b.click(); return 1 })()`)
await sleep(800)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2000)

// 选「插槽」元素
const pick = await ev(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas .uis-el'));
  const el = els.find((e) => (e.textContent || '').includes('插槽'));
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
})()`)
console.log('slot rect', JSON.stringify(pick))
await mouse('mousePressed', pick.x + pick.w / 2, pick.y + 12)
await mouse('mouseReleased', pick.x + pick.w / 2, pick.y + 12)
await sleep(600)
const sel = await ev(`(() => {
  const box = document.querySelector('.uis-selbox').getBoundingClientRect();
  const hd = document.querySelector('.uis-hd[data-d="se"]').getBoundingClientRect();
  return { box: { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height) },
           hd: { x: Math.round(hd.x), y: Math.round(hd.y), w: Math.round(hd.width), h: Math.round(hd.height) },
           lbl: (document.querySelector('.uis-selbox .lbl') || {}).textContent };
})()`)
console.log('selected', JSON.stringify(sel))

const hx = sel.hd.x + sel.hd.w / 2
const hy = sel.hd.y + sel.hd.h / 2
await mouse('mousePressed', hx, hy)
await sleep(120)
const afterPress = await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); return { w: e.style.width, h: e.style.height, lbl: (document.querySelector('.uis-selbox .lbl') || {}).textContent } })()`)
console.log('after press', JSON.stringify(afterPress))
await mouse('mouseMoved', hx + 30, hy + 20)
await sleep(150)
const afterMove1 = await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); return { w: e.style.width, h: e.style.height, lbl: (document.querySelector('.uis-selbox .lbl') || {}).textContent, guide: !!document.querySelector('.uis-guide') } })()`)
console.log('after move', JSON.stringify(afterMove1))
await mouse('mouseReleased', hx + 30, hy + 20)
await sleep(300)
ws.close()
