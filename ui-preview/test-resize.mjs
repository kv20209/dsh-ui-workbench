// v1.2.2 验收：缩放手柄在元素框外也能拖（左右上下边都可以，不需要把鼠标放到框内）。
// 前置：node ui-preview/auth-probe.mjs；headless Edge 9422（node ui-preview/ensure-edge.mjs）。
// 用法：node ui-preview/test-resize.mjs
import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const DOC_KEY = 'dsh-ui-studio:doc:v1'

const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { try { await fetch('http://127.0.0.1:9422/json/close/' + t.id) } catch (e) {} }
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0
const pend = new Map()
const errs = []
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.method === 'Runtime.exceptionThrown') errs.push(((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text || '').slice(0, 200))
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) throw new Error('page: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300))
  return r.result && r.result.result ? r.result.result.value : null
}
const shot = async (name) => {
  const s = await send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(new URL('./shots/' + name, import.meta.url), Buffer.from(s.result.data, 'base64'))
  console.log('shot', name)
}
const mouse = async (type, x, y) => {
  await send('Input.dispatchMouseEvent', { type, x: Math.round(x), y: Math.round(y), button: 'left', clickCount: type === 'mousePressed' ? 1 : 0, buttons: type === 'mouseReleased' ? 0 : 1 })
}
const drag = async (x1, y1, x2, y2) => {
  await mouse('mouseMoved', x1, y1)
  await mouse('mousePressed', x1, y1)
  await sleep(60)
  for (let i = 1; i <= 6; i++) await mouse('mouseMoved', x1 + (x2 - x1) * i / 6, y1 + (y2 - y1) * i / 6)
  await sleep(60)
  await mouse('mouseReleased', x2, y2)
  await sleep(900)
}
const elInfo = () => ev("(function(){try{var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var els=d.els||[];var e=els[els.length-1];return e?{x:e.x,y:e.y,w:e.w,h:e.h,kind:e.kind}:null}catch(err){return 'ERR '+err.message}})()")
const selRect = () => ev("(function(){var s=document.querySelector('.uis-selbox');if(!s)return null;var r=s.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,right:r.right,bottom:r.bottom}})()")

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(3000)
// 清掉上一次测试中断留下的默认矩形（x580/y312/160x100、名字以「矩形」开头），避免污染用户文档
const removed = await ev("(function(){var raw=localStorage.getItem('" + DOC_KEY + "');if(!raw)return 0;var d=JSON.parse(raw);var before=(d.els||[]).length;var keep=(d.els||[]).filter(function(e){return !(e.kind==='rect'&&e.x===580&&e.y===312&&e.w===160&&e.h===100&&String(e.name||'').indexOf('矩形')===0)});if(keep.length!==before){d.els=keep;localStorage.setItem('" + DOC_KEY + "',JSON.stringify(d))}return before-keep.length})()")
console.log('strayRemoved', removed)
if (removed > 0) { await send('Page.reload', {}); await sleep(3000) }
const savedDoc = await ev("localStorage.getItem('" + DOC_KEY + "')")
await ev("(function(){var n=Array.from(document.querySelectorAll('button')).filter(function(b){return b.textContent.trim()==='UI 工作台'})[0];if(n)n.click();return !!n})()")
await sleep(1200)
await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='组件'})[0];if(t)t.click();return !!t})()")
await sleep(600)
await ev("(function(){var n=document.querySelector('[data-add=\"rect\"]');if(n)n.click();return !!n})()")
await sleep(900)
const r0 = await selRect()
const before = await elInfo()
console.log('before', JSON.stringify(before), 'selbox', JSON.stringify(r0))

// 1) 右边框：在框外 5px、纵向 35% 处按下 → 往右拖 40px
await drag(r0.right + 5, r0.y + r0.h * 0.35, r0.right + 45, r0.y + r0.h * 0.35)
const afterRight = await elInfo()
console.log('afterRightOutsideDrag', JSON.stringify(afterRight))

// 2) 左边框：在框外 5px、纵向 65% 处按下 → 往左拖 30px
const r1 = await selRect()
await drag(r1.x - 5, r1.y + r1.h * 0.65, r1.x - 35, r1.y + r1.h * 0.65)
const afterLeft = await elInfo()
console.log('afterLeftOutsideDrag', JSON.stringify(afterLeft))

// 3) 上边框：在框外 5px、横向 40% 处按下 → 往上拖 20px
const r2 = await selRect()
await drag(r2.x + r2.w * 0.4, r2.y - 5, r2.x + r2.w * 0.4, r2.y - 25)
const afterTop = await elInfo()
console.log('afterTopOutsideDrag', JSON.stringify(afterTop))

// 4) 下边框：在框外 5px、横向 60% 处按下 → 往下拖 18px
const r3 = await selRect()
await drag(r3.x + r3.w * 0.6, r3.bottom + 5, r3.x + r3.w * 0.6, r3.bottom + 23)
const afterBottom = await elInfo()
console.log('afterBottomOutsideDrag', JSON.stringify(afterBottom))
await shot('86-app-resize-outside.png')

if (savedDoc == null) await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
else await ev("localStorage.setItem('" + DOC_KEY + "'," + JSON.stringify(savedDoc) + "); 1")
console.log('errs', JSON.stringify(errs))
ws.close(); process.exit(0)
