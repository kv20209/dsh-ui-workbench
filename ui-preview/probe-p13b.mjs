import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const r0 = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })
const target = await r0.json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0; const pending = new Map(); const errs = []
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); return }
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception||{}).description || m.params.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('console:' + (m.params.args||[]).map(a=>a.value||a.description||'').join(' ').slice(0,200))
})
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: JSON.stringify(r.exceptionDetails).slice(0,400) }; return r.result.value }
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2000)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload'); await sleep(9000)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)
console.log('before', await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`))
console.log('click', await ev(`(() => { const c = Array.from(document.querySelectorAll('[data-add]')).find(n=>n.getAttribute('data-add')==='preset:searchbar'); if(!c) return 'no-card'; c.click(); return 'ok' })()`))
await sleep(900)
console.log('after count', await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`))
console.log('toast', await ev(`(document.querySelector('.uis-toast')||{}).innerText || ''`))
console.log('kinds', await ev(`Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).map(e=>e.getAttribute('data-kind'))`))
console.log('errs', JSON.stringify(errs.slice(0,4), null, 1))
ws.close(); process.exit(0)
