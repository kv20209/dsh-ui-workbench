import fs from 'node:fs'
import http from 'node:http'

const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const ck = Array.isArray(cookie) ? cookie : cookie.cookies || [cookie]
const getJSON = (u) => new Promise((res, rej) => { http.get(u, (r) => { let b=''; r.on('data',(c)=>b+=c); r.on('end',()=>{ try{res(JSON.parse(b))}catch{rej(new Error('bad'))} }) }).on('error', rej) })
const list = await getJSON('http://127.0.0.1:9422/json/list')
const page = list.find((t) => t.type === 'page' && String(t.url).includes('60661'))
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
let id = 0
const pend = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : r.result }
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
for (const c of (await send('Network.getAllCookies')).result.cookies || []) await send('Network.deleteCookies', { name: c.name, domain: c.domain, path: c.path })
for (const c of ck) await send('Network.setCookie', { name: c.name, value: c.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: BASE + '/' }); await sleep(3000)
console.log('stored:', await ev("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var p=(d.pages||[])[0];return p?{page:p.id,els:(p.els||[]).map(function(e){return {id:e.id,kind:e.kind,name:e.name,kids:e.props&&e.props.kids?e.props.kids.length:0}})}:'none'})()"))
await ev("document.querySelectorAll('button').forEach(function(b){if(b.textContent.trim()==='UI 工作台')b.click()})")
await sleep(2500)
console.log('canvas el ids:', await ev("(function(){return [].slice.call(document.querySelectorAll('.uis-el')).map(function(e){return e.getAttribute('data-el')})})()"))
ws.close(); process.exit(0)
