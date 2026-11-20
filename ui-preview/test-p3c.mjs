import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const OUT = 'C:/Users/Administrator/Desktop/uis-fx-test'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

const target = async () => {
  const r = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })
  const t = await r.json()
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  let id = 0
  const pend = new Map()
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result) }
  })
  await new Promise((res) => ws.addEventListener('open', res))
  const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, [res, rej]); ws.send(JSON.stringify({ id: mid, method, params })) })
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600)); return r.result.value }
  return { ws, send, ev }
}

const app = await target()
await app.send('Page.enable'); await app.send('Runtime.enable'); await app.send('Network.enable')
await app.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await app.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await app.send('Page.navigate', { url: BASE }); await sleep(9000)
await app.ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(400)
await app.ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)

const shot = async (n) => { const s = await app.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(HERE, 'shots', n), Buffer.from(s.data, 'base64')); console.log('saved', n) }
const dump = (label, expr) => app.ev(expr).then((v) => console.log(label, JSON.stringify(v)))

// 1) 取消选中：点画布空白处
await dump('deselect', `(() => {
  const c = document.querySelector('.uis-canvas'); if (!c) return 'no-canvas'
  const r = c.getBoundingClientRect()
  for (let gy = 0.05; gy < 1; gy += 0.05) for (let gx = 0.05; gx < 1; gx += 0.05) {
    const x = r.left + r.width * gx, y = r.top + r.height * gy
    const el = document.elementFromPoint(x, y)
    if (!el) continue
    if (el.closest('.uis-el') || el.closest('.uis-selbox') || el.closest('.uis-ctag')) continue
    if (!el.closest('.uis-canvas')) continue
    c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }))
    return { x: Math.round(x), y: Math.round(y) }
  }
  return 'no-blank'
})()`)
await sleep(700)
await dump('fx-panel', `(() => ({ hasGrid: !!document.querySelector('.uis-fxg'), n: document.querySelectorAll('.uis-fxg div').length }))()`)

// 2) 选「粒子漂浮」
await dump('pick-fx', `(() => { const d = Array.from(document.querySelectorAll('.uis-fxg div')).find((e) => (e.textContent||'').trim() === '粒子漂浮'); if (d) d.click(); return !!d })()`)
await sleep(1800)
await dump('editor-fx', `(() => {
  const cv = document.querySelector('.uis-fx canvas')
  if (!cv) return { canvas: false }
  const g = cv.getContext('2d')
  const d = g.getImageData(0, 0, cv.width, cv.height).data
  let n = 0
  for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++
  return { canvas: true, w: cv.width, h: cv.height, painted: n }
})()`)
await shot('27-app-p3c-fx-editor.png')

// 3) 导出
await app.ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-btn,.btn')).find((e) => (e.textContent||'').trim() === '导出包'); if (b) b.click(); return !!b })()`)
await sleep(1400)
await dump('dialog', `(() => { const m = document.querySelector('.uis-mcard'); return { open: !!m, title: m ? m.querySelector('h3').textContent : null, dir: m ? m.querySelector('input').value : null } })()`)
await dump('set-dir', `(() => {
  const inp = document.querySelector('.uis-mcard input'); if (!inp) return 'no-input'
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
  setter.call(inp, '${OUT}')
  inp.dispatchEvent(new Event('input', { bubbles: true }))
  return inp.value
})()`)
await sleep(500)
await dump('run', `(() => { const b = Array.from(document.querySelectorAll('.uis-mcard .uis-btn')).find((e) => /开始导出/.test(e.textContent||'')); if (b) b.click(); return !!b })()`)
for (let i = 0; i < 24; i++) {
  await sleep(700)
  const msg = await app.ev(`(() => { const m = document.querySelector('.uis-mcard .msg'); return m ? m.textContent : '' })()`)
  if (msg) { console.log('export-msg', msg); break }
}
await shot('28-app-p3c-export-fx.png')
await dump('files', `(() => { const m = document.querySelector('.uis-mcard'); return m ? m.querySelector('.list').innerText.replace(/\\n/g, ' | ') : null })()`)

// 4) 打开导出页，验粒子
const url = 'file:///' + OUT.replace(/^\/+/, '') + '/index.html'
await app.send('Page.navigate', { url }); await sleep(3500)
await dump('export-fx', `(() => {
  const list = Array.from(document.querySelectorAll('canvas.uis-fx-canvas'))
  if (!list.length) return { canvases: 0 }
  const cv = list[0]
  const g = cv.getContext('2d')
  const d = g.getImageData(0, 0, cv.width, cv.height).data
  let n = 0
  for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++
  return { canvases: list.length, w: cv.width, h: cv.height, painted: n, pages: document.querySelectorAll('.uis-page').length }
})()`)
await shot('29-p3c-export-fx-page.png')

const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8')
console.log('index-size', html.length, 'hasFxScript', html.includes('uis-fx-canvas'), 'hasCanvasCall', html.includes('requestAnimationFrame'))
app.ws.close()
