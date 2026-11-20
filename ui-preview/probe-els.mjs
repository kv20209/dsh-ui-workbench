import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\/$/, '')
const CDP = 'http://127.0.0.1:9422'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const tabs = await (await fetch(CDP + '/json/list')).json()
const page = tabs.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
let seq = 0; const waiting = new Map()
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id) } }
await new Promise((r) => (ws.onopen = r))
const send = (method, params) => new Promise((r) => { const i = ++seq; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: BASE + '/', path: '/', httpOnly: true })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(3200)
await js("[...document.querySelectorAll('button')].find(function(b){return b.textContent.trim()==='UI 工作台'}).click()")
await sleep(2000)
console.log('els attrs:', await js("[].slice.call(document.querySelectorAll('.uis-el')).slice(0,12).map(function(e){return {cls:e.className, id:e.getAttribute('data-id')||e.getAttribute('data-el')||'', txt:e.textContent.trim().slice(0,8)}})"))
console.log('doc kinds:', await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');return (d.els||[]).map(function(e){return {id:e.id,kind:e.kind,name:e.name,txt:(e.props&&e.props.text||'').slice(0,8)}})})()"))
ws.close()
