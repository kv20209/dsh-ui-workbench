import fs from 'node:fs'

const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\/$/, '')
const CDP = 'http://127.0.0.1:9422'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const tabs = await (await fetch(CDP + '/json/list')).json()
const page = tabs.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
let seq = 0
const waiting = new Map()
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id) } }
await new Promise((r) => (ws.onopen = r))
const send = (method, params) => new Promise((r) => { const i = ++seq; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  fs.writeFileSync('ui-preview/shots/' + name, Buffer.from(r.result.data, 'base64'))
  console.log('saved', name)
}

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: BASE + '/', path: '/', httpOnly: true })

await js("localStorage.removeItem('dsh-ui-studio:doc:v1')")
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(3600)
await js("[...document.querySelectorAll('button')].find(function(b){return b.textContent.trim()==='UI 工作台'}).click()")
await sleep(2300)

const clickSel = (sel, text) => js("(function(){var l=[].slice.call(document.querySelectorAll(" + JSON.stringify(sel) + "));var e=l.filter(function(x){return x.textContent.trim().indexOf(" + JSON.stringify(text) + ")>=0})[0];if(!e)return 'no';e.click();return 'ok'})()")
const clickExact = (text) => js("(function(){var e=[].slice.call(document.querySelectorAll('*')).filter(function(x){return x.children.length===0&&x.textContent.trim()===" + JSON.stringify(text) + "})[0];if(!e)return 'no';e.click();return 'ok'})()")

console.log('new modal:', await clickSel('.uis-pagetab.add', '新建弹窗'))
await sleep(1400)
console.log('preset tab:', await clickExact('预设'))
await sleep(900)
console.log('add preset:', await js("(function(){var c=document.querySelector('[data-add=\"preset:m-pay\"]');if(!c)return 'no-card';c.click();return 'ok'})()"))
await sleep(1400)
console.log('back:', await clickSel('span.back', '返回页面'))
await sleep(1500)

const btnId = await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var e=(d.els||[]).filter(function(x){return x.kind==='button'})[0];return e?e.id:''})()")
console.log('btnId:', btnId)
const box = btnId ? await js("(function(){var e=document.querySelector('[data-el=\"" + btnId + "\"]');if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()") : null
console.log('box:', JSON.stringify(box))
if (box) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 })
}
await sleep(900)
console.log('rhead:', await js("(function(){var h=document.querySelector('.uis-rhead');return h?h.textContent.replace(/\\s+/g,' ').slice(0,40):'none'})()"))
console.log('seg btns:', await js("[].slice.call(document.querySelectorAll('button')).map(function(b){return b.textContent.trim()}).filter(function(t){return t.length>0&&t.length<8})"))

console.log('seg:', await clickExact('打开弹窗'))
await sleep(900)
console.log('modal sel:', await js("(function(){var ss=[].slice.call(document.querySelectorAll('select.uis-sel'));if(!ss.length)return 'no-sel';var s=ss[ss.length-1];if(s.options.length<2)return 'opts:'+s.options.length;s.value=s.options[1].value;s.dispatchEvent(new Event('change',{bubbles:true}));return s.options[1].textContent})()"))
await sleep(1100)
console.log('link:', await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var out=[];(d.pages||[]).forEach(function(p){(p.els||[]).forEach(function(e){var l=e.style&&e.style.link;if(l&&l.mode==='modal')out.push({page:p.id,el:e.id,to:l.modal})})});return out})()"))

console.log('export:', await clickSel('.uis-btn.primary', '导出包'))
await sleep(1400)
await shot('52-v11-export-dialog.png')
console.log('run:', await clickSel('.uis-modal button, .uis-modal .uis-btn', '导出'))
let msg = ''
for (let i = 0; i < 70; i++) {
  await sleep(500)
  msg = await js("(function(){var m=document.querySelector('.uis-modal .msg')||document.querySelector('.uis-modal');return m?m.textContent.replace(/\\s+/g,' '):''})()") || ''
  if (/导出成功|导出失败/.test(msg)) break
}
console.log('msg:', msg)
await shot('53-v11-export-done.png')
const mt = /导出成功：(.+?)（/.exec(msg)
if (!mt) { console.log('no dir'); ws.close(); process.exit(1) }
const dir = mt[1].trim()
await send('Page.navigate', { url: 'file:///' + dir.replace(/\\/g, '/') + '/index.html' })
await sleep(2200)
console.log('sections:', await js("[].slice.call(document.querySelectorAll('section.uis-page')).map(function(s){return {page:s.getAttribute('data-page'),modal:s.getAttribute('data-modal'),d:s.style.display}})"))
console.log('links:', await js("[].slice.call(document.querySelectorAll('[data-link-mode]')).map(function(e){return {mode:e.getAttribute('data-link-mode'),to:e.getAttribute('data-link-to'),txt:e.textContent.trim().slice(0,12)}})"))
await shot('54-v11-export-page.png')

console.log('click:', await js("(function(){var b=document.querySelector('[data-link-mode=\"modal\"]');if(!b)return 'no-btn';b.click();return 'ok'})()"))
await sleep(900)
console.log('wrap:', await js("(function(){var w=document.querySelector('.uis-popwrap');return {n:document.querySelectorAll('.uis-popwrap').length,text:w?w.textContent.replace(/\\s+/g,' ').slice(0,30):''}})()"))
await shot('55-v11-export-modal-open.png')
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await sleep(800)
console.log('after esc:', await js("document.querySelectorAll('.uis-popwrap').length"))
await shot('56-v11-export-modal-closed.png')
ws.close()
