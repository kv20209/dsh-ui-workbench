import fs from 'node:fs'
import http from 'node:http'
const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
function getJSON(path) {
  return new Promise((res, rej) => {
    http.get('http://127.0.0.1:9422' + path, (r) => {
      let d = ''
      r.on('data', (c) => (d += c))
      r.on('end', () => { try { res(JSON.parse(d)) } catch (e) { rej(e) } })
    }).on('error', rej)
  })
}
const tabs = await getJSON('/json/list')
const tab = tabs.filter((t) => t.type === 'page')[0]
const ws = new WebSocket(tab.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const send = (method, params) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id) } }
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
await send('Network.enable')
await send('Page.enable')
await send('Runtime.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  fs.writeFileSync('ui-preview/shots/' + name, Buffer.from(r.data, 'base64'))
  console.log('saved', name)
}
const click = async (sel) => {
  const box = await ev(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
  if (!box) throw new Error('no el ' + sel)
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 })
  await sleep(400)
}
const clickTab = async (text) => {
  const box = await ev(`(function(){var t=[].slice.call(document.querySelectorAll('.uis-tab')).filter(function(x){return x.textContent.trim()===${JSON.stringify(text)}})[0];if(!t)return null;var r=t.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
  if (!box) throw new Error('no tab ' + text)
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 })
  await sleep(500)
}
const openPanel = async () => {
  await ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent.trim()==='UI 工作台'})[0];if(b)b.click()})()`)
  await sleep(1200)
}
await send('Page.navigate', { url: BASE })
await sleep(2500)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload')
await sleep(2500)
await openPanel()
await clickTab('组件')
await click('[data-add="text"]')
await click('[data-add="text"]')
await sleep(800)
const doc = await ev(`(function(){try{return JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1'))}catch(e){return null}})()`)
if (!doc || !doc.els || doc.els.length < 2) { console.log('doc?', !!doc, doc && doc.els && doc.els.length); process.exit(1) }
const ids = doc.els.slice(-2).map((e) => e.id)
doc.els.forEach((e) => { if (ids.indexOf(e.id) >= 0) e.layParent = 'g-test' })
doc.layGroups = [{ id: 'g-test', name: '整体 · 2 个', collapsed: false }]
await ev(`localStorage.setItem('dsh-ui-studio:doc:v1', ${JSON.stringify(JSON.stringify(doc))})`)
await send('Page.reload')
await sleep(2500)
await openPanel()
await clickTab('图层')
const probe = await ev(`(function(){
  var dz=document.querySelector('.uis-dropzone');var kid=document.querySelectorAll('.uis-lgx.txt');
  var rows=document.querySelectorAll('[data-lay-el]');
  var dzr=dz&&dz.getBoundingClientRect();
  return {rows:rows.length,kidBtns:kid.length,dz:!!dz,dzTop:dzr?Math.round(dzr.top):null,dzSticky:dz?getComputedStyle(dz).position:null,dzText:dz?dz.textContent.trim():null}
})()`)
console.log('probe', probe)
await shot('66-v11-layers-detach.png')
const r2 = await ev(`(function(){var e=document.querySelector('.uis-left');var r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}})()`)
const sc = await send('Page.captureScreenshot', { format: 'png', clip: { x: r2.x, y: r2.y, width: r2.w, height: r2.h, scale: 1 }, captureBeyondViewport: true })
fs.writeFileSync('ui-preview/shots/66b-v11-layers-panel.png', Buffer.from(sc.data, 'base64'))
console.log('saved 66b', r2)
ws.close()
process.exit(0)
