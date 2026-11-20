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
await send('Runtime.enable'); await send('Page.enable')
await js("location.reload()") 
await sleep(2500)
await js("[...document.querySelectorAll('button')].find(function(b){return b.textContent.trim()==='UI 工作台'}).click()")
await sleep(2200)
console.log(await js("(function(){var e=document.querySelector('.uis-el');var out={};for(var i=0;i<e.attributes.length;i++){out[e.attributes[i].name]=e.attributes[i].value}return out})()"))
ws.close()
