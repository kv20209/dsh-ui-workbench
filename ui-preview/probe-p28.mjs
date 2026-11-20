import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0
const pend = new Map()
const errs = []
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return }
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text)
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : null }
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(900)
await ev("(function(){ var e=document.querySelector('.uis-canvas > .uis-el'); if(e){ e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:1,clientY:1})); } return !!e })()")
await sleep(700)
await ev("(function(){ var s=Array.from(document.querySelectorAll('.uis-sect')).filter(function(n){return ((n.querySelector('h4')||{}).textContent||'').indexOf('点击跳转')===0})[0]; if(!s) return 'no'; var r=s.getBoundingClientRect(); var p=s.parentElement; while(p && p.scrollHeight<=p.clientHeight+4) p=p.parentElement; if(p){ var pr=p.getBoundingClientRect(); p.scrollTop += (r.top-pr.top)-120 } return 'ok' })()")
await sleep(500)
// 点画布空白 → 右栏画布设置 → 上传背景图（用 CDP 设 file input 太麻烦，这里只验证 seg 宽度与溢出）
const seg = await ev(`(function(){ var el=document.querySelector('.uis-canvas'); var r=el?el.getBoundingClientRect():null; var s=Array.from(document.querySelectorAll('.uis-seg')).reduce(function(a,n){ var st=getComputedStyle(n); if(st.gridTemplateColumns.split(' ').length===5) a.push(n); return a },[]); return {canvas: r?Math.round(r.width)+'x'+Math.round(r.height):null, fiveColSegs: s.length} })()`)
console.log('check', JSON.stringify(seg))
await ev("(function(){ document.querySelectorAll('div').forEach(function(d){ var st=getComputedStyle(d); if(st.position==='fixed' && Number(st.zIndex)>=10){ var r=d.getBoundingClientRect(); if(r.left>innerWidth-420 && r.top>innerHeight-420) d.style.display='none' } }); return 1 })()")
await sleep(300)
const shot = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(new URL('./shots/68-app-p28-ui-fix.png', import.meta.url), Buffer.from(shot.result.data, 'base64'))
console.log('errs', errs.length)
ws.close(); process.exit(0)
