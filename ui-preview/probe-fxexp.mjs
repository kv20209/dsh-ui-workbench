import fs from 'node:fs'
const url = 'file:///C:/Users/Administrator/Desktop/uis-fx-test/index.html'
const r = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })
const t = await r.json()
const ws = new WebSocket(t.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const errors = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 700))
  if (m.method === 'Runtime.consoleAPICalled') errors.push('console: ' + m.params.args.map((a) => a.value || a.description).join(' '))
  if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result) }
})
await new Promise((res) => ws.addEventListener('open', res))
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, [res, rej]); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const x = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); return x.exceptionDetails ? { err: JSON.stringify(x.exceptionDetails).slice(0, 400) } : x.result.value }
await send('Page.enable'); await send('Runtime.enable')
await send('Page.navigate', { url })
await new Promise((res) => setTimeout(res, 2500))
console.log('errors', JSON.stringify(errors, null, 1))
console.log('globals', await ev(`({ draw: typeof draw, rgba: typeof rgba, fxBurst: typeof fxBurst, cv: !!document.querySelector('canvas.uis-fx-canvas'), attr: (document.querySelector('canvas.uis-fx-canvas')||{}).getAttribute ? document.querySelector('canvas.uis-fx-canvas').getAttribute('data-fx') : null })`))
console.log('manual-draw', await ev(`(() => {
  const cv = document.querySelector('canvas.uis-fx-canvas'); if (!cv) return 'no-cv'
  if (typeof draw !== 'function') return 'no-draw'
  const g = cv.getContext('2d'); const W = cv.width, H = cv.height
  let fx = {}; try { fx = JSON.parse(cv.getAttribute('data-fx') || '{}') } catch (e) { return 'parse-fail:' + e.message }
  const st = { ps: [], burst: [], mouse: { x: -9999, y: -9999 } }
  for (let k = 0; k < 60; k++) st.ps.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, r: 1, v: Math.random(), ph: Math.random() * 6.28, life: 1, ch: 'x' })
  g.clearRect(0, 0, W, H)
  draw(g, st, fx, W, H, 1.5, 0.016, { size: fx.size || 3, ops: (fx.op == null ? 60 : fx.op) / 100, col: fx.color || '#7aa2ff', mouse: st.mouse })
  const d = g.getImageData(0, 0, W, H).data
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++
  return { name: fx.name, painted: n }
})()`))
ws.close()
