// 诊断：刷新后 .uis-fx 是否存在，doc.fx 实际内容
import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json()
const ws = new WebSocket(t.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const errors = []
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.method === 'Runtime.exceptionThrown') errors.push(((m.params.exceptionDetails.exception || {}).description || '').split('\n')[0])
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) }
})
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) return { err: (r.exceptionDetails.exception || {}).description || r.exceptionDetails.text }
  return r.result.value
}

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await send('Page.navigate', { url: BASE })
await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent || '').trim())); if (b) b.click(); return true; })()`)
await sleep(500)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
await sleep(2500)

console.log('state1', JSON.stringify(await ev(`(() => {
  const doc = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  const cv = document.querySelector('.uis-canvas');
  return { fxRaw: doc.fx ? Object.keys(doc.fx) : null, fxName: doc.fx && doc.fx.name,
    canvasKids: cv ? Array.from(cv.children).slice(0, 3).map((x) => x.className || x.tagName) : null,
    fxEl: !!document.querySelector('.uis-fx'), els: document.querySelectorAll('.uis-el').length,
    playBtn: (Array.from(document.querySelectorAll('.uis-btn')).find((b) => /动效播放/.test(b.textContent)) || {}).textContent };
})()`)))

await ev(`(() => {
  const c = document.querySelector('.uis-canvas').getBoundingClientRect();
  for (let fy = 0.55; fy <= 0.97; fy += 0.05) for (let fx = 0.12; fx <= 0.94; fx += 0.05) {
    const x = c.x + c.width * fx, y = c.y + c.height * fy;
    const hit = document.elementFromPoint(x, y);
    if (hit && hit.closest && !hit.closest('.uis-el') && !hit.closest('.uis-selbox') && !hit.closest('.uis-hd')) {
      document.querySelector('.uis-canvas').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }));
      return { x: Math.round(x), y: Math.round(y) };
    }
  }
  return null;
})()`)
await sleep(800)
await ev(`(() => { const d = Array.from(document.querySelectorAll('.uis-fxg div')).find((x) => x.textContent.trim() === '粒子漂浮'); if (d) d.click(); return !!d; })()`)
await sleep(2000)
console.log('state1b', JSON.stringify(await ev(`(() => {
  const doc = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  return { fx: doc.fx && doc.fx.name, fxEl: !!document.querySelector('.uis-fx'), painted: document.querySelector('.uis-fx canvas') ? 1 : 0 };
})()`)))

await ev(`location.reload()`)
await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent || '').trim())); if (b) b.click(); return true; })()`)
await sleep(500)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
await sleep(2500)

console.log('state2', JSON.stringify(await ev(`(() => {
  const doc = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  const cv = document.querySelector('.uis-canvas');
  return { fxRaw: doc.fx ? Object.keys(doc.fx) : null, fxName: doc.fx && doc.fx.name,
    canvasKids: cv ? Array.from(cv.children).slice(0, 3).map((x) => x.className || x.tagName) : null,
    fxEl: !!document.querySelector('.uis-fx'), els: document.querySelectorAll('.uis-el').length,
    playBtn: (Array.from(document.querySelectorAll('.uis-btn')).find((b) => /动效播放/.test(b.textContent)) || {}).textContent };
})()`)))
console.log('errors', JSON.stringify(errors.slice(0, 4)))
ws.close()
