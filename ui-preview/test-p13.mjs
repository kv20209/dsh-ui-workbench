// P13 验收：CR-10 搜索栏/菜单按钮预设 + 点击展开面板（编辑器/预览/导出）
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
  if (msg.method === 'Page.javascriptDialogOpening') { dialogs.push(msg.params.message); cdp.send('Page.handleJavaScriptDialog', { accept: true, promptText: '面板标题' }).catch(() => {}) }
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

// 1. 左栏两张预设卡
R.palette = await evaluate(`(() => { const adds = Array.from(document.querySelectorAll('[data-add]')).map((n)=>n.getAttribute('data-add')); return { presets: adds.filter((a)=>a.indexOf('preset:')===0), hasImage: adds.indexOf('image')>=0, hasSlot: adds.indexOf('slot')>=0 } })()`)

// 2. 加搜索栏 → 应是一个整体（group，4 个 kid）
R.search = { add: await clickBy('.uis-comp', '搜索栏') }
await sleep(700)
R.search.dom = await evaluate(`(() => { const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e)=>e.getAttribute('data-kind')==='group'); if(!el) return 'no-group'; return { kids: el.querySelectorAll('.uis-el').length, w: Math.round(el.getBoundingClientRect().width), texts: (el.innerText||'').replace(/\\s+/g,' ').trim() } })()`)

// 3. 加菜单按钮 → 右栏应出现「点击展开」
R.menu = { add: await clickBy('.uis-comp', '菜单按钮') }
await sleep(700)
R.menu.panel = await evaluate(`(() => { const h4 = Array.from(document.querySelectorAll('.uis-right h4')).map((n)=>(n.innerText||'').trim()); return h4 })()`)

// 4. 新建展开面板
R.menu.newPanel = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-right .uis-btn')).find((x)=>(x.innerText||'').indexOf('新建展开面板')>=0); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(900)
R.menu.afterNew = await evaluate(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); const g = (d.els||[]).find((e)=>e.expand); return { pages: (d.pages||[]).length, expand: g?g.expand:null, panel: (d.pages||[]).map((p)=>({name:p.name,w:p.w,h:p.h,els:(p.els||[]).length})) } })()`)

// 5. 进入面板页放一个文字，然后回第一页
R.menu.edit = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-right .uis-btn')).find((x)=>(x.innerText||'').indexOf('编辑展开内容')>=0); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(900)
R.menu.inPanel = await evaluate(`(() => ({ page: (document.querySelector('.uis-pagetab.on')||{}).innerText, w: (document.querySelector('.uis-status')||{}).innerText }))()`)
await clickBy('.uis-comp', '文字')
await sleep(600)
R.menu.panelEls = await count()
R.menu.back = await evaluate(`(() => { const t = Array.from(document.querySelectorAll('.uis-pagetab')).find((x)=>((x.innerText||'').indexOf('插件版')>=0)); if(!t) return 'missing'; t.click(); return 'ok' })()`)
await sleep(900)

// 6. 预览里点菜单按钮 → 浮层出现
R.pv = { enter: await clickBy('.uis-top .uis-btn', '预览') }
await sleep(900)
R.pv.clickMenu = await evaluate(`(() => { const el = document.querySelector('.uis-canvas > .uis-el[data-expand]'); if(!el) return 'no-menu'; const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+8,clientY:r.y+8})); return 'ok' })()`)
await sleep(900)
R.pv.pop = await evaluate(`(() => { const p = document.querySelector('.uis-pop'); if(!p) return { open:false }; const r = p.getBoundingClientRect(); return { open:true, w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), top: Math.round(r.top), els: p.querySelectorAll('.uis-popin .uis-el').length, back: !!document.querySelector('.uis-popback') } })()`)
await shot('46-app-p13-expand-preview.png')

// Esc 应只关浮层，不退出预览
await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`)
await sleep(600)
R.pv.afterEsc = await evaluate(`(() => ({ pop: !!document.querySelector('.uis-pop'), isPv: !!document.querySelector('.uis.is-pv') }))()`)
// 再点一次开，然后点遮罩关
await evaluate(`(() => { const el = document.querySelector('.uis-canvas > .uis-el[data-expand]'); const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+8,clientY:r.y+8})); return 'ok' })()`)
await sleep(800)
R.pv.reopen = await evaluate(`!!document.querySelector('.uis-pop')`)
R.pv.backdrop = await evaluate(`(() => { const b = document.querySelector('.uis-popback'); if(!b) return 'no-back'; b.click(); return 'ok' })()`)
await sleep(900)
R.pv.afterBack = await evaluate(`!!document.querySelector('.uis-pop')`)
await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`)
await sleep(700)

// 7. 导出并检查 index.html 里带展开逻辑
R.export = {}
R.export.open = await clickBy('.uis-top .uis-btn', '导出包')
await sleep(900)
R.export.run = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-mcard .uis-btn')).find((x)=>(x.innerText||'').indexOf('开始导出')>=0); if(!b) return 'missing'; b.click(); return 'ok' })()`)
await sleep(3500)
R.export.msg = await evaluate(`(() => (document.querySelector('.uis-mcard .msg')||{}).innerText || '')()`)

console.log('RESULT', JSON.stringify(R, null, 1))
console.log('DIALOGS', JSON.stringify(dialogs))
console.log('ERRORS', JSON.stringify(pageErrors.slice(0, 6)))

cdp.close()
await new Promise((r) => setTimeout(r, 200))
process.exit(0)