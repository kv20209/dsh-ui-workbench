// v1.2.0 验收：新形状 / 动效库数量 / 新背景特效 / 生成结果带形状+动效+特效。
// 前置：node ui-preview/auth-probe.mjs；headless Edge 9422（node ui-preview/ensure-edge.mjs）。
// 用法：node ui-preview/test-v120.mjs
import fs from 'node:fs'
const HERE = import.meta.dirname
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const DOC_KEY = 'dsh-ui-studio:doc:v1'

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
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text || '').slice(0, 200))
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) throw new Error('page: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300))
  return r.result && r.result.result ? r.result.result.value : null
}
const poll = async (expr, want, ms = 30000) => {
  const t0 = Date.now(); let v = null
  while (Date.now() - t0 < ms) { v = await ev(expr); if (want(v)) return v; await sleep(300) }
  return v
}
const shot = async (name) => {
  const s = await send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(new URL('./shots/' + name, import.meta.url), Buffer.from(s.result.data, 'base64'))
  console.log('shot', name)
}

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(3000)
const savedDoc = await ev("localStorage.getItem('" + DOC_KEY + "')")
await ev("(function(){var n=Array.from(document.querySelectorAll('button')).filter(function(b){return b.textContent.trim()==='UI 工作台'})[0];if(n)n.click();return !!n})()")
await sleep(1200)
const tab = async (name) => {
  await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()===" + JSON.stringify(name) + "})[0];if(t)t.click();return !!t})()")
  await sleep(600)
}

// 1) 组件页：形状卡
await tab('组件')
const shapes = await ev("Array.from(document.querySelectorAll('[data-add^=\"shape:\"]')).map(function(n){return n.textContent.trim()})")
console.log('shapeCards', shapes.length, JSON.stringify(shapes))
await shot('80-app-shapes.png')

// 2) 点六角星 + 圆环
const before = await ev("document.querySelectorAll('.uis-canvas [data-el]').length")
await ev("(function(){var a=document.querySelector('[data-add=\"shape:star6\"]');if(a)a.click();return !!a})()")
await sleep(400)
await ev("(function(){var b=document.querySelector('[data-add=\"shape:ring\"]');if(b)b.click();return !!b})()")
await sleep(500)
const after = await ev("document.querySelectorAll('.uis-canvas [data-el]').length")
const newShapes = await ev("(function(){var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));return (d.els||[]).slice(-2).map(function(e){return {k:e.kind,shape:e.props&&e.props.shape,name:e.name}})})()")
console.log('canvasEls', before, '->', after, JSON.stringify(newShapes))
await shot('81-app-newshapes.png')

// 3) 动效库数量
await tab('动效库')
const animCount = await ev("document.querySelectorAll('.uis-anim').length")
console.log('animCards', animCount)

// 4) 背景特效：刷新回到无选中状态，再看右栏特效区
await send('Page.reload')
await sleep(3000)
await ev("(function(){var n=Array.from(document.querySelectorAll('button')).filter(function(b){return b.textContent.trim()==='UI 工作台'})[0];if(n)n.click();return !!n})()")
await sleep(1200)
await tab('组件')
await sleep(400)
const fxNames = await ev("Array.from(document.querySelectorAll('.uis-fxg > div')).map(function(n){return n.textContent.trim()})")
console.log('fxChips', fxNames.length)
await ev("(function(){var n=Array.from(document.querySelectorAll('.uis-fxg > div')).filter(function(x){return x.textContent.trim()==='樱花飘落'})[0];if(n)n.click();return !!n})()")
await sleep(600)
const fxNow = await ev("(function(){var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));return d.fx&&d.fx.name})()")
console.log('fxNow', fxNow)
await shot('82-app-newfx.png')

// 5) 生成
await tab('生成')
const tabsBefore = await ev("document.querySelectorAll('.uis-pagetab').length")
await ev("(function(){var t=document.querySelector('[data-gen-prompt]');if(t){t.value='一个带渐变按钮、图标和卡片的登录页，要有点氛围感'}var b=document.querySelector('[data-gen=\"go\"]');if(b)b.click();return !!b})()")
const tabsAfter = await poll("document.querySelectorAll('.uis-pagetab').length", (v) => v > tabsBefore, 180000)
console.log('tabs', tabsBefore, '->', tabsAfter)
await sleep(1200)
const gen = await ev("(function(){try{var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var pages=(d.pages||[]);var p=pages.filter(function(x){return String(x.name||'').indexOf('生成')===0}).slice(-1)[0];if(!p)return null;var els=p.els||[];return {name:p.name,fx:p.fx&&p.fx.name,bg:p.bg,els:els.length,anims:els.filter(function(e){return e.style&&e.style.anim}).map(function(e){return e.style.anim}).slice(0,8),shapes:els.filter(function(e){return e.kind==='shape'}).map(function(e){return e.props&&e.props.shape}).slice(0,8)}}catch(err){return 'ERR '+err.message}})()")
console.log('generated', JSON.stringify(gen))
await shot('83-app-gen-rich.png')

// 恢复原文档
if (savedDoc == null) await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
else await ev("localStorage.setItem('" + DOC_KEY + "'," + JSON.stringify(savedDoc) + "); 1")
console.log('errs', JSON.stringify(errs))
ws.close(); process.exit(0)
