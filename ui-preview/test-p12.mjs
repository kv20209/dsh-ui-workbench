// P12 验收：预览模式（真功能）+ 撤销/重做按钮 + 页签关闭 + 图层眼睛 + 删除元素。
import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const OUT = path.join(HERE, 'shots')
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

const pageErrors = []
const dialogs = []
cdp.on((msg) => {
  if (msg.method === 'Runtime.exceptionThrown') pageErrors.push((msg.params.exceptionDetails.exception || {}).description || msg.params.exceptionDetails.text)
  if (msg.method === 'Page.javascriptDialogOpening') { dialogs.push(msg.params.message); cdp.send('Page.handleJavaScriptDialog', { accept: true, promptText: '800' }).catch(() => {}) }
})

const evaluate = async (expression) => {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) return { __err: JSON.stringify(r.exceptionDetails).slice(0, 300) }
  return r.result.value
}
const shot = async (name) => {
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64'))
  console.log('saved', name)
}

await cdp.send('Page.navigate', { url: BASE }); await sleep(9000)
await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true; })()`)
await sleep(700)
await evaluate(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
await sleep(2200)
await evaluate(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1'); } catch (e) {} return true; })()`)
await cdp.send('Page.reload'); await sleep(9000)
await evaluate(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
await sleep(2200)

const R = {}
const clickBy = (sel, text) => evaluate(`(() => {
  const el = Array.from(document.querySelectorAll('${sel}')).find((n) => ((n.innerText||'').replace(/\\s+/g,'').indexOf('${text}') >= 0));
  if (!el) return 'missing';
  el.click(); return 'ok';
})()`)
const count = () => evaluate(`document.querySelectorAll('.uis-canvas > .uis-el').length`)

R.start = await count()

// 1. 预览
R.pv = { click: await clickBy('.uis-top .uis-btn', '预览') }
await sleep(800)
R.pv.state = await evaluate(`(() => ({
  isPv: !!document.querySelector('.uis.is-pv'),
  leftHidden: !document.querySelector('.uis-left') || getComputedStyle(document.querySelector('.uis-left')).display === 'none',
  rightHidden: !document.querySelector('.uis-right') || getComputedStyle(document.querySelector('.uis-right')).display === 'none',
  btn: (Array.from(document.querySelectorAll('.uis-top .uis-btn')).map((b)=>(b.innerText||'').trim()).filter((t)=>t.indexOf('预览')>=0)),
  selbox: !!document.querySelector('.uis-selbox'),
  canvasW: Math.round((document.querySelector('.uis-canvas')||{getBoundingClientRect:()=>({width:0})}).getBoundingClientRect().width)
}))()`)
await shot('45-app-p12-preview.png')

// 预览里点元素：应只提示、不选中
R.pv.clickEl = await evaluate(`(() => {
  const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e)=>e.querySelector('.e-btn'));
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+10,clientY:r.y+10}));
  window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));
  return true;
})()`)
await sleep(500)
R.pv.afterClick = await evaluate(`(() => ({ tip: (document.querySelector('.uis-toast')||{}).textContent, selbox: !!document.querySelector('.uis-selbox'), count: document.querySelectorAll('.uis-canvas > .uis-el').length }))()`)

// Esc 退出预览
await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`)
await sleep(700)
R.pv.exit = await evaluate(`(() => ({ isPv: !!document.querySelector('.uis.is-pv'), leftHidden: getComputedStyle(document.querySelector('.uis-left')).display === 'none' }))()`)

// 2. 撤销 / 重做按钮
await clickBy('.uis-comp', '圆形')
await sleep(500)
R.undo = { afterAdd: await count() }
R.undo.undoClick = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>(x.innerText||'').trim()==='↶'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(500)
R.undo.afterUndo = await count()
R.undo.redoClick = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>(x.innerText||'').trim()==='↷'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(500)
R.undo.afterRedo = await count()

// 3. 图层：眼睛（隐藏 / 显示）
await clickBy('.uis-tab', '图层')
await sleep(500)
R.eye = { before: await evaluate(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); return (d.els||[]).filter((e)=>e.style&&e.style.hidden).length })()`) }
R.eye.click = await evaluate(`(() => { const b = document.querySelector('[data-lay-act="eye"]'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(600)
R.eye.after = await evaluate(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); return { hidden: (d.els||[]).filter((e)=>e.style&&e.style.hidden).length, hiddenDom: document.querySelectorAll('.uis-canvas > .uis-el.is-hidden').length } })()`)
R.eye.back = await evaluate(`(() => { const b = document.querySelector('[data-lay-act="eye"]'); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(500)
R.eye.restored = await evaluate(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); return (d.els||[]).filter((e)=>e.style&&e.style.hidden).length })()`)

// 4. 页签关闭：新建一个再关掉
R.pages = {}
R.pages.add = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-pagetab')).find((x)=>(x.innerText||'').indexOf('新建')>=0); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(700)
R.pages.tabsAfterAdd = await evaluate(`Array.from(document.querySelectorAll('.uis-pagetab')).map((b)=>(b.innerText||'').replace(/\\s+/g,' ').trim())`)
R.pages.close = await evaluate(`(() => {
  const tabs = Array.from(document.querySelectorAll('.uis-pagetab')).filter((b)=>b.className.indexOf('add') < 0);
  const last = tabs[tabs.length - 1];
  const x = last ? last.querySelector('.x, [data-lay-act], span') : null;
  last.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 100, clientY: 100 }));
  return 'ctx';
})()`)
await sleep(500)
R.pages.menu = await evaluate(`(() => { const m = document.querySelector('.uis-menu'); return { open: !!m, text: m ? (m.innerText||'').slice(0,40) : null } })()`)
await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`)
await sleep(300)

// 5. 删除元素
await clickBy('.uis-tab', '组件')
await sleep(300)
await evaluate(`(() => { const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e)=>e.querySelector('.e-btn')); const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+10,clientY:r.y+10})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return true })()`)
await sleep(500)
R.del = { before: await count() }
R.del.click = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-right .uis-btn')).find((x)=>(x.innerText||'').indexOf('删除元素')>=0); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(600)
R.del.after = await count()

console.log('RESULT', JSON.stringify(R, null, 1))
console.log('DIALOGS', JSON.stringify(dialogs))
console.log('ERRORS', JSON.stringify(pageErrors.slice(0, 5)))
cdp.close()
