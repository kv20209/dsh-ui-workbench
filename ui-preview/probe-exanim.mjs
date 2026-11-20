import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { await fetch('http://127.0.0.1:9422/json/close/' + t.id) }
const target = await (await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })).json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0; const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) } })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: (r.exceptionDetails.exception || {}).description }; return r.result.value }
await send('Page.enable'); await send('Runtime.enable')
const url = 'file:///C:/Users/Administrator/Desktop/dsh-ui-studio-%E5%AF%BC%E5%87%BA/index.html'
await send('Page.navigate', { url }); await sleep(2500)
console.log('before', JSON.stringify(await ev(`(() => { const n = document.querySelector('[data-anim]'); if(!n) return 'none'; const cs = getComputedStyle(n); return { name: cs.animationName, dur: cs.animationDuration, inline: n.getAttribute('style').slice(-60) } })()`)))
console.log('click', await ev(`(() => { const n = document.querySelector('[data-anim]'); n.click(); return 'ok' })()`))
await sleep(150)
console.log('after', JSON.stringify(await ev(`(() => { const n = document.querySelector('[data-anim]'); const cs = getComputedStyle(n); return { name: cs.animationName, dur: cs.animationDuration, iter: cs.animationIterationCount, play: cs.animationPlayState } })()`)))
const s = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(path.join(HERE, 'shots', '50-p14-export-click-anim.png'), Buffer.from(s.data, 'base64'))
console.log('saved 50')
ws.close(); process.exit(0)
