const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
const t = list.find(x => x.url.indexOf('56118') >= 0) || list[0]
const ws = new WebSocket(t.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0; const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) } })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: (r.exceptionDetails.exception || {}).description }; return r.result.value }
await send('Runtime.enable')
console.log(JSON.stringify(await ev(`(() => { const e = Array.from(document.querySelectorAll('.uis-canvas > .uis-el[data-kind="shape"]'))[0]; if (!e) return 'no'; const cs = getComputedStyle(e); return { inline: e.getAttribute('style'), br: cs.borderRadius, bg: cs.backgroundColor, clip: cs.clipPath, w: cs.width, h: cs.height, cls: e.className } })()`), null, 1))
ws.close(); process.exit(0)
