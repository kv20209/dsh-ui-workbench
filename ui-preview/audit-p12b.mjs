// P12 动态体检 v2：用真实类名逐个点，记录“有没有反应”和页面异常。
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

const pageErrors = []
cdp.on((msg) => {
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails
    pageErrors.push((d.exception && (d.exception.description || d.exception.value)) || d.text)
  }
})

const evaluate = async (expression) => {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) return { __err: JSON.stringify(r.exceptionDetails).slice(0, 300) }
  return r.result.value
}

await cdp.send('Page.navigate', { url: BASE }); await sleep(9000)
await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true; })()`)
await sleep(800)
await evaluate(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
await sleep(2500)
await evaluate(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1'); } catch (e) {} return true; })()`)
await cdp.send('Page.reload'); await sleep(9000)
await evaluate(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
await sleep(2200)

const R = {}
const clickBy = (sel, text) => evaluate(`(() => {
  const el = Array.from(document.querySelectorAll('${sel}')).find((n) => ((n.innerText||'').replace(/\\s+/g,'').indexOf('${text}') >= 0));
  if (!el) return 'missing';
  el.click();
  return 'ok';
})()`)
const state = (expr) => evaluate(expr)

// 顶栏按钮清单
R.topButtons = await state(`(() => Array.from(document.querySelectorAll('.uis-top .uis-btn, .uis-top .uis-pill, .uis-top .uis-pagetab')).map((b) => ({ t: (b.innerText||'').replace(/\\s+/g,' ').trim().slice(0,14), c: b.className })))()`)

// 1. 预览
R.preview = { click: await clickBy('.uis-top .uis-btn', '预览') }
await sleep(600)
R.preview.after = await state(`(() => ({ previewClass: !!document.querySelector('.uis-canvas.is-preview, .uis.is-preview'), tip: (document.querySelector('.uis-toast')||{}).textContent, status: (document.querySelector('.uis-status')||{}).innerText }))()`)

// 2. 动效播放开关
R.playing = { click: await clickBy('.uis-top .uis-btn', '动效播放') }
await sleep(400)
R.playing.after = await state(`(() => ({ nomotion: !!document.querySelector('.uis-canvas.nomotion') }))()`)

// 3. 撤销 / 重做（先加一个元素，再撤销）
R.undo = {}
R.undo.add = await clickBy('.uis-comp', '圆形')
await sleep(400)
R.undo.countAfterAdd = await state(`document.querySelectorAll('.uis-canvas > .uis-el').length`)
R.undo.clickUndo = await state(`(() => { const b = document.querySelector('.uis-top .uis-btn.undo, .uis-top .uis-btn'); return 'skip' })()`)
R.undo.byKey = await evaluate(`(() => { window.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true})); return true })()`)
await sleep(400)
R.undo.countAfterUndo = await state(`document.querySelectorAll('.uis-canvas > .uis-el').length`)

// 4. 四个左栏页签
R.tabs = {}
for (const t of ['组件', '动效库', '我的', '图层']) {
  R.tabs[t] = {}
  R.tabs[t].click = await clickBy('.uis-tab', t)
  await sleep(400)
  R.tabs[t].len = await state(`(() => ((document.querySelector('.uis-lscroll')||{}).innerText || '').length)()`)
  R.tabs[t].laybar = await state(`document.querySelectorAll('.uis-laybar button, .uis-laybar .uis-btn').length`)
}

// 5. 图层：眼睛开关
R.layerEye = {}
R.layerEye.before = await state(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); return (d.els||[]).filter((e)=>e.style&&e.style.hidden).length })()`)
R.eyes = await state(`document.querySelectorAll('[data-lay-act="eye"]').length`)

// 6. 动效库：选中一个元素后应用动效
await clickBy('.uis-tab', '组件')
await sleep(300)
await state(`(() => { const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e)=>e.querySelector('.e-btn')); const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.x+10,clientY:r.y+10})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return true })()`)
await sleep(400)
R.anim = {}
R.anim.tab = await clickBy('.uis-tab', '动效库')
await sleep(400)
R.anim.cards = await state(`document.querySelectorAll('[data-anim]').length`)
R.anim.clickCard = await state(`(() => { const c = document.querySelector('[data-anim]'); if(!c) return 'missing'; c.click(); return c.getAttribute('data-anim') })()`)
await sleep(700)
R.anim.after = await state(`(() => { const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e)=>e.querySelector('.e-btn')); return { anim: el ? getComputedStyle(el).animationName : null, dur: el ? getComputedStyle(el).animationDuration : null } })()`)

// 7. 我的：新建 / 导入 / 导出 按钮存在性
await clickBy('.uis-tab', '我的')
await sleep(400)
R.mine = await state(`(() => ({
  newBtn: !!document.querySelector('[data-newanim]'),
  imp: !!document.querySelector('[data-impanim]'),
  exp: !!document.querySelector('[data-expanim]'),
  text: ((document.querySelector('.uis-lscroll')||{}).innerText||'').slice(0,120)
}))()`)

// 8. 导出包弹窗
await clickBy('.uis-tab', '组件')
R.export = { click: await clickBy('.uis-top .uis-btn', '导出包') }
await sleep(1200)
R.export.after = await state(`(() => { const m = document.querySelector('.uis-modal'); return { open: !!m, title: m ? (m.querySelector('h3, .uis-mcard h3')||{}).innerText : null, rows: m ? Array.from(m.querySelectorAll('div')).filter((d)=>/index\\.html|assets|preview|规范|说明/.test(d.innerText||'')).length : 0 } })()`)
R.export.close = await clickBy('.uis-modal .uis-btn', '关闭')
await sleep(300)

// 9. 页签：× 关闭 / 新建
R.pages = {}
R.pages.newBtn = await state(`(() => { const b = Array.from(document.querySelectorAll('.uis-pagetab')).find((x)=>/(新建|\\+)/.test(x.innerText||'')); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(600)
R.pages.tabs = await state(`Array.from(document.querySelectorAll('.uis-pagetab')).map((b)=>(b.innerText||'').replace(/\\s+/g,' ').trim())`)

// 10. 右栏：删除元素
R.del = {}
R.del.btn = await state(`(() => { const b = Array.from(document.querySelectorAll('.uis-right .uis-btn, .uis-rhead .uis-btn')).find((x)=>/删除元素/.test(x.innerText||'')); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(400)
R.del.count = await state(`document.querySelectorAll('.uis-canvas > .uis-el').length`)

console.log('RESULT', JSON.stringify(R, null, 1))
console.log('PAGE ERRORS', JSON.stringify(pageErrors.slice(0, 6), null, 1))
cdp.close()
