import fs from 'node:fs'
import http from 'node:http'

const BASE = 'http://127.0.0.1:60661'
const CDP = 'http://127.0.0.1:9422'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))

const getJSON = (url) => new Promise((res, rej) => {
  http.get(url, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch (e) { rej(new Error('bad json: ' + b.slice(0, 80))) } }) }).on('error', rej)
})

const list = await getJSON(CDP + '/json/list')
const target = list.find((t) => t.type === 'page') || list[0]
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => { if (ws.readyState === 1) r(); else ws.addEventListener('open', () => r()) })
let id = 0
const waiting = new Map()
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && waiting.has(m.id)) { const { res } = waiting.get(m.id); waiting.delete(m.id); res(m) }
})
const send = (method, params) => new Promise((res) => { const i = ++id; waiting.set(i, { res }); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300))
  return r.result && r.result.result ? r.result.result.value : null
}
const click = async (x, y, shift) => {
  const mod = shift ? 8 : 0
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, modifiers: mod })
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1, modifiers: mod })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1, modifiers: mod })
}
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(2500)
const openPanel = async () => {
  const r = await ev(`(function(){var bs=[].slice.call(document.querySelectorAll('button'));var b=bs.filter(function(x){return x.textContent.trim()==='UI 工作台'})[0];if(b){var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}return null})()`)
  if (r) await click(r.x, r.y)
  await sleep(1600)
}
await openPanel()
await ev(`(function(){var c=document.querySelector('.uis-comp[data-add="text"]');if(c){var r=c.getBoundingClientRect();window.__p={x:r.left+20,y:r.top+20}}return 1})()`)
const cp = await ev('window.__p')
if (cp) await click(cp.x, cp.y)
await sleep(1200)
// seed group
const seed = await ev(`(function(){var k='dsh-ui-studio:doc:v1';var raw=localStorage.getItem(k);if(!raw)return {ok:0,why:'no doc'};var d=JSON.parse(raw);var a=d.els[0],b=d.els[1];if(!a||!b)return {ok:0,why:'short'};var x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y);var x1=Math.max(a.x+a.w,b.x+b.w),y1=Math.max(a.y+a.h,b.y+b.h);var g={id:'g_test1',kind:'group',name:'整体 · 2 个',x:x0,y:y0,w:x1-x0,h:y1-y0,style:{fillMode:'none'},props:{kids:[Object.assign({},a,{x:a.x-x0,y:a.y-y0,parent:null}),Object.assign({},b,{x:b.x-x0,y:b.y-y0,parent:null})]}};d.els=d.els.slice(2).concat([g]);localStorage.setItem(k,JSON.stringify(d));return {ok:1,els:d.els.length}})()`)
console.log('seed', seed)
await send('Page.reload')
await sleep(2600)
await openPanel()
console.log('tabs', await ev(`(function(){return [].slice.call(document.querySelectorAll('*')).filter(function(e){var c=String(e.className||'');return /uis-tab/.test(c)}).slice(0,12).map(function(e){return {tag:e.tagName,cls:String(e.className),txt:e.textContent.trim().slice(0,10)}})})()`))
const tabLayer = await ev(`(function(){var t=[].slice.call(document.querySelectorAll('.uis-tab')).filter(function(x){return x.textContent.trim().indexOf('图层')===0})[0];if(!t)return null;var r=t.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
console.log('tabLayer', tabLayer)
if (tabLayer) { await click(tabLayer.x, tabLayer.y); await sleep(700) }
console.log('layer dom', await ev(`(function(){return {grp:document.querySelectorAll('[data-lay-grp]').length, el:document.querySelectorAll('[data-lay-el]').length, html:(document.querySelector('[data-lay-grp]')||{}).outerHTML ? String(document.querySelector('[data-lay-grp]').outerHTML).slice(0,200) : null}})()`))
const tabComp = await ev(`(function(){var t=[].slice.call(document.querySelectorAll('.uis-tab')).filter(function(x){return x.textContent.trim().indexOf('组件')===0})[0];if(!t)return null;var r=t.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
console.log('tabComp', tabComp)
if (tabComp) { await click(tabComp.x, tabComp.y); await sleep(700) }
console.log('cat panel', await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');return {save:!!b, puts:document.querySelectorAll('[data-cat-act="put"]').length, left:(document.querySelector('.uis-left')||{}).textContent ? document.querySelector('.uis-left').textContent.slice(-120) : ''}})()`))
