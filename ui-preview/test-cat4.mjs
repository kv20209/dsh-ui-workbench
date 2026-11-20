import fs from 'node:fs'

const shots = 'ui-preview/shots'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const tabs = await (await fetch('http://127.0.0.1:9422/json/list')).json()
const target = tabs.find((t) => t.type === 'page')
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })
let id = 0; const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
const send = (method, params) => new Promise((res, rej) => { const i = ++id; pending.set(i, (m) => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value }
const mouse = (type, x, y, extra) => send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'left', clickCount: 1 }, extra || {}))
const click = async (x, y, shift) => {
  const mods = shift ? 8 : 0
  await mouse('mouseMoved', x, y, { modifiers: mods }); await mouse('mousePressed', x, y, { modifiers: mods }); await mouse('mouseReleased', x, y, { modifiers: mods })
  await sleep(220)
}
const btnAt = (textRe) => ev(`(function(){
  var bs=[...document.querySelectorAll('button')].filter(function(b){return new RegExp(${JSON.stringify(textRe)}).test(b.textContent||'') && b.getBoundingClientRect().width>0});
  if(!bs.length) return null; var r=bs[0].getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2,text:bs[0].textContent.trim()}
})()`)

await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: 'http://127.0.0.1:60661/' })
await sleep(2600)
await ev(`(function(){var b=[...document.querySelectorAll('button')].find(function(x){return (x.textContent||'').trim()==='UI 工作台'}); if(b)b.click(); return !!b})()`)
await sleep(1400)

const els = await ev(`(function(){
  var es=[...document.querySelectorAll('.uis-el')];
  var arr=es.map(function(e,i){var r=e.getBoundingClientRect();return {i:i, x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height, top:r.top, left:r.left, cls:e.className}});
  return arr.filter(function(a){return a.w>20 && a.h>10})
})()`)
console.log('canvas els', els.length)
// 选两个不易重叠的：最上面的（顶栏）与面积最大的（侧边栏）
// 走图层行（shift 点行 = 多选）
const layTab2 = await ev(`(function(){
  var b=[...document.querySelectorAll('.uis-tabs button, .uis-tab')].find(function(x){return (x.textContent||'').trim()==='图层'});
  if(!b) return null; var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
if (layTab2) { await click(layTab2.x, layTab2.y); await sleep(500) }
const rows2 = await ev(`(function(){
  var rs=[...document.querySelectorAll('[data-lay-el]')].filter(function(e){return e.getBoundingClientRect().height>16});
  return rs.slice(0,2).map(function(e){var r=e.getBoundingClientRect();return {id:e.getAttribute('data-lay-el'), x:r.left+80, y:r.top+r.height/2, t:(e.textContent||'').trim().slice(0,10)}})
})()`)
console.log('layer rows', rows2)
if (rows2.length >= 2) {
  await click(rows2[0].x, rows2[0].y, false)
  await click(rows2[1].x, rows2[1].y, true)
}
console.log('multi section?', await ev(`(function(){
  var r=(document.querySelector('.uis-right')||{textContent:''}).textContent;
  return {hasMulti: r.indexOf('多选')>=0, bindBtns: [...document.querySelectorAll('button')].filter(function(b){return /绑定/.test(b.textContent||'')}).map(function(b){return b.textContent.trim()})}
})()`))

const bctx = await ev(`(function(){
  var bs=[...document.querySelectorAll('button')].filter(function(b){return (b.textContent||'').trim()==='绑定' && b.getBoundingClientRect().width>0});
  if(!bs.length) return null; var r=bs[0].getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
console.log('bind button', bctx)
if (bctx) { await click(bctx.x, bctx.y); await sleep(800) }
console.log('right text', await ev(`(document.querySelector('.uis-right')||{textContent:''}).textContent.slice(0,80)`))
console.log('groups in DOM', await ev(`(function(){
  return {rows: [...document.querySelectorAll('[data-lay-id]')].filter(function(e){return /整体/.test(e.textContent||'')}).length,
          elCount: document.querySelectorAll('.uis-el').length}
})()`))

// 切到组件页签，存类目
const compTab = await ev(`(function(){
  var b=[...document.querySelectorAll('.uis-tabs button, .uis-tab')].find(function(x){return (x.textContent||'').trim()==='组件'});
  if(!b) return null; var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
if (compTab) { await click(compTab.x, compTab.y); await sleep(500) }
const saveBt = await ev(`(function(){
  var b=document.querySelector('[data-cat-act="save"]'); if(!b) return null; var r=b.getBoundingClientRect();
  if(r.top<0) b.scrollIntoView({block:'center'});
  r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
// 选中刚建的整体（图层里是 [data-lay-grp] 行），再点保存
const gRow = await ev(`(function(){
  var g=[...document.querySelectorAll('[data-lay-grp]')].map(function(e){var r=e.getBoundingClientRect();return {id:e.getAttribute('data-lay-grp'),x:r.left+80,y:r.top+r.height/2,t:(e.textContent||'').trim().slice(0,12)}}).filter(function(x){return x.y>0});
  return g[0]||null
})()`)
console.log('group row', gRow)
if (gRow) { await click(gRow.x, gRow.y); await sleep(400) }

console.log('save bt', saveBt)
if (saveBt) {
  await click(saveBt.x, saveBt.y); await sleep(500)
  console.log('askText', await ev(`(function(){
    var i=document.querySelector('.uis-ask-i'); if(!i) return 'no input';
    var setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
    setter.call(i,'顶部工具条'); i.dispatchEvent(new Event('input',{bubbles:true}));
    var b=document.querySelector('.uis-ask-b[data-ask="1"]')||[...document.querySelectorAll('.uis-ask-wrap button')].pop();
    if(b) b.click(); return 'ok'
  })()`))
  await sleep(800)
}
console.log('cats cards', await ev(`(function(){
  return {n: document.querySelectorAll('[data-cat-act="put"]').length, txt:(document.querySelector('[data-cat-act="put"]')||{textContent:''}).textContent.slice(0,60)}
})()`))

// 新建页面 → 放入类目
const newPage = await ev(`(function(){
  var b=document.querySelector('.uis-pagetab.add'); if(!b) return null; var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
if (newPage) { await click(newPage.x, newPage.y); await sleep(600) }
console.log('page before put', await ev(`document.querySelectorAll('.uis-el').length`))
const putBt = await ev(`(function(){
  var b=document.querySelector('[data-cat-act="put"]'); if(!b) return null; var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
if (putBt) { await click(putBt.x, putBt.y); await sleep(700) }
console.log('page after put', await ev(`document.querySelectorAll('.uis-el').length`))

await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync(shots + '/58-v11-my-cats.png', Buffer.from(r.data, 'base64'))
})
console.log('saved 58')
ws.close(); process.exit(0)
