// 定点探针：图层眼睛两次点击的实际对象、页签右键删除后的页数、预览与撤销按钮状态。
import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

async function newTarget() {
  for (const method of ['PUT', 'GET']) {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method })
    if (r.ok) return r.json()
  }
}
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl)
    let id = 0; const pending = new Map(); const handlers = []
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result); return }
      handlers.forEach((h) => h(msg))
    })
    ws.addEventListener('error', (e) => reject(new Error('ws ' + e.message)))
    ws.addEventListener('open', () => resolve({
      on(fn) { handlers.push(fn) },
      send(method, params = {}) { return new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) }) },
      close() { ws.close() },
    }))
  })
}

const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
const errs = []
cdp.on((m) => { if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text) })
const ev = async (expression) => {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) return { __err: JSON.stringify(r.exceptionDetails).slice(0, 240) }
  return r.result.value
}
await cdp.send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true })()`)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true })()`)
await sleep(2200)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await cdp.send('Page.reload'); await sleep(9000)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true })()`)
await sleep(2200)

const R = {}

// 预览与撤销（前次跑被截断，这里补测）
R.pvBtn = await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>(x.innerText||'').trim()==='预览'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(800)
R.pv = await ev(`(() => ({
  isPv: !!document.querySelector('.uis.is-pv'),
  left: document.querySelector('.uis-left') ? getComputedStyle(document.querySelector('.uis-left')).display : 'none',
  right: document.querySelector('.uis-right') ? getComputedStyle(document.querySelector('.uis-right')).display : 'none',
  btns: Array.from(document.querySelectorAll('.uis-top .uis-btn')).map((b)=>(b.innerText||'').trim()),
  selbox: !!document.querySelector('.uis-selbox')
}))()`)
await ev(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`)
await sleep(700)
R.pvExit = await ev(`(() => ({ isPv: !!document.querySelector('.uis.is-pv'), left: getComputedStyle(document.querySelector('.uis-left')).display }))()`)

R.undo = {}
R.undo.add = await ev(`(() => { const c = Array.from(document.querySelectorAll('.uis-comp')).find((n)=>(n.innerText||'').indexOf('圆形')>=0); if(!c) return 'missing'; c.click(); return 'ok' })()`)
await sleep(600)
R.undo.afterAdd = await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`)
R.undo.undo = await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>(x.innerText||'').trim()==='↶'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(600)
R.undo.afterUndo = await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`)
R.undo.redo = await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>(x.innerText||'').trim()==='↷'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(600)
R.undo.afterRedo = await ev(`document.querySelectorAll('.uis-canvas > .uis-el').length`)

// 图层眼睛：记录每次点到的 data-lay-id
await ev(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab')).find((b)=>(b.innerText||'').indexOf('图层')>=0); t && t.click(); return true })()`)
await sleep(600)
R.eye = {}
R.eye.rows = await ev(`(() => Array.from(document.querySelectorAll('[data-lay-el]')).slice(0,4).map((r)=>({ id: r.getAttribute('data-lay-el'), eyeId: (r.querySelector('[data-lay-act="eye"]')||{getAttribute:()=>null}).getAttribute('data-lay-id') })))()`)
R.eye.click1 = await ev(`(() => { const e = document.querySelector('[data-lay-act="eye"]'); if(!e) return 'missing'; const info = { id: e.getAttribute('data-lay-id'), cls: e.className }; e.click(); return info })()`)
await sleep(700)
R.eye.store1 = await ev(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); return (d.els||[]).filter((x)=>x.style&&x.style.hidden).map((x)=>x.id) })()`)
R.eye.click2 = await ev(`(() => { const e = document.querySelector('[data-lay-act="eye"]'); if(!e) return 'missing'; const info = { id: e.getAttribute('data-lay-id') }; e.click(); return info })()`)
await sleep(700)
R.eye.store2 = await ev(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); return (d.els||[]).filter((x)=>x.style&&x.style.hidden).map((x)=>x.id) })()`)

// 页签右键删除
R.pages = {}
R.pages.before = await ev(`Array.from(document.querySelectorAll('.uis-pagetab')).map((b)=>(b.innerText||'').replace(/\\s+/g,' ').trim())`)
R.pages.add = await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-pagetab')).find((x)=>(x.innerText||'').indexOf('新建')>=0); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(800)
R.pages.added = await ev(`Array.from(document.querySelectorAll('.uis-pagetab')).map((b)=>(b.innerText||'').replace(/\\s+/g,' ').trim())`)
R.pages.ctx = await ev(`(() => {
  const tabs = Array.from(document.querySelectorAll('.uis-pagetab')).filter((b)=>b.className.indexOf('add') < 0);
  const last = tabs[tabs.length - 1]; if(!last) return 'no-tab';
  last.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 120 }));
  return (last.innerText||'').trim();
})()`)
await sleep(900)
R.pages.after = await ev(`Array.from(document.querySelectorAll('.uis-pagetab')).map((b)=>(b.innerText||'').replace(/\\s+/g,' ').trim())`)

console.log('RESULT', JSON.stringify(R, null, 1))
console.log('ERRORS', JSON.stringify(errs.slice(0, 5)))
cdp.close()
