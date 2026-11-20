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
const shot = async (name, clip) => {
  const r = await send('Page.captureScreenshot', Object.assign({ format: 'png', captureBeyondViewport: true }, clip ? { clip: Object.assign({ scale: 1 }, clip) } : {}))
  fs.writeFileSync('ui-preview/shots/' + name, Buffer.from(r.result.data, 'base64'))
  console.log('saved', name)
}
const clickExact = (text) => js("(function(){var e=[].slice.call(document.querySelectorAll('div,button,span')).filter(function(x){return x.children.length===0&&x.textContent.trim()===" + JSON.stringify(text) + "})[0];if(!e)return 'no';e.click();return 'ok'})()")
const clickCenter = async (sel) => {
  const b = await js("(function(){var e=document.querySelector(" + JSON.stringify(sel) + ");if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()")
  if (!b) return null
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: b.x, y: b.y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1 })
  return b
}

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: BASE + '/', path: '/', httpOnly: true })

await js("localStorage.removeItem('dsh-ui-studio:doc:v1')")
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(3600)
await js("[...document.querySelectorAll('button')].find(function(b){return b.textContent.trim()==='UI 工作台'}).click()")
await sleep(2300)

// 建第二页
console.log('add page:', await js("(function(){var a=[].slice.call(document.querySelectorAll('.uis-pagetab.add'));var t=a.filter(function(x){return x.textContent.indexOf('新建页面')>=0})[0]||a[0];if(!t)return 'no';t.click();return t.textContent.trim()})()"))
await sleep(1400)
console.log('add text:', await clickCenter('[data-add="text"]'))
await sleep(600)
console.log('p2 els on canvas:', await js("document.querySelectorAll('.uis-el').length"))
await sleep(1200)
const p2el = await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var p=(d.pages||[]).filter(function(x){return (x.els||[]).length>0})[0];return null})()")
const pages = await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');return (d.pages||[]).map(function(p){return {id:p.id,name:p.name,n:(p.els||[]).length}})})()")
console.log('pages:', JSON.stringify(pages))

// 回到第一页（含元素的页）
const p1 = pages.find((p) => p.n > 0)
console.log('back to p1:', await clickExact(p1 ? p1.name : '插件版'))
await sleep(1200)
const p2 = pages.find((p) => p.n === 0)

// 选中按钮
const btn = await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var p=(d.pages||[]).filter(function(x){return x.id===" + JSON.stringify(p1 ? p1.id : '') + "})[0]||{};var e=(p.els||[]).filter(function(x){return x.kind==='button'})[0];return e?{id:e.id,text:(e.props||{}).text||''}:null})()")
console.log('btn:', JSON.stringify(btn))
await clickCenter('[data-el="' + btn.id + '"]')
await sleep(900)
console.log('rhead:', await js("(function(){var h=document.querySelector('.uis-rhead');return h?h.textContent.replace(/\\s+/g,' ').slice(0,24):'none'})()"))

// 规则：切画布 + 连点 3 次
console.log('seg page:', await clickExact('切画布'))
await sleep(800)
console.log('target sel:', await js("(function(){var ss=[].slice.call(document.querySelectorAll('select.uis-sel'));if(!ss.length)return 'no-sel';var s=ss[ss.length-1];var o=[].slice.call(s.options).filter(function(x){return x.value===" + JSON.stringify(p2 ? p2.id : '') + "})[0];if(!o)return 'no-opt:'+ss.length;s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));return o.textContent})()"))
await sleep(800)
console.log('seg clicks:', await clickExact('连点 N 次'))
await sleep(800)
console.log('set n:', await js("(function(){var i=[].slice.call(document.querySelectorAll('input.uis-hex')).filter(function(x){return x.type==='number'})[0];if(!i)return 'no-input';var s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(i,'3');i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));return i.value})()"))
await sleep(1800)
console.log('badge:', await js(`(function(){var b=document.querySelector('.uis-lbdg.n');return b?b.textContent:'none'})()`))
console.log('link:', await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var out=[];(d.pages||[]).forEach(function(p){(p.els||[]).forEach(function(e){var l=e.style&&e.style.link;if(l)out.push({page:p.id,el:e.id,mode:l.mode,to:l.page,on:l.on,n:l.n})})});return out})()"))
await js("(function(){var hit='';[].slice.call(document.querySelectorAll('div')).forEach(function(p){if(p.getBoundingClientRect().left>1150&&p.scrollHeight>p.clientHeight+8){p.scrollTop=p.scrollHeight;hit+=(p.className||'')+'='+Math.round(p.scrollTop)+'; '}});return hit||'none'})()")
await sleep(600)
await shot('60-v11-nclick-rule.png')

// 导出
console.log('export:', await js("(function(){var b=[].slice.call(document.querySelectorAll('.uis-btn.primary')).filter(function(x){return x.textContent.indexOf('导出包')>=0})[0];if(!b)return 'no';b.click();return 'ok'})()"))
await sleep(1400)
console.log('run:', await js("(function(){var b=[].slice.call(document.querySelectorAll('.uis-modal button, .uis-modal .uis-btn')).filter(function(x){return x.textContent.trim()==='开始导出'})[0];if(!b)return 'no';b.click();return 'ok'})()"))
let msg = ''
for (let i = 0; i < 70; i++) {
  await sleep(500)
  msg = await js("(function(){var m=document.querySelector('.uis-modal .msg')||document.querySelector('.uis-modal');return m?m.textContent.replace(/\\s+/g,' '):''})()") || ''
  if (/导出成功|导出失败/.test(msg)) break
}
console.log('msg:', msg)
const mt = /导出成功：(.+?)（/.exec(msg)
if (!mt) { ws.close(); process.exit(1) }
const dir = mt[1].trim()

// 打开导出页，点 3 次
await send('Page.navigate', { url: 'file:///' + dir.replace(/\\/g, '/') + '/index.html' })
await sleep(2200)
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 820, deviceScaleFactor: 1, mobile: false })
await sleep(600)
console.log('attrs:', await js("[].slice.call(document.querySelectorAll('[data-link-on]')).map(function(e){return {on:e.getAttribute('data-link-on'),n:e.getAttribute('data-link-n'),mode:e.getAttribute('data-link-mode'),target:e.getAttribute('data-link-target')}})"))
const before = await js("(function(){var s=[].slice.call(document.querySelectorAll('section.uis-page')).filter(function(x){return getComputedStyle(x).display!=='none'})[0];return s?s.getAttribute('data-page'):''})()")
console.log('before page:', before)
await shot('61-v11-nclick-before.png')

const box = await js("(function(){var e=document.querySelector('[data-link-on=\"clicks\"]');if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()")
for (let i = 1; i <= 3; i++) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 })
  await sleep(350)
  const cur = await js("(function(){var s=[].slice.call(document.querySelectorAll('section.uis-page')).filter(function(x){return getComputedStyle(x).display!=='none'})[0];return s?s.getAttribute('data-page'):''})()")
  console.log('click', i, '→ page', cur)
}
await sleep(700)
const after = await js("(function(){var s=[].slice.call(document.querySelectorAll('section.uis-page')).filter(function(x){return getComputedStyle(x).display!=='none'})[0];return s?s.getAttribute('data-page'):''})()")
console.log('after page:', after, 'switched:', after !== before)
await shot('62-v11-nclick-after.png')
ws.close()
process.exit(0)
