// 只测预览模式与撤销/重做，输出一行紧凑 JSON。
import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
async function newTarget() { for (const m of ['PUT', 'GET']) { const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: m }); if (r.ok) return r.json() } }
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl); let id = 0; const pending = new Map(); const handlers = []
    ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); return } handlers.forEach((h) => h(m)) })
    ws.addEventListener('error', (e) => reject(new Error('ws ' + e.message)))
    ws.addEventListener('open', () => resolve({ on(fn) { handlers.push(fn) }, send(method, params = {}) { return new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) }) }, close() { ws.close() } }))
  })
}
const t = await newTarget()
const cdp = await connect(t.webSocketDebuggerUrl)
await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
const errs = []
cdp.on((m) => { if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text) })
const ev = async (expression) => { const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: JSON.stringify(r.exceptionDetails).slice(0, 200) }; return r.result.value }
await cdp.send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true })()`)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true })()`)
await sleep(2200)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await cdp.send('Page.reload'); await sleep(9000)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true })()`)
await sleep(2200)

const R = {}
R.n = await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`)
R.clickPv = await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>(x.innerText||'').trim()==='预览'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(900)
R.pv = await ev(`(() => ({ on: !!document.querySelector('.uis.is-pv'), left: (function(){var e=document.querySelector('.uis-left');return e?getComputedStyle(e).display:'none'})(), right: (function(){var e=document.querySelector('.uis-right');return e?getComputedStyle(e).display:'none'})(), selbox: !!document.querySelector('.uis-selbox'), btns: Array.from(document.querySelectorAll('.uis-top .uis-btn')).map(function(b){return (b.innerText||'').trim()}).filter(function(s){return s.length<8}) }))()`)
R.pvToast = await ev(`(document.querySelector('.uis-toast')||{}).textContent`)
const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(path.join(HERE, 'shots', '45-app-p12-preview.png'), Buffer.from(s.data, 'base64'))
await ev(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`)
await sleep(800)
R.afterEsc = await ev(`(() => ({ on: !!document.querySelector('.uis.is-pv'), left: getComputedStyle(document.querySelector('.uis-left')).display }))()`)

R.undo = {}
R.undo.addClick = await ev(`(() => { const c = Array.from(document.querySelectorAll('.uis-comp')).find((n)=>(n.innerText||'').indexOf('圆形')>=0); if(!c) return 'missing'; c.click(); return 'ok' })()`)
await sleep(600)
R.undo.afterAdd = await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`)
R.undo.undoClick = await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>(x.innerText||'').trim()==='↶'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(600)
R.undo.afterUndo = await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`)
R.undo.redoClick = await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>(x.innerText||'').trim()==='↷'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(600)
R.undo.afterRedo = await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`)
console.log('R=' + JSON.stringify(R))
console.log('ERR=' + JSON.stringify(errs.slice(0, 3)))
cdp.close()
