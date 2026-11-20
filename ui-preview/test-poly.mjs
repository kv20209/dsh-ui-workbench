// v1.2.1 验收：折线多边形 —— 选中出顶点、拖顶点改形、边上小圆点加点、右键删点、变回规则多边形。
// 前置：node ui-preview/auth-probe.mjs；headless Edge 9422（node ui-preview/ensure-edge.mjs）。
// 用法：node ui-preview/test-poly.mjs
import fs from 'node:fs'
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
const mouse = async (type, x, y, button = 'left') => {
  await send('Input.dispatchMouseEvent', { type, x: Math.round(x), y: Math.round(y), button, clickCount: type === 'mousePressed' ? 1 : 0, buttons: type === 'mouseReleased' ? 0 : (button === 'left' ? 1 : 2) })
}
const drag = async (x1, y1, x2, y2) => {
  await mouse('mouseMoved', x1, y1)
  await mouse('mousePressed', x1, y1)
  await sleep(60)
  for (let i = 1; i <= 6; i++) await mouse('mouseMoved', x1 + (x2 - x1) * i / 6, y1 + (y2 - y1) * i / 6)
  await sleep(60)
  await mouse('mouseReleased', x2, y2)
  await sleep(350)
}
const docInfo = () => ev("(function(){try{var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var els=d.els||[];var e=els[els.length-1];return {count:els.length,kind:e&&e.kind,shape:e&&e.props&&e.props.shape,pts:(e&&e.props&&e.props.pts)||null,sides:e&&e.props&&e.props.sides}}catch(err){return 'ERR '+err.message}})()")
const rectOf = (sel) => ev("(function(){var n=document.querySelector(" + JSON.stringify(sel) + ");if(!n)return null;var r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()")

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

// 1) 组件页：卡片名称 + 添加折线多边形
await tab('组件')
const cardLabel = await ev("(function(){var n=document.querySelector('[data-add=\"shape:poly\"]');return n?n.textContent.trim():null})()")
console.log('cardLabel', cardLabel)
await ev("(function(){var n=document.querySelector('[data-add=\"shape:poly\"]');if(n)n.click();return !!n})()")
await sleep(900)
const regular = await docInfo()
const vtxCount = await ev("document.querySelectorAll('.uis-vtx:not(.add)').length")
const midCount = await ev("document.querySelectorAll('.uis-vtx.add').length")
console.log('regular', JSON.stringify(regular), 'vertexHandles', vtxCount, 'midHandles', midCount)
await shot('84-app-poly-regular.png')

// 2) 拖第一个顶点 → 变成自由折线
const v1 = await rectOf('.uis-vtx:not(.add)')
console.log('vertex0', JSON.stringify(v1))
await drag(v1.x, v1.y, v1.x - 30, v1.y + 20)
await sleep(800)
const afterDrag = await docInfo()
const vtxAfterDrag = await ev("document.querySelectorAll('.uis-vtx:not(.add)').length")
console.log('afterDrag', JSON.stringify(afterDrag), 'vertexHandles', vtxAfterDrag)

// 3) 点边上小圆点 → 加一个顶点（挑一个离所有顶点都足够远的边中点，避免点到重叠圆点）
const mid1 = await ev("(function(){var vs=Array.from(document.querySelectorAll('.uis-vtx:not(.add)')).map(function(n){var r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});var ms=Array.from(document.querySelectorAll('.uis-vtx.add')).map(function(n){var r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});for(var i=0;i<ms.length;i++){var ok=true;for(var j=0;j<vs.length;j++){if(Math.hypot(ms[i].x-vs[j].x,ms[i].y-vs[j].y)<12)ok=false}if(ok)return ms[i]}return ms[0]})()")
console.log('mid0', JSON.stringify(mid1))
await mouse('mouseMoved', mid1.x, mid1.y)
await mouse('mousePressed', mid1.x, mid1.y)
await mouse('mouseReleased', mid1.x, mid1.y)
await sleep(700)
const afterAdd = await docInfo()
console.log('afterAddPoint', JSON.stringify(afterAdd))

// 4) 右键第一个顶点 → 删点（用 DOM contextmenu 事件，避免圆点重叠造成点错）
await ev("(function(){var n=document.querySelectorAll('.uis-vtx:not(.add)')[0];if(!n)return false;n.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));return true})()")
await sleep(700)
const afterDel = await docInfo()
console.log('afterRightClickDelete', JSON.stringify(afterDel))

// 5) 再拖两个顶点，得到不规则折线，截图
const vs = await ev("Array.from(document.querySelectorAll('.uis-vtx:not(.add)')).slice(0,3).map(function(n){var r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})")
if (vs[1]) await drag(vs[1].x, vs[1].y, vs[1].x + 40, vs[1].y + 26)
if (vs[2]) await drag(vs[2].x, vs[2].y, vs[2].x + 12, vs[2].y + 44)
await sleep(800)
const freeform = await docInfo()
console.log('freeform', JSON.stringify(freeform))
await shot('85-app-poly-freeform.png')

// 6) 变回规则多边形
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-aitools button')).filter(function(n){return n.textContent.trim()==='变回规则多边形'})[0];if(b)b.click();return !!b})()")
await sleep(800)
const reset = await docInfo()
console.log('resetRegular', JSON.stringify(reset))

// 恢复原文档
if (savedDoc == null) await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
else await ev("localStorage.setItem('" + DOC_KEY + "'," + JSON.stringify(savedDoc) + "); 1")
console.log('errs', JSON.stringify(errs))
ws.close(); process.exit(0)
