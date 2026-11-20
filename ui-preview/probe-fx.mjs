// 诊断：抓 P2 特效层的页面异常 / 帧计数 / 像素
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
  if (m.method === 'Runtime.exceptionThrown') {
    errors.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text)
  }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    errors.push('console: ' + (m.params.args || []).map((a) => a.value || a.description).join(' '))
  }
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) }
})
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) return { err: (r.exceptionDetails.exception || {}).description || r.exceptionDetails.text }
  return r.result.value
}

await send('Page.navigate', { url: BASE })
await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent || '').trim())); if (b) b.click(); return true; })()`)
await sleep(600)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
await sleep(2200)

// 直接用页面 API 造一个 fx，绕开点击路径，先确认引擎本身
const made = await ev(`(() => {
  const doc = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  return { els: (doc.els || []).length, fx: doc.fx || null };
})()`)
console.log('doc', JSON.stringify(made))

const clickBlank = await ev(`(() => {
  const c = document.querySelector('.uis-canvas').getBoundingClientRect();
  for (let fy = 0.55; fy <= 0.97; fy += 0.05) for (let fx = 0.12; fx <= 0.94; fx += 0.05) {
    const x = c.x + c.width * fx, y = c.y + c.height * fy;
    const hit = document.elementFromPoint(x, y);
    if (hit && hit.closest && !hit.closest('.uis-el') && !hit.closest('.uis-selbox') && !hit.closest('.uis-hd')) return { x: Math.round(x), y: Math.round(y) };
  }
  return null;
})()`)
console.log('blank', JSON.stringify(clickBlank))

const dispatch = async (x, y) => {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 })
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 })
  await sleep(600)
}
if (clickBlank) await dispatch(clickBlank.x, clickBlank.y)
console.log('sections', JSON.stringify(await ev(`Array.from(document.querySelectorAll('.uis-right .uis-sect h4')).map((x) => x.textContent.replace(/\\s+/g,' ').trim())`)))

await ev(`(() => { const d = Array.from(document.querySelectorAll('.uis-fxg div')).find((x) => x.textContent.trim() === '粒子漂浮'); d.click(); return true; })()`)
await sleep(2500)

console.log('fx dom', JSON.stringify(await ev(`(() => {
  const box = document.querySelector('.uis-fx');
  const cv = document.querySelector('.uis-fx canvas');
  if (!cv) return { canvas: false, box: !!box };
  const g = cv.getContext('2d');
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++;
  const cs = getComputedStyle(cv);
  return { canvas: true, attr: [cv.width, cv.height], css: [cs.width, cs.height], painted: n, boxRect: box.getBoundingClientRect().toJSON() };
})()`)))
console.log('errors', JSON.stringify(errors.slice(0, 5), null, 1))
ws.close()
