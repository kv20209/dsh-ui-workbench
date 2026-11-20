import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { try { await fetch('http://127.0.0.1:9422/json/close/' + t.id) } catch (e) {} }
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0; const pend = new Map(); const errs = []
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.method === 'Runtime.exceptionThrown') errs.push(((m.params.exceptionDetails.exception || {}).description || '').slice(0, 200))
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : null }
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(2500)
await ev("localStorage.removeItem('dsh-ui-studio:doc:v1'); 1")
await send('Page.reload'); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(900)
// 先加一个容器，再记位置
await ev("(function(){var n=document.querySelector('[data-add=\"container\"]'); if(n) n.click(); return !!n})()")
await sleep(600)
const host = await ev("(function(){var els=Array.from(document.querySelectorAll('.uis-canvas > .uis-el')); var c=els.filter(function(e){return e.getAttribute('data-kind')==='container'}).pop(); if(!c) return null; var r=c.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})()")
// 加一个圆形
await ev("(function(){var n=document.querySelector('[data-add=\"shape:round\"]'); if(n) n.click(); return !!n})()")
await sleep(600)
const s0 = await ev("(function(){var els=Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).filter(function(e){return e.getAttribute('data-kind')==='shape'}); if(!els.length) return null; var e=els[els.length-1]; var r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})()")
console.log('host', JSON.stringify(host))
console.log('shape0', JSON.stringify(s0))
if (host && s0) {
  const sx = Math.round(s0.x + s0.w / 2), sy = Math.round(s0.y + s0.h / 2)
  const tx = Math.round(host.x + host.w / 2), ty = Math.round(host.y + host.h / 2)
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: sx, y: sy, button: 'left', buttons: 1, clickCount: 1 })
  await sleep(120)
  console.log('afterPress', JSON.stringify(await ev("(function(){return {sel:!!document.querySelector('.uis-canvas .uis-el.is-sel'), box:!!document.querySelector('.uis-selbox'), at:(function(){var n=document.elementFromPoint("+sx+","+sy+");if(!n)return 'none';return n.className+'/'+n.tagName})()}})()")))
  for (let i = 1; i <= 6; i++) {
    const px = Math.round(sx + (tx - sx) * i / 6), py = Math.round(sy + (ty - sy) * i / 6)
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 1 })
    await sleep(40)
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: tx, y: ty, button: 'left', buttons: 0, clickCount: 1 })
  await sleep(500)
  const s1 = await ev("(function(){var els=Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).filter(function(e){return e.getAttribute('data-kind')==='shape'}); var e=els[els.length-1]; var r=e.getBoundingClientRect(); return {x:r.x,y:r.y,left:e.style.left,top:e.style.top}})()")
  const parent = await ev("(function(){try{var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1'));if(!d)return 'nodoc';var shapes=d.els.filter(function(e){return e.kind==='shape'});var s=shapes[shapes.length-1];return s?('parent='+s.parent):'none'}catch(e){return 'err'}})()")
  console.log('shape1', JSON.stringify(s1))
  console.log('stored', parent)
  console.log('expectDelta', tx - sx, ty - sy)
}
console.log('errs', JSON.stringify(errs))
ws.close(); process.exit(0)
