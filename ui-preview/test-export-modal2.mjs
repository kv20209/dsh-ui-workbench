import fs from 'node:fs'

const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\/$/, '')
const CDP = 'http://127.0.0.1:9422'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const tabs = await (await fetch(CDP + '/json/list')).json()
const page = tabs.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const waiting = new Map()
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id) } }
await new Promise((r) => (ws.onopen = r))
const send = (method, params) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  fs.writeFileSync('ui-preview/shots/' + name, Buffer.from(r.result.data, 'base64'))
  console.log('saved', name)
}

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: BASE + '/', path: '/', httpOnly: true })

// 1. 清文档
await js(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(3500)
await js(`(function(){var b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='UI 工作台');if(b)b.click();return !!b})()`)
await sleep(2000)

// 2. 新建弹窗
console.log('new modal:', await js(`(function(){var b=[...document.querySelectorAll('button')].find(x=>x.textContent.indexOf('新建弹窗')>=0);if(!b)return 'no-btn';b.click();return 'ok'})()`))
await sleep(1200)

// 3. 预设 -> 支付弹窗
await js(`(function(){var t=[...document.querySelectorAll('*')].find(x=>x.textContent.trim()==='预设'&&x.children.length===0);if(t)t.click();return 'ok'})()`)
await sleep(900)
console.log('add preset:', await js(`(function(){var c=document.querySelector('[data-add="preset:m-pay"]');if(!c)return 'no-card';c.click();return 'ok'})()`))
await sleep(1200)

// 4. 返回页面
console.log('back:', await js(`(function(){var b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='返回页面');if(!b)return 'no-btn';b.click();return 'ok'})()`))
await sleep(1200)

// 5. 选一个元素
console.log('pick el:', await js(`(function(){var es=document.querySelectorAll('.uis-el');if(!es.length)return 'no-el';es[0].click();return es.length})()`))
await sleep(600)

// 6. 点击行为 -> 打开弹窗
console.log('seg:', await js(`(function(){var b=[...document.querySelectorAll('.uis-sect button')].find(x=>x.textContent.trim()==='打开弹窗');if(!b)return 'no-seg';b.click();return 'ok'})()`))
await sleep(600)

// 7. 选目标弹窗
console.log('pick modal:', await js(`(function(){
  var sels=[...document.querySelectorAll('select.uis-sel')];
  if(!sels.length)return 'no-sel';
  var s=sels[sels.length-1];
  if(!s.options.length)return 'no-opt';
  s.value=s.options[0].value;
  s.dispatchEvent(new Event('change',{bubbles:true}));
  return s.options[0].textContent
})()`))
await sleep(500)

// 8. 确认 link 落盘
const linkInfo = await js(`(function(){
  var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');
  var set=null;
  (d.pages||[]).forEach(function(p){(p.els||[]).forEach(function(e){if(e.style&&e.style.link&&e.style.link.mode==='modal')set={page:p.id,el:e.id,target:e.style.link.modal,on:e.style.link.on}}) })
  return set
})()`)
console.log('link in doc:', JSON.stringify(linkInfo))

// 9. 导出
console.log('open export:', await js(`(function(){var b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='导出包');if(!b)return 'no-btn';b.click();return 'ok'})()`))
await sleep(1200)
await shot('52-v11-export-dialog.png')
console.log('run export:', await js(`(function(){var b=[...document.querySelectorAll('button')].find(x=>/开始导出|导出/.test(x.textContent.trim())&&x.offsetParent);if(!b)return 'no-btn';b.click();return b.textContent.trim()})()`))

let msg = ''
for (let i = 0; i < 60; i++) {
  await sleep(500)
  msg = await js(`(function(){var m=document.querySelector('.uis-modal .msg')||document.querySelector('.uis-modal');return m?m.textContent:''})()`) || ''
  if (/导出成功|导出失败/.test(msg)) break
}
console.log('export msg:', msg)
await shot('53-v11-export-done.png')
const mm = /导出成功：(.+?)（/.exec(msg)
if (!mm) { console.log('no dir, stop'); ws.close(); process.exit(1) }
const dir = mm[1]

// 10. 打开导出页
const url = 'file:///' + dir.replace(/\\/g, '/') + '/index.html'
await send('Page.navigate', { url })
await sleep(2000)
console.log('sections:', await js(`(function(){return [...document.querySelectorAll('section.uis-page')].map(function(s){return {page:s.getAttribute('data-page'),modal:s.getAttribute('data-modal'),display:s.style.display}})})()`))
await shot('54-v11-export-page.png')

console.log('btn:', await js(`(function(){var b=document.querySelector('[data-link-mode="modal"]');if(!b)return 'no-btn';b.click();return 'ok'})()`))
await sleep(600)
console.log('after click:', await js(`(function(){var w=document.querySelector('.uis-popwrap');return {wrap:!!w,text:w?w.textContent.slice(0,40):''}})()`))
await shot('55-v11-export-modal-open.png')

await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await sleep(600)
console.log('after esc:', await js(`document.querySelectorAll('.uis-popwrap').length`))
await shot('56-v11-export-modal-closed.png')
ws.close()
