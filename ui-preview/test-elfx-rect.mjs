// v1.2.4 验收：矩形元素内背景特效在导出页面里也可见（has-efx 让纯填充子元素透明）。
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
const pend = new Map(); const errs = []
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') errs.push(((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text || '').slice(0, 160)); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) throw new Error('page: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result && r.result.result ? r.result.result.value : null }
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(new URL('./shots/' + name, import.meta.url), Buffer.from(s.result.data, 'base64')); console.log('shot', name) }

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
console.log('page0', await ev("(function(){var ts=Array.from(document.querySelectorAll('.uis-pagetab')).filter(function(t){return !t.classList.contains('add')});if(!ts.length)return 'none';ts[0].click();return ts[0].textContent.trim()})()"))
await sleep(900)
await ev("(function(){var n=document.querySelector('[data-add=\"rect\"]');if(n)n.click();return !!n})()")
await sleep(900)
await ev("(function(){var ss=Array.from(document.querySelectorAll('.uis-sect'));for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.indexOf('元素背景特效')===0){var d=ss[i].querySelectorAll('.uis-fxg div')[0];if(d)d.click();return true}}return false})()")
await sleep(900)
console.log('elFx', await ev("(function(){var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var els=d.els||[];var e=els[els.length-1];return {kind:e.kind,fx:e.fx,hasEfx:!!document.querySelector('.uis-el.has-efx .uis-efx')}})()"))

await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-btn.primary')).filter(function(n){return n.textContent.trim()==='导出包'})[0];if(b)b.click();return !!b})()")
await sleep(1500)
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-modal .uis-btn')).filter(function(n){var t=n.textContent.trim();return t.indexOf('导出')>=0&&t.indexOf('打开')<0&&t.indexOf('目录')<0})[0];if(b)b.click();return b?b.textContent.trim():'none'})()")
let msg = ''
for (let i = 0; i < 60; i++) { await sleep(500); msg = await ev("(function(){var m=document.querySelector('.uis-modal .msg')||document.querySelector('.uis-modal');return m?m.textContent.replace(/\\s+/g,' '):''})()") || ''; if (/导出成功|导出失败/.test(msg)) break }
console.log('msg', msg.slice(0, 200))
const mt = /导出成功：(.+?)（/.exec(msg)
if (!mt) { console.log('no dir'); ws.close(); process.exit(1) }
const dir = mt[1].trim().replace(/\\/g, '/')
const html = fs.readFileSync(dir + '/index.html', 'utf8')
console.log('html', JSON.stringify({
  bytes: html.length,
  efxCss: html.indexOf('.uis-efx') >= 0,
  hasEfxClass: html.indexOf('has-efx') >= 0,
  hasEfxRule: html.indexOf('has-efx > .e-rect') >= 0 || html.indexOf('has-efx > .uis-el-body > .e-rect') >= 0,
  dataFx: (html.match(/data-fx=/g) || []).length,
  elCanvas: html.indexOf('uis-fx-canvas') >= 0,
}))
if (savedDoc == null) await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
else await ev("localStorage.setItem('" + DOC_KEY + "'," + JSON.stringify(savedDoc) + "); 1")
await send('Page.navigate', { url: 'file:///' + dir + '/index.html' })
await sleep(1600)
console.log('exportPage', JSON.stringify(await ev("(function(){var el=document.querySelector('.uis-el.has-efx');if(!el)return 'no-has-efx';var fill=el.querySelector('.e-rect');var cv=el.querySelector('.uis-efx canvas');var out={elBg:getComputedStyle(el).backgroundColor,fillBg:fill?getComputedStyle(fill).backgroundColor:null,cls:el.className};if(cv){var g=cv.getContext('2d');var d=g.getImageData(0,0,cv.width,cv.height).data;var n=0;for(var k=3;k<d.length;k+=16){if(d[k]>0)n++}out.cv={w:cv.width,h:cv.height,on:n}}else out.cv=null;return out})()")))
await sleep(900)
console.log('exportPage2', JSON.stringify(await ev("(function(){var cv=document.querySelector('.uis-el.has-efx .uis-efx canvas');if(!cv)return null;var g=cv.getContext('2d');var d=g.getImageData(0,0,cv.width,cv.height).data;var n=0;for(var k=3;k<d.length;k+=16){if(d[k]>0)n++}return {on:n}})()")))
await shot('92-app-rect-fx-export.png')
console.log('errs', JSON.stringify(errs))
if (!KEEP) { try { fs.rmSync(dir, { recursive: true, force: true }); console.log('removed', dir) } catch (e) { console.log('rm fail', e.message) } } else console.log('kept', dir)
ws.close(); process.exit(0)
