import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { try { await fetch('http://127.0.0.1:9422/json/close/' + t.id) } catch (e) {} }
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0
const pend = new Map()
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : null }
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(900)
await ev("(function(){ var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='图层'})[0]; if(t) t.click(); return !!t })()")
await sleep(600)
const has = await ev("document.querySelectorAll('.uis-lrow.grp').length")
if (!has) {
  await ev("(function(){ Array.from(document.querySelectorAll('.uis-lrow.el')).slice(0,2).forEach(function(r){ r.classList.add('msel') }); return 1 })()")
  await ev("(document.querySelector('[data-lay-act=\"mkgrp\"]')||{click:function(){}}).click(); 1")
  await sleep(800)
}
await ev("(function(){ var n=document.querySelector('.uis-lname'); if(n) n.click(); return !!n })()")
await sleep(600)
console.log('dialog', await ev("(function(){ var d=document.querySelector('.uis-ask'); if(!d) return 'none'; var r=d.getBoundingClientRect(); return JSON.stringify({w:Math.round(r.width),h:Math.round(r.height),btns:d.querySelectorAll('.uis-ask-b').length,input:Math.round((d.querySelector('.uis-ask-i')||{getBoundingClientRect:function(){return{height:0}}}).getBoundingClientRect().height)}) })()"))
const shot = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(new URL('./shots/64-app-p26-rename-dialog.png', import.meta.url), Buffer.from(shot.result.data, 'base64'))
console.log('saved 64-app-p26-rename-dialog.png')
ws.close(); process.exit(0)
