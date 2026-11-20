import fs from 'node:fs'
import http from 'node:http'
const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const ck = Array.isArray(cookie) ? cookie : cookie.cookies || [cookie]
const getJSON = (u) => new Promise((res, rej) => { http.get(u, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch { rej(new Error('bad')) } }) }).on('error', rej) })
const list = await getJSON('http://127.0.0.1:9422/json/list')
const page = list.find((t) => t.type === 'page' && String(t.url).includes('60661'))
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
let id = 0
const pend = new Map()
const errs = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errs.push(JSON.stringify(m.params.exceptionDetails).slice(0, 300))
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push(JSON.stringify(m.params.args.map(a => a.value || a.description)).slice(0, 300))
})
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (ex) => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails).slice(0, 200); return r.result?.result?.value }
const cdp = await send('Network.getAllCookies')
await send('Runtime.enable')
for (const c of (cdp.result.cookies || [])) await send('Network.deleteCookies', { name: c.name, domain: c.domain, path: c.path })
for (const c of ck) await send('Network.setCookie', { name: c.name, value: c.value, domain: '127.0.0.1', path: '/', httpOnly: false })
await send('Page.navigate', { url: BASE + '/' })
await sleep(3500)
console.log('title', await ev('document.title'))
console.log('hasUis', await ev("!!document.querySelector('.uis')"))
console.log('uisPages', await ev("!!document.querySelector('.uis-pages')"))
console.log('text', (await ev('document.body.innerText.slice(0,160)'))?.replace(/\n/g, ' | '))
const btns = await ev("[].slice.call(document.querySelectorAll('button')).filter(function(b){return /插件|UI 工作台/.test(b.textContent)}).map(function(b){return b.textContent.trim()})")
console.log('btns', btns)
console.log('errs', errs.slice(0, 4))
ws.close(); process.exit(0)
