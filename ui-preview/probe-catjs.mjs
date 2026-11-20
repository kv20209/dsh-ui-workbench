import fs from 'node:fs'
import http from 'node:http'

const BASE = 'http://127.0.0.1:60661'
const CDP = 'http://127.0.0.1:9422'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))

const getJSON = (url) => new Promise((res, rej) => {
  http.get(url, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch (e) { rej(new Error('bad json: ' + b.slice(0, 80))) } }) }).on('error', rej)
})

const list = await getJSON(CDP + '/json/list')
const pages = list.filter((t) => t.type === 'page')
console.log('pages', pages.map((t) => t.url.slice(0, 60)))
const target = pages.find((t) => t.url.includes('60661')) || pages[0]
console.log('target', target && target.url.slice(0, 60), 'ws?', !!(target && target.webSocketDebuggerUrl))
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => {
  const to = setTimeout(() => { console.log('ws timeout', ws.readyState); r() }, 8000)
  if (ws.readyState === 1) { clearTimeout(to); r() } else ws.addEventListener('open', () => { clearTimeout(to); console.log('ws open'); r() })
})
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
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400))
  return r.result && r.result.result ? r.result.result.value : null
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(2600)

const openPanel = `(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent.trim()==='UI 工作台'})[0];if(b){b.click();return 1}return 0})()`
console.log('open1', await ev(openPanel))
await sleep(1500)

// 造脏：添加一个文字元素（点左栏组件卡）
console.log('addText', await ev(`(function(){var c=document.querySelector('.uis-comp[data-add="text"]');if(c){c.click();return 1}return 0})()`))
await sleep(1200)

const seed = await ev(`(function(){var k='dsh-ui-studio:doc:v1';var raw=localStorage.getItem(k);if(!raw)return {ok:0,why:'no doc'};var d=JSON.parse(raw);var a=d.els[0],b=d.els[1];if(!a||!b)return {ok:0,why:'short'};var x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y);var x1=Math.max(a.x+a.w,b.x+b.w),y1=Math.max(a.y+a.h,b.y+b.h);var g={id:'g_test1',kind:'group',name:'整体 · 2 个',x:x0,y:y0,w:x1-x0,h:y1-y0,style:{fillMode:'none'},props:{kids:[Object.assign({},a,{x:a.x-x0,y:a.y-y0,parent:null}),Object.assign({},b,{x:b.x-x0,y:b.y-y0,parent:null})]}};d.els=d.els.slice(2).concat([g]);localStorage.setItem(k,JSON.stringify(d));return {ok:1,els:d.els.length}})()`)
console.log('seed', seed)
await send('Page.reload')
await sleep(2700)
console.log('open2', await ev(openPanel))
await sleep(1600)

// 切到「组件」页签（JS click）
console.log('tabs', await ev(`(function(){return [].slice.call(document.querySelectorAll('[class*="uis-tab"]')).map(function(e){return {cls:String(e.className).slice(0,40),txt:e.textContent.trim().slice(0,8)}}).slice(0,12)})()`))
console.log('toComp', await ev(`(function(){var t=[].slice.call(document.querySelectorAll('[class*="uis-tab"]')).filter(function(x){return x.textContent.trim().indexOf('组件')===0})[0];if(t){t.click();return 1}return 0})()`))
await sleep(800)
console.log('catPanel', await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');return {save:!!b, puts:document.querySelectorAll('[data-cat-act="put"]').length, note:(document.querySelector('.uis-left')||{}).textContent?document.querySelector('.uis-left').textContent.slice(-160):''}})()`))

// 选组：切图层 → 点组行（JS click）
console.log('toLayer', await ev(`(function(){var t=[].slice.call(document.querySelectorAll('[class*="uis-tab"]')).filter(function(x){return x.textContent.trim().indexOf('图层')===0})[0];if(t){t.click();return 1}return 0})()`))
await sleep(700)
console.log('layerInfo', await ev(`(function(){var g=document.querySelector('[data-lay-grp]');return {grp:document.querySelectorAll('[data-lay-grp]').length, el:document.querySelectorAll('[data-lay-el]').length, html:g?String(g.outerHTML).slice(0,240):null}})()`))
console.log('pickGrp', await ev(`(function(){var g=document.querySelector('[data-lay-grp]');if(!g)return 0;g.click();return 1})()`))
await sleep(600)
console.log('rightHead', await ev(`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,60):''})()`))
try { ws.close() } catch (e) {}
process.exit(0)
