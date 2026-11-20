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
await ev("(function(){ var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='生成'})[0]; if(t) t.click(); return !!t })()")
await sleep(700)
console.log('icons', await ev("document.querySelectorAll('.uis-ltype').length"), 'help', await ev("document.querySelectorAll('.uis-lhelp summary').length"))
// 打开说明浮层，顺便看浮层样式
await ev("(function(){ var a=document.querySelector('.uis-acc'); if(a) a.setAttribute('open',''); return 1 })()")
await sleep(300)
await ev("(function(){ document.querySelectorAll('div').forEach(function(d){ var st=getComputedStyle(d); if(st.position==='fixed' && Number(st.zIndex)>=10){ var r=d.getBoundingClientRect(); if(r.left>innerWidth-420 && r.top>innerHeight-420) d.style.display='none' } }); return 1 })()")
await sleep(200)
const shot = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(new URL('./shots/62-app-p24-gen-card.png', import.meta.url), Buffer.from(shot.result.data, 'base64'))
console.log('saved 62-app-p24-gen-card.png')
ws.close(); process.exit(0)
