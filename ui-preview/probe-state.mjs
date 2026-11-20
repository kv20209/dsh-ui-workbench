import fs from 'node:fs'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const tabs = await (await fetch('http://127.0.0.1:9422/json/list')).json()
const t = tabs.find((x) => x.type === 'page')
const ws = new WebSocket(t.webSocketDebuggerUrl)
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })
let id = 0; const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
const send = (method, params) => new Promise((res, rej) => { const i = ++id; pending.set(i, (m) => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value }

const info = await ev(`(function(){
  var keys=Object.keys(localStorage);
  var d=localStorage.getItem('dsh-ui-studio:doc:v1');
  return {
    keys: keys,
    docLen: d? d.length : 0,
    docHead: d? d.slice(0,120) : null,
    rows: document.querySelectorAll('[data-lay-id]').length,
    right: (document.querySelector('.uis-right')||{textContent:''}).textContent.slice(0,160),
    tabs: [...document.querySelectorAll('.uis-tabs *')].slice(0,8).map(function(e){return e.textContent.trim()}).join('|')
  }
})()`)
console.log(JSON.stringify(info, null, 2))
ws.close(); process.exit(0)
