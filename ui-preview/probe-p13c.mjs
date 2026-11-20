import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const target = await (await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })).json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0; const pending = new Map()
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) } })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: JSON.stringify(r.exceptionDetails).slice(0,400) }; return r.result.value }
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)
console.log('last el', JSON.stringify(await ev(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); const e=(d.els||[]).slice(-1)[0]; return e ? {kind:e.kind,name:e.name,id:e.id,kids:(e.props&&e.props.kids||[]).length,expandable:e.props&&e.props.expandable} : null })()`)))
console.log('right h4', JSON.stringify(await ev(`Array.from(document.querySelectorAll('.uis-right h4')).map(n=>n.innerText)`)))
console.log('status', JSON.stringify(await ev(`(document.querySelector('.uis-status')||{}).innerText`)))
console.log('canvas last html', JSON.stringify(await ev(`(() => { const els=document.querySelectorAll('.uis-canvas > .uis-el'); const e=els[els.length-1]; return e ? {cls:e.className, attrs:Array.from(e.attributes).map(a=>a.name+'='+a.value).slice(0,8)} : null })()`)))
ws.close(); process.exit(0)
