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
const errs = []
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text)
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  return r.result && r.result.result ? r.result.result.value : null
}
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(2600)
await ev(`(() => { Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); return 1 })()`)
await sleep(900)
// 加一个容器
await ev(`(() => { const n=document.querySelector('[data-add="container"]'); if(n) n.click(); return !!n })()`)
await sleep(800)
// 选「文字」
console.log('seg', await ev(`(() => { const s=Array.from(document.querySelectorAll('.uis-sect')).find(function(x){ return ((x.querySelector('h4')||{}).textContent||'').indexOf('容器填充')===0 }); if(!s) return 'no-sect'; const b=Array.from(s.querySelectorAll('button,div')).find(function(n){ return n.textContent.trim()==='文字' }); if(!b) return 'no-btn'; b.click(); return 'ok' })()`))
await sleep(700)
// 双击容器进就地编辑
console.log('dbl', await ev(`(() => { const els=Array.from(document.querySelectorAll('.uis-canvas > .uis-el')); const c=els.filter(function(n){ return (n.getAttribute('data-kind')||'')==='container' })[0]; if(!c) return 'no-container'; c.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})); return 'ok' })()`))
await sleep(500)
console.log('editor', await ev(`(() => { const i=document.querySelector('.uis-edit'); return i ? 'input' : 'none' })()`))
console.log('type', await ev(`(() => { const i=document.querySelector('.uis-edit'); if(!i) return 'no'; i.value='测试文字'; i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); i.blur(); return 'ok' })()`))
await sleep(800)
console.log('text', await ev(`(() => { const c=Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).filter(function(n){ return (n.getAttribute('data-kind')||'')==='container' })[0]; return c ? (c.textContent||'').trim().slice(0,20) : 'no' })()`))
console.log('errs', JSON.stringify(errs.slice(0, 3)))
ws.close(); process.exit(0)
