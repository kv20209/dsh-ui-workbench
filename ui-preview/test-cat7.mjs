import fs from 'node:fs'
import http from 'node:http'

const BASE = 'http://127.0.0.1:60661'
const CDP = 'http://127.0.0.1:9422'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))

const getJSON = (url) => new Promise((res, rej) => {
  http.get(url, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch (e) { rej(new Error('bad json: ' + b.slice(0, 80))) } }) }).on('error', rej)
})

const list = await getJSON(CDP + '/json/list')
const target = list.filter((t) => t.type === 'page' && t.url.includes('60661'))[0]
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
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400))
  return r.result && r.result.result ? r.result.result.value : null
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(2500)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload')
await sleep(2600)

const openPanel = `(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent.trim()==='UI 工作台'})[0];if(b){b.click();return 1}return 0})()`
console.log('open', await ev(openPanel))
await sleep(1500)

console.log('tabs', await ev(`(function(){return [].slice.call(document.querySelectorAll('[class*="uis-tab"]')).map(function(e){return e.textContent.trim().slice(0,6)})})()`))
const toTab = (name) => ev(`(function(){var t=[].slice.call(document.querySelectorAll('[class*="uis-tab"]')).filter(function(x){return x.textContent.trim().indexOf(${JSON.stringify(name)})===0})[0];if(t){t.click();return 1}return 0})()`)

// 加两个文字元素
console.log('addA', await ev(`(function(){var c=document.querySelector('.uis-comp[data-add="text"]');if(c){c.click();return 1}return 0})()`))
await sleep(700)
console.log('addB', await ev(`(function(){var c=document.querySelector('.uis-comp[data-add="text"]');if(c){c.click();return 1}return 0})()`))
await sleep(900)

// 图层：选两行（第 1 行普通点、第 2 行 shift 点）
console.log('toLayer', await toTab('图层'))
await sleep(800)
console.log('rows', await ev(`document.querySelectorAll('[data-lay-el]').length`))
console.log('pick1', await ev(`(function(){var rs=document.querySelectorAll('[data-lay-el]');if(!rs.length)return 0;rs[0].dispatchEvent(new MouseEvent('click',{bubbles:true}));return 1})()`))
await sleep(500)
console.log('pick2', await ev(`(function(){var rs=document.querySelectorAll('[data-lay-el]');if(rs.length<2)return 0;rs[1].dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}));return 1})()`))
await sleep(700)
console.log('rightMulti', await ev(`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,60):''})()`))
console.log('bindClick', await ev(`(function(){var all=[].slice.call(document.querySelectorAll('.uis-right *'));var t=all.filter(function(x){return x.textContent.trim()==='绑定成一个整体' && x.children.length===0})[0]||all.filter(function(x){return x.textContent.trim()==='绑定成一个整体'})[0];if(!t)return 0;t.click();return 1})()`))
await sleep(900)
console.log('afterBind', await ev(`(function(){var r=document.querySelector('.uis-right');return {head:r?r.textContent.trim().slice(0,40):'', grp:document.querySelectorAll('[data-lay-grp]').length, el:document.querySelectorAll('.uis-el').length}})()`))

// 组件 → 存类目
console.log('toComp', await toTab('组件'))
await sleep(900)
console.log('saveClick', await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');if(!b)return 0;b.click();return 1})()`))
await sleep(700)
console.log('ask', await ev(`(function(){return {wrap:!!document.querySelector('.uis-ask-wrap'), input:!!document.querySelector('.uis-ask-i')}})()`))
console.log('fill', await ev(`(function(){var i=document.querySelector('.uis-ask-i');if(!i)return 0;var set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,'顶部工具条');i.dispatchEvent(new Event('input',{bubbles:true}));var ok=document.querySelector('.uis-ask-b.pri');if(ok){ok.click();return 1}return 2})()`))
await sleep(900)
console.log('cats', await ev(`(function(){var c=[].slice.call(document.querySelectorAll('[data-cat-act="put"]'));return {n:c.length, txt:c.map(function(x){return x.textContent.trim().slice(0,24)})}})()`))
console.log('beforePut', await ev(`document.querySelectorAll('.uis-el').length`))
console.log('newPage', await ev(`(function(){var p=[].slice.call(document.querySelectorAll('[class*="uis-pagetab"]')).filter(function(x){return /新建页面/.test(x.textContent)})[0];if(p){p.click();return 1}return 0})()`))
await sleep(1000)
console.log('afterNewPage', await ev(`document.querySelectorAll('.uis-el').length`))
console.log('putClick', await ev(`(function(){var c=document.querySelector('[data-cat-act="put"]');if(!c)return 0;c.click();return 1})()`))
await sleep(1000)
console.log('afterPut', await ev(`document.querySelectorAll('.uis-el').length`))
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
fs.writeFileSync('ui-preview/shots/58-v11-my-cats.png', Buffer.from(shot.result.data, 'base64'))
console.log('saved 58-v11-my-cats.png')
try { ws.close() } catch (e) {}
process.exit(0)
