import fs from 'node:fs'
import http from 'node:http'

const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const getJSON = (p) =>
  new Promise((res, rej) =>
    http
      .get('http://127.0.0.1:9422' + p, (r) => {
        let d = ''
        r.on('data', (c) => (d += c))
        r.on('end', () => res(JSON.parse(d)))
      })
      .on('error', rej),
  )

const list = await getJSON('/json/list')
let tab = list.filter((t) => t.type === 'page' && /60661/.test(t.url || ''))[0] || list.filter((t) => t.type === 'page')[0]
if (!tab) tab = await new Promise((res, rej) => http.get('http://127.0.0.1:9422/json/new?about:blank', (r) => res(JSON.parse(r.toString ? '' : ''))).on('error', rej))
const ws = new WebSocket(tab.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const send = (m, p) =>
  new Promise((res) => {
    const i = ++id
    pend.set(i, res)
    ws.send(JSON.stringify({ id: i, method: m, params: p || {} }))
  })
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pend.has(m.id)) {
    pend.get(m.id)(m.result)
    pend.delete(m.id)
  }
}
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/', httpOnly: true })
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: 'http://127.0.0.1:60661' })
await sleep(3500)

const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.value
const shot = async (file) => {
  const h = await ev('Math.ceil(document.documentElement.scrollHeight)')
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: Math.max(1000, h), deviceScaleFactor: 1, mobile: false })
  await sleep(250)
  fs.writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
  await sleep(200)
}

// open the panel
for (let i = 0; i < 4; i++) {
  const opened = await ev(`(function(){
    var bs = Array.prototype.slice.call(document.querySelectorAll('button'));
    var b = bs.filter(function(x){ return (x.textContent||'').trim()==='UI 工作台' })[0];
    if (b) { b.click(); return true } return false })()`)
  if (opened) break
  await sleep(800)
}
await sleep(1500)
console.log('panel:', await ev(`!!document.querySelector('.uis-canvas')`))

// open export dialog
console.log('export btn:', await ev(`(function(){
  var b = Array.prototype.slice.call(document.querySelectorAll('.uis-btn')).filter(function(x){ return (x.textContent||'').trim()==='导出包' })[0];
  if (!b) return 'none'; b.click(); return 'clicked' })()`))
await sleep(900)
console.log('dialog:', await ev(`(function(){
  var m = document.querySelector('.uis-mcard');
  if (!m) return 'no dialog';
  return { title: (m.querySelector('h3')||{}).textContent, chk: m.querySelectorAll('.uis-expchk').length, chkText: Array.prototype.map.call(m.querySelectorAll('.uis-expchk'), function(x){return (x.textContent||'').trim()}), dir: (m.querySelector('input[type=text]')||{}).value } })()`))
await shot('ui-preview/shots/69-v11-export-dialog.png')

// start export (all options)
console.log('start:', await ev(`(function(){
  var b = Array.prototype.slice.call(document.querySelectorAll('.uis-mcard .uis-btn')).filter(function(x){ return (x.textContent||'').trim()==='开始导出' })[0];
  if (!b) return 'none'; b.click(); return 'clicked' })()`))
let msg = ''
for (let i = 0; i < 80; i++) {
  await sleep(700)
  msg = await ev(`(function(){ var m=document.querySelector('.uis-mcard .msg'); return m ? m.textContent.trim() : '' })()`)
  if (/导出成功|导出失败/.test(msg)) break
}
console.log('msg1:', msg)
await sleep(400)
await shot('ui-preview/shots/70-v11-export-done.png')
console.log('doneBox:', await ev(`(function(){ var d=document.querySelector('.uis-expdone'); return d ? { path:(d.querySelector('code')||{}).textContent, btn:(d.querySelector('.uis-btn')||{}).textContent } : null })()`))

// uncheck 说明.md and export again
console.log('uncheck:', await ev(`(function(){
  var l = Array.prototype.slice.call(document.querySelectorAll('.uis-expchk')).filter(function(x){ return /说明\\.md/.test(x.textContent||'') })[0];
  if (!l) return 'none';
  var c = l.querySelector('input'); c.click(); return c.checked })()`))
console.log('start2:', await ev(`(function(){
  var b = Array.prototype.slice.call(document.querySelectorAll('.uis-mcard .uis-btn')).filter(function(x){ return (x.textContent||'').trim()==='开始导出' })[0];
  if (!b) return 'none'; b.click(); return 'clicked' })()`))
let msg2 = ''
for (let i = 0; i < 80; i++) {
  await sleep(700)
  msg2 = await ev(`(function(){ var m=document.querySelector('.uis-mcard .msg'); return m ? m.textContent.trim() : '' })()`)
  if (/导出成功|导出失败/.test(msg2) && msg2 !== msg) break
}
console.log('msg2:', msg2)

// open folder
console.log('openFolder:', await ev(`(function(){
  var d = document.querySelector('.uis-expdone .uis-btn');
  if (!d) return 'none'; d.click(); return 'clicked' })()`))
await sleep(1200)
console.log('toast:', await ev(`(function(){ var t=document.querySelector('.uis-toast'); return t ? t.textContent.trim() : null })()`))

console.log('dir:', await ev(`(function(){ var d=document.querySelector('.uis-expdone code'); return d ? d.textContent : null })()`))
ws.close()
process.exit(0)
