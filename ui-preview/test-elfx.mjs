// v1.2.3 验收：元素内背景特效 —— 文字/形状元素里加特效、只画在元素内部、内容在特效上层、可切换/关闭。
// 前置：node ui-preview/auth-probe.mjs；headless Edge 9422（node ui-preview/ensure-edge.mjs）。
// 用法：node ui-preview/test-elfx.mjs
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
const docInfo = () => ev("(function(){try{var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var els=d.els||[];var e=els[els.length-1];return {count:els.length,kind:e&&e.kind,fx:(e&&e.fx)||null,shape:e&&e.props&&e.props.shape,text:e&&e.props&&e.props.text}}catch(err){return 'ERR '+err.message}})()")
const canvasInfo = () => ev("(function(){var cv=document.querySelector('.uis-el.is-sel .uis-efx canvas');if(!cv)return null;var g=cv.getContext('2d');var d=g.getImageData(0,0,cv.width,cv.height).data;var n=0;for(var i=3;i<d.length;i+=16){if(d[i]>0)n++}return {w:cv.width,h:cv.height,on:n,tail:cv.toDataURL().slice(-48)}})()")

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

await tab('组件')
// 1) 先放一个文字元素并选中
await ev("(function(){var n=document.querySelector('[data-add=\"text\"]');if(n)n.click();return !!n})()")
await sleep(900)
const sec = await ev("(function(){var ss=Array.from(document.querySelectorAll('.uis-sect'));for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.indexOf('元素背景特效')===0)return {title:h.textContent.replace(/\\s+/g,' '),chips:ss[i].querySelectorAll('.uis-fxg div').length}}return null})()")
console.log('section', JSON.stringify(sec))
const secChips = await ev("(function(){var ss=Array.from(document.querySelectorAll('.uis-sect'));for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.indexOf('元素背景特效')===0){var d=ss[i].querySelector('.uis-fxg div');if(d)d.click();return true}}return false})()")
console.log('clickFirstChip', secChips)
await sleep(900)
console.log('afterFirstChip', JSON.stringify(await docInfo()))
const info1 = await canvasInfo()
console.log('canvas1', JSON.stringify(info1))
await sleep(900)
const info2 = await canvasInfo()
console.log('canvas2', JSON.stringify(info2))
const order = await ev("(function(){var el=document.querySelector('.uis-el.is-sel');if(!el)return null;var kids=Array.from(el.children).map(function(n){return n.className});return {kids:kids,hasBody:!!el.querySelector('.uis-el-body .e-text'),clip:getComputedStyle(el).clipPath,ov:getComputedStyle(el).overflow}})()")
console.log('order', JSON.stringify(order))
await shot('87-app-el-fx.png')

// 2) 换一个特效（点第二个 chip），确认参数跟着换
await ev("(function(){var ss=Array.from(document.querySelectorAll('.uis-sect'));for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.indexOf('元素背景特效')===0){var d=ss[i].querySelectorAll('.uis-fxg div')[1];if(d)d.click();return true}}return false})()")
await sleep(800)
console.log('afterSecondChip', JSON.stringify(await docInfo()))

// 3) 再点同一个 → 关闭
await ev("(function(){var ss=Array.from(document.querySelectorAll('.uis-sect'));for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.indexOf('元素背景特效')===0){var d=ss[i].querySelectorAll('.uis-fxg div')[1];if(d)d.click();return true}}return false})()")
await sleep(800)
console.log('afterClear', JSON.stringify(await docInfo()), 'canvas', await ev("!!document.querySelector('.uis-el.is-sel .uis-efx canvas')"))

// 4) 形状元素：六角星 + 特效，确认裁剪来自元素形状
await ev("(function(){var n=document.querySelector('[data-add=\"shape:star6\"]');if(n)n.click();return !!n})()")
await sleep(900)
await ev("(function(){var ss=Array.from(document.querySelectorAll('.uis-sect'));for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.indexOf('元素背景特效')===0){var d=ss[i].querySelectorAll('.uis-fxg div')[3];if(d)d.click();return true}}return false})()")
await sleep(800)
console.log('shapeFx', JSON.stringify(await docInfo()))
const shapeInfo = await ev("(function(){var el=document.querySelector('.uis-el.is-sel');if(!el)return null;var cv=el.querySelector('.uis-efx canvas');var g=cv.getContext('2d');var d=g.getImageData(0,0,cv.width,cv.height).data;var n=0;for(var i=3;i<d.length;i+=16){if(d[i]>0)n++}return {w:cv.width,h:cv.height,on:n,clip:getComputedStyle(el).clipPath}})()")
console.log('shapeCanvas', JSON.stringify(shapeInfo))
await shot('88-app-el-fx-shape.png')

// 恢复原文档
if (savedDoc == null) await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
else await ev("localStorage.setItem('" + DOC_KEY + "'," + JSON.stringify(savedDoc) + "); 1")
console.log('errs', JSON.stringify(errs))
ws.close(); process.exit(0)
