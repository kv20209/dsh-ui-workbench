import fs from 'node:fs'
import http from 'node:http'

const PORT = 9422
function rpc(path, method = 'GET') {
  return new Promise((res, rej) => {
    const req = http.request({ host: '127.0.0.1', port: PORT, path, method }, (r) => {
      let d = ''
      r.on('data', (c) => (d += c))
      r.on('end', () => { try { res(JSON.parse(d)) } catch (e) { res(d) } })
    })
    req.on('error', rej)
    req.end()
  })
}

const t = await rpc('/json/new?about:blank', 'PUT')
const ws = new WebSocket(t.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
})
await new Promise((r) => ws.addEventListener('open', r))
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  return r.result && r.result.result ? r.result.result.value : null
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const fsx = await import('node:fs')
const cookie = JSON.parse(fsx.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
await send('Page.enable')
await send('Network.enable')
for (const c of (Array.isArray(cookie) ? cookie : (cookie.cookies || [cookie]))) {
  await send('Network.setCookie', Object.assign({ url: 'http://127.0.0.1:60661/' }, c))
}
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: 'http://127.0.0.1:60661/?t=' + Date.now() })
await sleep(4500)

// 打开 UI 工作台
await ev(`(function(){var b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='UI 工作台');if(b)b.click();return 1})()`)
await sleep(2500)

// 图层页签
await ev(`(function(){var b=[...document.querySelectorAll('.uis-tabs button, .uis-tab')].find(x=>x.textContent.trim()==='图层');if(b)b.click();return 1})()`)
await sleep(600)

// 前两行点选 + shift
console.log('tabs', await ev(`[...document.querySelectorAll('.uis-tab,.uis-nav div, .uis-tabs div')].map(function(n){return (n.textContent||'').trim()}).filter(Boolean).slice(0,12)`))
const rows = await ev(`(function(){var rs=[...document.querySelectorAll('[data-lay-el]')].filter(e=>e.getBoundingClientRect().height>16);return rs.slice(0,2).map(e=>{var r=e.getBoundingClientRect();return {x:r.left+80,y:r.top+r.height/2}})})()`)
console.log('rows', rows)
const click = async (x, y, shift) => {
  const mod = shift ? 8 : 0
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1, modifiers: mod })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1, modifiers: mod })
  await sleep(300)
}
await click(rows[0].x, rows[0].y, false)
await click(rows[1].x, rows[1].y, true)
console.log('multi?', await ev(`(document.querySelector('.uis-right')||{textContent:''}).textContent.indexOf('多选')>=0`))

// 用键盘 Ctrl+G 绑定（源码兼容 ctrl/meta + g）
const dumpBind = await ev(`(function(){
  var out=[];
  document.querySelectorAll('*').forEach(function(n){
    var t=(n.textContent||'').trim();
    if(t==='绑定成一个整体'||t==='绑定'){
      var r=n.getBoundingClientRect();
      out.push({tag:n.tagName,cls:n.className,left:Math.round(r.left),top:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),t:t.slice(0,10)});
    }
  });
  return out.slice(0,12);
})()`)
console.log('bind candidates', JSON.stringify(dumpBind))

const rb = await ev(`(function(){
  var bs=[...document.querySelectorAll('button')].filter(function(b){
    var t=(b.textContent||'').trim(); var r=b.getBoundingClientRect();
    return (t==='绑定成一个整体' || (t==='绑定' && r.left>1100)) && r.width>0;
  });
  if(!bs.length) return null; var r=bs[0].getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2,t:bs[0].textContent.trim()}
})()`)
console.log('right bind btn', rb)
if (rb) { await click(rb.x, rb.y, false); await sleep(800) }
console.log('after bind sel?', await ev(`(document.querySelector('.uis-right')||{textContent:''}).textContent.slice(0,40)`))
console.log('grp rows', await ev(`[...document.querySelectorAll('[data-lay-grp]')].length`))

// 组件页签 + JS 直接点保存
await ev(`(function(){var b=[...document.querySelectorAll('.uis-tabs button, .uis-tab')].find(x=>x.textContent.trim()==='组件');if(b)b.click();return 1})()`)
await sleep(600)
console.log('save btn exists', await ev(`!!document.querySelector('[data-cat-act="save"]')`))
const saveRect = await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');if(!b)return null;var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,vis:r.bottom>0&&r.top<1000}})()`)
console.log('save rect', saveRect)
await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');if(b)b.click();return 1})()`)
await sleep(600)
console.log('after js click wrap', await ev(`!!document.querySelector('.uis-ask-wrap')`))
if (saveRect) { await click(saveRect.x, saveRect.y, false); await sleep(600) }
console.log('after cdp click wrap', await ev(`!!document.querySelector('.uis-ask-wrap')`), 'tip', await ev(`(document.querySelector('.uis-tip, .uis-toast')||{textContent:''}).textContent`))
ws.close()
