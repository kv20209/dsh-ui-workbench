import fs from 'node:fs'
import http from 'node:http'
import crypto from 'node:crypto'

const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))

function getJSON(url) {
  return new Promise((res, rej) => {
    http.get(url, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch (err) { rej(new Error('bad json: ' + b.slice(0, 80))) } }) }).on('error', rej)
  })
}

const list = await getJSON('http://127.0.0.1:9422/json/list')
const target = list.find((t) => t.type === 'page' && t.url.includes('60661')) || list[0]

const ws = new WebSocket(target.webSocketDebuggerUrl)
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
  const mods = shift ? 8 : 0
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, modifiers: mods })
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1, modifiers: mods })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1, modifiers: mods })
}

await new Promise((r) => ws.addEventListener('open', r))
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })

await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(2500)

// 打开 UI 工作台
await ev(`(function(){var b=[...document.querySelectorAll('button')].find(function(x){return (x.textContent||'').includes('UI 工作台')});if(b)b.click();return 1})()`)
await sleep(1800)

// 制造一次改动让文档落盘
await ev(`(function(){var c=document.querySelector('.uis-comp[data-add="text"]');if(c)c.click();return 1})()`)
await sleep(1200)

// 读取并注入一个 group
const seeded = await ev(`(function(){
  var k='dsh-ui-studio:doc:v1';var raw=localStorage.getItem(k);if(!raw)return {err:'no doc'};
  var d=JSON.parse(raw);var els=d.els||[];if(els.length<2)return {err:'few els '+els.length};
  var a=els[0],b=els[1];
  var x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y);
  var x1=Math.max(a.x+a.w,b.x+b.w),y1=Math.max(a.y+a.h,b.y+b.h);
  var grp={id:'g_test1',kind:'group',name:'整体 · 2 个',x:x0,y:y0,w:x1-x0,h:y1-y0,style:{fillMode:'none'},props:{kids:[Object.assign({},a,{x:a.x-x0,y:a.y-y0,parent:null}),Object.assign({},b,{x:b.x-x0,y:b.y-y0,parent:null})]}};
  d.els=els.filter(function(e){return e.id!==a.id&&e.id!==b.id}).concat([grp]);
  localStorage.setItem(k,JSON.stringify(d));
  return {ok:1,els:d.els.length};
})()`)
console.log('seed', seeded)

await send('Page.reload', { ignoreCache: false })
await sleep(2600)
await ev(`(function(){var b=[...document.querySelectorAll('button')].find(function(x){return (x.textContent||'').includes('UI 工作台')});if(b)b.click();return 1})()`)
await sleep(1600)

// 图层页签
await ev(`(function(){var t=[...document.querySelectorAll('.uis-tab')].find(function(x){return (x.textContent||'').trim().indexOf('图层')===0});if(t)t.click();return 1})()`)
await sleep(600)
const grpRow = await ev(`(function(){var r=document.querySelector('[data-lay-grp]');if(!r)return null;var b=r.getBoundingClientRect();return {x:b.left+80,y:b.top+b.height/2,w:b.width,h:b.height}})()`)
console.log('grp row', grpRow)
if (grpRow) { await click(grpRow.x, grpRow.y, false); await sleep(600) }
console.log('right panel head', (await ev(`(document.querySelector('.uis-right')||{innerText:''}).innerText`)).slice(0, 60))

// 组件页签 → 存为类目
await ev(`(function(){var t=[...document.querySelectorAll('.uis-tab')].find(function(x){return (x.textContent||'').trim().indexOf('组件')===0});if(t)t.click();return 1})()`)
await sleep(500)
const saveBt = await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');if(!b)return null;b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
console.log('save bt', saveBt)
if (saveBt) { await click(saveBt.x, saveBt.y, false); await sleep(700) }
console.log('ask wrap', await ev(`!!document.querySelector('.uis-ask-wrap')`))
await ev(`(function(){var i=document.querySelector('.uis-ask-i');if(!i)return 0;var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,'顶部工具条');i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`)
await sleep(300)
await ev(`(function(){var b=document.querySelector('.uis-ask-b.pri');if(b)b.click();return 1})()`)
await sleep(800)
console.log('ask wrap after', await ev(`!!document.querySelector('.uis-ask-wrap')`))
console.log('cat cards', await ev(`[...document.querySelectorAll('[data-cat-act="put"]')].map(function(n){return n.innerText.slice(0,40)})`))

// 新建页并放入
const before = await ev(`document.querySelectorAll('.uis-el').length`)
await ev(`(function(){var b=document.querySelector('.uis-pagetab.add');if(b)b.click();return 1})()`)
await sleep(800)
const catBtn = await ev(`(function(){var c=document.querySelector('[data-cat-act="put"]');if(!c)return null;c.scrollIntoView({block:'center'});var r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
console.log('put bt', catBtn, 'before', before)
if (catBtn) { await click(catBtn.x, catBtn.y, false); await sleep(800) }
const after = await ev(`document.querySelectorAll('.uis-el').length`)
console.log('after put', after)

const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
fs.writeFileSync('ui-preview/shots/58-v11-my-cats.png', Buffer.from(shot.result.data, 'base64'))
console.log('saved 58-v11-my-cats.png')
ws.close()
