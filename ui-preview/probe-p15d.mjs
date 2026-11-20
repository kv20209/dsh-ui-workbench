import fs from 'node:fs'
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
const t = list.find(x => x.url.indexOf('56118') >= 0) || list[0]
const ws = new WebSocket(t.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0; const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) } })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: (r.exceptionDetails.exception || {}).description }; return r.result.value }
await send('Page.enable'); await send('Runtime.enable')
const r = await ev(`(() => { const e = Array.from(document.querySelectorAll('.uis-canvas > .uis-el[data-kind="shape"]'))[0]; const b = e.getBoundingClientRect(); return { x: b.left - 8, y: b.top - 8, w: b.width + 16, h: b.height + 16 } })()`)
console.log('rect', JSON.stringify(r))
const s = await send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 4 } })
fs.writeFileSync('shots/_crop-round-live.png', Buffer.from(s.data, 'base64'))
console.log('saved crop')
ws.close(); process.exit(0)
