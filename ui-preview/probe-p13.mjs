import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const OUT = path.join(HERE, 'shots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

async function newTarget() {
  for (const method of ['PUT', 'GET']) {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method })
    if (r.ok) return r.json()
  }
}
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl)
    let id = 0; const pending = new Map(); const handlers = []
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result); return }
      handlers.forEach((h) => h(msg))
    })
    ws.addEventListener('error', (e) => reject(new Error('ws ' + e.message)))
    ws.addEventListener('open', () => resolve({
      on(fn) { handlers.push(fn) },
      send(method, params = {}) { return new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) }) },
      close() { ws.close() },
    }))
  })
}

const target = await newTarget()
console.log('target ok')
const cdp = await connect(target.webSocketDebuggerUrl)
console.log('ws ok')
await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })

const pageErrors = []
cdp.on((msg) => {
  if (msg.method === 'Runtime.exceptionThrown') pageErrors.push((msg.params.exceptionDetails.exception || {}).description || msg.params.exceptionDetails.text)
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') pageErrors.push('console: ' + (msg.params.args || []).map((a) => a.value || a.description || '').join(' ').slice(0, 300))
})
const evaluate = async (expression) => {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) return { __err: JSON.stringify(r.exceptionDetails).slice(0, 300) }
  return r.result.value
}

console.log('navigate')
await cdp.send('Page.navigate', { url: BASE }); await sleep(10000)
console.log('loaded')
console.log('open panel', await evaluate(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if(!leaf) return 'no-entry'; (leaf.closest('button') || leaf).click(); return 'clicked' })()`))
await sleep(2500)
console.log('panel', JSON.stringify(await evaluate(`(() => ({ uis: !!document.querySelector('.uis'), tabs: Array.from(document.querySelectorAll('.uis-tab')).map(n=>n.innerText), adds: Array.from(document.querySelectorAll('[data-add]')).map(n=>n.getAttribute('data-add')), canvas: !!document.querySelector('.uis-canvas') }))()`)))
const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(path.join(OUT, 'dbg-p13.png'), Buffer.from(s.data, 'base64'))
console.log('saved dbg')
console.log('ERRORS', JSON.stringify(pageErrors.slice(0, 8), null, 1))
