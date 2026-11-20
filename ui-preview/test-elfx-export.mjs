// v1.2.3 验收：元素内背景特效的导出链路 —— 元素 canvas(data-fx) 进 index.html，打开后仍在动。
// 前置：node ui-preview/auth-probe.mjs；Edge 9422。
import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const DOC_KEY = 'dsh-ui-studio:doc:v1'
const KEEP = process.env.KEEP === '1'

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
  if (m.method === 'Runtime.exceptionThrown') errs.push(((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text || '').slice(0, 160))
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

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(3000)
const savedDoc = await ev("localStorage.getItem('" + DOC_KEY + "')")
await ev("(function(){var n=Array.from(document.querySelectorAll('button')).filter(function(b){return b.textContent.trim()==='UI 工作台'})[0];if(n)n.click();return !!n})()")
await sleep(1200)
await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='组件'})[0];if(t)t.click();return !!t})()")
await sleep(600)
// 切到第一页再放元素：导出默认展示第一页，截图才能看到元素内特效
console.log('page0', await ev("(function(){var ts=Array.from(document.querySelectorAll('.uis-pagetab')).filter(function(t){return !t.classList.contains('add')});if(!ts.length)return 'none';ts[0].click();return ts[0].textContent.trim()})()"))
await sleep(900)
// 加一个文字元素 + 第二个特效（net，线条更明显）
await ev("(function(){var n=document.querySelector('[data-add=\"text\"]');if(n)n.click();return !!n})()")
await sleep(900)
await ev("(function(){var ss=Array.from(document.querySelectorAll('.uis-sect'));for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.indexOf('元素背景特效')===0){var d=ss[i].querySelectorAll('.uis-fxg div')[1];if(d)d.click();return true}}return false})()")
await sleep(800)
console.log('elFx', await ev("(function(){var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var els=d.els||[];var e=els[els.length-1];return e&&e.fx})()"))

// 导出
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-btn.primary')).filter(function(n){return n.textContent.trim()==='导出包'})[0];if(b)b.click();return !!b})()")
await sleep(1500)
console.log('dialog', await ev("(function(){var m=document.querySelector('.uis-modal');return m?m.textContent.replace(/\\s+/g,' ').slice(0,80):''})()"))
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-modal .uis-btn')).filter(function(n){var t=n.textContent.trim();return t.indexOf('导出')>=0&&t.indexOf('打开')<0&&t.indexOf('目录')<0})[0];if(b)b.click();return b?b.textContent.trim():'none'})()")
let msg = ''
for (let i = 0; i < 60; i++) {
  await sleep(500)
  msg = await ev("(function(){var m=document.querySelector('.uis-modal .msg')||document.querySelector('.uis-modal');return m?m.textContent.replace(/\\s+/g,' '):''})()") || ''
  if (/导出成功|导出失败/.test(msg)) break
}
console.log('msg', msg.slice(0, 200))
const mt = /导出成功：(.+?)（/.exec(msg)
if (!mt) { console.log('no dir'); ws.close(); process.exit(1) }
const dir = mt[1].trim().replace(/\\/g, '/')
const html = fs.readFileSync(dir + '/index.html', 'utf8')
console.log('html', JSON.stringify({
  bytes: html.length,
  efxCss: html.indexOf('.uis-efx') >= 0,
  bodyCss: html.indexOf('.uis-el-body') >= 0,
  dataFx: (html.match(/data-fx=/g) || []).length,
  elCanvas: html.indexOf('uis-fx-canvas') >= 0,
  drawFn: /function draw\(/.test(html),
  fxBoot: /fxBurst/.test(html),
}))
// 恢复用户文档后打开导出页
if (savedDoc == null) await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
else await ev("localStorage.setItem('" + DOC_KEY + "'," + JSON.stringify(savedDoc) + "); 1")
await send('Page.navigate', { url: 'file:///' + dir + '/index.html' })
await sleep(1600)
console.log('exportPage', JSON.stringify(await ev("(function(){var cvs=document.querySelectorAll('.uis-efx canvas');var out=[];for(var i=0;i<cvs.length;i++){var c=cvs[i];var g=c.getContext('2d');var d=g.getImageData(0,0,c.width,c.height).data;var n=0;for(var k=3;k<d.length;k+=16){if(d[k]>0)n++}out.push({w:c.width,h:c.height,on:n})}return {n:cvs.length,out:out}})()")))
await sleep(900)
console.log('exportPage2', JSON.stringify(await ev("(function(){var cvs=document.querySelectorAll('.uis-efx canvas');var c=cvs[0];if(!c)return null;var g=c.getContext('2d');var d=g.getImageData(0,0,c.width,c.height).data;var n=0;for(var k=3;k<d.length;k+=16){if(d[k]>0)n++}return {on:n,tail:c.toDataURL().slice(-40)}})()")))
await shot('89-app-el-fx-export.png')
console.log('diag', JSON.stringify(await ev("(function(){var cv=document.querySelector('.uis-efx canvas');if(!cv)return null;var r=cv.getBoundingClientRect();return {outer:cv.outerHTML.slice(0,260),rect:[Math.round(r.width),Math.round(r.height)],parent:cv.parentNode.className,pstyle:cv.parentNode.getAttribute('style'),display:getComputedStyle(cv).display,raf:(typeof requestAnimationFrame)}})()")))
let ticks = 0
await ev("(function(){window.__ticks=0;function t(){window.__ticks++;if(window.__ticks<20)requestAnimationFrame(t)}requestAnimationFrame(t);return 1})()")
await sleep(700)
console.log('ticks', await ev("window.__ticks"))
console.log('errs', JSON.stringify(errs))
// 清掉测试导出目录
if (!KEEP) { try { fs.rmSync(dir, { recursive: true, force: true }); console.log('removed', dir) } catch (e) { console.log('rm fail', e.message) } } else console.log('kept', dir)
ws.close(); process.exit(0)
