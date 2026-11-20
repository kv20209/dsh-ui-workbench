import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\/$/, '')
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
const target = list.find((t) => t.type === 'page')
const ws = new WebSocket(target.webSocketDebuggerUrl)
let id = 0
const waiters = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id) }
})
await new Promise((r) => ws.addEventListener('open', r))
const send = (method, params = {}) => new Promise((res) => { const i = ++id; waiters.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  return r.result?.result?.value
}

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || BASE + '/', path: '/', httpOnly: true })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(4000)
console.log('before:', await evalJs("(() => { const v = localStorage.getItem('dsh-ui-studio:doc:v1'); return { keys: Object.keys(localStorage).length, has: !!v, len: v ? v.length : 0 } })()"))
await evalJs("(() => { localStorage.removeItem('dsh-ui-studio:doc:v1'); return 1 })()")
console.log('after remove:', await evalJs("localStorage.getItem('dsh-ui-studio:doc:v1') ? 'still' : 'gone'"))
await send('Page.reload', { ignoreCache: true })
await sleep(4000)
console.log('after reload:', await evalJs("(() => { const v = localStorage.getItem('dsh-ui-studio:doc:v1'); return { has: !!v, len: v ? v.length : 0 } })()"))
await evalJs("[...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'UI 工作台')?.click()")
await sleep(2000)
console.log('tabs:', await evalJs("[...document.querySelectorAll('.uis-pagetab')].map(x => x.textContent.trim())"))
ws.close()
