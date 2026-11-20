import fs from 'node:fs'
import http from 'node:http'

const BASE = 'http://127.0.0.1:60661'
const CDP = 'http://127.0.0.1:9422'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))

const getJSON = (url) => new Promise((res, rej) => {
  http.get(url, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch (e) { rej(new Error('bad json: ' + b.slice(0, 80))) } }) }).on('error', rej)
})

const list = await getJSON(CDP + '/json/list')
const pages = list.filter((t) => t.type === 'page' && t.url.includes('60661'))
const target = pages[0]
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
console.log('open1', await ev(openPanel))
await sleep(1500)
console.log('addText', await ev(`(function(){var c=document.querySelector('.uis-comp[data-add="text"]');if(c){c.click();return 1}return 0})()`))
await sleep(1000)

const seed = await ev(`(function(){
  var k='dsh-ui-studio:doc:v1';var raw=localStorage.getItem(k);if(!raw)return {ok:0,why:'no doc'};
  var d=JSON.parse(raw);
  var pi=d.pages.findIndex(function(p){return p.id===d.pageId});
  if(pi<0)pi=0;
  var arr=(d.pages[pi].els||[]).slice();
  var a=arr[0],b=arr[1];
  if(!a||!b)return {ok:0,why:'short',n:arr.length};
  var x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y);
  var x1=Math.max(a.x+a.w,b.x+b.w),y1=Math.max(a.y+a.h,b.y+b.h);
  var g={id:'g_test1',kind:'group',name:'整体 · 2 个',x:x0,y:y0,w:x1-x0,h:y1-y0,style:{fillMode:'none'},props:{kids:[Object.assign({},a,{x:a.x-x0,y:a.y-y0,parent:null}),Object.assign({},b,{x:b.x-x0,y:b.y-y0,parent:null})]}};
  var next=arr.slice(2).concat([g]);
  d.pages[pi].els=next; d.els=next;
  localStorage.setItem(k,JSON.stringify(d));
  return {ok:1,pi:pi,els:next.length,pages:d.pages.length};
})()`)
console.log('seed', seed)
await send('Page.reload')
await sleep(2700)
console.log('open2', await ev(openPanel))
await sleep(1600)

console.log('toLayer', await ev(`(function(){var t=[].slice.call(document.querySelectorAll('[class*="uis-tab"]')).filter(function(x){return x.textContent.trim().indexOf('图层')===0})[0];if(t){t.click();return 1}return 0})()`))
await sleep(800)
console.log('layerInfo', await ev(`(function(){return {grp:document.querySelectorAll('[data-lay-grp]').length, el:document.querySelectorAll('[data-lay-el]').length}})()`))
console.log('pickGrp', await ev(`(function(){var g=document.querySelector('[data-lay-grp]');if(!g)return 0;g.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));g.click();return 1})()`))
await sleep(600)
console.log('rightHead', await ev(`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,50):''})()`))

console.log('toComp', await ev(`(function(){var t=[].slice.call(document.querySelectorAll('[class*="uis-tab"]')).filter(function(x){return x.textContent.trim().indexOf('组件')===0})[0];if(t){t.click();return 1}return 0})()`))
await sleep(800)
console.log('saveClick', await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');if(!b)return 0;b.click();return 1})()`))
await sleep(700)
console.log('ask', await ev(`(function(){var w=document.querySelector('.uis-ask-wrap');return {wrap:!!w, tip:(document.querySelector('.uis-right')||{}).textContent?0:0, input:!!document.querySelector('.uis-ask-i')}})()`))
console.log('fill', await ev(`(function(){var i=document.querySelector('.uis-ask-i');if(!i)return 0;var set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,'顶部工具条');i.dispatchEvent(new Event('input',{bubbles:true}));var ok=document.querySelector('.uis-ask-b.pri');if(ok){ok.click();return 1}return 2})()`))
await sleep(800)
console.log('cats', await ev(`(function(){var c=[].slice.call(document.querySelectorAll('[data-cat-act="put"]'));return {n:c.length, txt:c.map(function(x){return x.textContent.trim().slice(0,20)})}})()`))
console.log('beforePut', await ev(`document.querySelectorAll('.uis-el').length`))
console.log('newPage', await ev(`(function(){var p=[].slice.call(document.querySelectorAll('[class*="uis-pagetab"]')).filter(function(x){return /新建页面/.test(x.textContent)})[0];if(p){p.click();return 1}return 0})()`))
await sleep(900)
console.log('afterNewPage', await ev(`document.querySelectorAll('.uis-el').length`))
console.log('putClick', await ev(`(function(){var c=document.querySelector('[data-cat-act="put"]');if(!c)return 0;c.click();return 1})()`))
await sleep(900)
console.log('afterPut', await ev(`document.querySelectorAll('.uis-el').length`))
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
fs.writeFileSync('ui-preview/shots/58-v11-my-cats.png', Buffer.from(shot.result.data, 'base64'))
console.log('saved 58-v11-my-cats.png')
try { ws.close() } catch (e) {}
process.exit(0)
