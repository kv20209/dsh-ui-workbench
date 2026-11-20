import fs from 'node:fs'
import path from 'node:path'

const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\/$/, '')
const CDP = 'http://127.0.0.1:9422'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const OUT = 'ui-preview/shots'

const tabs = await (await fetch(CDP + '/json/list')).json()
const target = tabs.find((t) => t.type === 'page')
const ws = new WebSocket(target.webSocketDebuggerUrl)
let id = 0
const waiting = new Map()
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id) }
}
await new Promise((r) => (ws.onopen = r))
const send = (method, params) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  if (r.result && r.result.exceptionDetails) return { __err: r.result.exceptionDetails.text || 'eval error' }
  return r.result?.result?.value
}
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  fs.writeFileSync(path.join(OUT, name), Buffer.from(r.result.data, 'base64'))
  console.log('shot', name)
}

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || BASE + '/', path: '/', httpOnly: true })

// 1) 清空文档并存一个带「打开弹窗」按钮的页 + 一个支付弹窗
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(2500)
await evalJs(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload')
await sleep(3000)

await evalJs(`(function(){var b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='UI 工作台');if(b)b.click()})()`)
await sleep(1800)

// 用预设建弹窗：先「＋ 新建弹窗」，再点「支付弹窗」
await evalJs(`(function(){var d=[...document.querySelectorAll('.uis-pagetab.add')].find(x=>x.textContent.includes('新建弹窗'));if(d)d.click()})()`)
await sleep(800)
await evalJs(`(function(){var t=[...document.querySelectorAll('*')].find(x=>x.textContent.trim()==='预设'&&x.children.length===0);if(t)t.click()})()`)
await sleep(700)
await evalJs(`(function(){var c=document.querySelector('[data-add="preset:m-pay"]');if(c)c.click()})()`)
await sleep(900)

// 2) 直接改 localStorage：给首页一个按钮绑「打开弹窗」
const patched = await evalJs(`(function(){
  var KEY='dsh-ui-studio:doc:v1';
  var doc=JSON.parse(localStorage.getItem(KEY));
  var pages=doc.pages||[];
  var modal=pages.filter(function(p){return p.modal})[0];
  if(!modal) return {err:'no-modal'};
  var page=pages.filter(function(p){return !p.modal})[0];
  var src=(page.id===doc.pageId?doc.els:page.els)||[];
  var btn=src.filter(function(e){return e.kind==='button'})[0];
  if(!btn){
    btn={id:'el-t-'+Date.now().toString(36),kind:'button',name:'打开支付弹窗',x:640,y:560,w:160,h:40,style:{},props:{text:'打开支付弹窗'}};
    src.push(btn);
  }
  btn.style=btn.style||{};
  btn.style.link={mode:'modal',modal:modal.id,on:'click'};
  if(page.id===doc.pageId){doc.els=src} else {page.els=src}
  localStorage.setItem(KEY,JSON.stringify(doc));
  return {ok:true,modalId:modal.id,btn:btn.name||btn.props.text,page:page.name};
})()`)
console.log('patch doc:', patched)
await send('Page.reload')
await sleep(3000)
await evalJs(`(function(){var b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='UI 工作台');if(b)b.click()})()`)
await sleep(1800)

// 3) 导出
await evalJs(`(function(){var b=[...document.querySelectorAll('div')].find(x=>x.textContent.trim()==='导出包');if(b)b.click()})()`)
await sleep(900)
await shot('52-v11-export-dialog.png')
await evalJs(`(function(){var b=[...document.querySelectorAll('*')].find(x=>x.textContent.trim()==='开始导出'&&x.children.length===0);if(b)b.click()})()`)
let msg = ''
for (let i = 0; i < 40; i++) {
  await sleep(700)
  msg = await evalJs(`(function(){var m=document.querySelector('.uis-modal .msg');return m?m.textContent:''})()`)
  if (msg && /导出(成功|失败)/.test(msg)) break
}
console.log('export msg:', msg)
await shot('53-v11-export-done.png')

const m = /导出成功：(.+?)（/.exec(msg || '')
if (!m) { console.log('no dir, stop'); ws.close(); process.exit(0) }
const dir = m[1].trim()
const file = path.join(dir, 'index.html')
console.log('export dir:', dir, 'exists:', fs.existsSync(file))

// 4) 打开导出页，点按钮弹窗
await send('Page.navigate', { url: 'file:///' + file.replace(/\\/g, '/') })
await sleep(2500)
const before = await evalJs(`(function(){
  var n=document.querySelector('[data-link-mode="modal"]');
  return {found:!!n, target:n?n.getAttribute('data-link-target'):'', overlays:document.querySelectorAll('.uis-popwrap').length}
})()`)
console.log('export page probe:', before)
await shot('54-v11-export-page.png')

await evalJs(`(function(){var n=document.querySelector('[data-link-mode="modal"]');if(n)n.click()})()`)
await sleep(700)
const opened = await evalJs(`(function(){
  var w=document.querySelector('.uis-popwrap');var x=document.querySelector('.uis-popx');
  return {wrap:!!w, x:!!x, text:w?w.innerText.replace(/\\s+/g,' ').slice(0,80):''}
})()`)
console.log('after click:', opened)
await shot('55-v11-export-modal-open.png')

// Esc 关闭
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await sleep(500)
const closed = await evalJs(`(function(){return {wrap:document.querySelectorAll('.uis-popwrap').length}})()`)
console.log('after esc:', closed)
await shot('56-v11-export-modal-closed.png')
ws.close()
