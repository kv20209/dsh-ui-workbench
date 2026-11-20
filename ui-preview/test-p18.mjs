import fs from 'node:fs'
import path from 'node:path'

const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const BASE = cookie.url || 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { try { await fetch('http://127.0.0.1:9422/json/close/' + t.id) } catch (e) {} }
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0
const pend = new Map()
const errs = []
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception || {}).description)
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) return 'ERR:' + r.result.exceptionDetails.text
  return r.result && r.result.result ? r.result.result.value : null
}
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' })
  const out = path.join(new URL('./shots/', import.meta.url).pathname.replace(/^\//, ''), name)
  fs.writeFileSync(out, Buffer.from(r.result.data, 'base64'))
  console.log('saved', name)
}
const click = async (sel) => ev(`(() => { const n=document.querySelector(${JSON.stringify(sel)}); if(!n) return 'no'; n.click(); return 'ok' })()`)
const clickText = async (sel, txt) => ev(`(() => { const n=Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find(x=>x.textContent.indexOf(${JSON.stringify(txt)})>=0); if(!n) return 'no'; n.click(); return 'ok' })()`)

await send('Runtime.enable')
await send('Page.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1180, height: 760, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await ev(`localStorage.clear(); 1`)
await send('Page.navigate', { url: BASE })
await sleep(2600)
await ev(`(() => { Array.from(document.querySelectorAll('button,div')).forEach(function(n){ if(/继续|知道了/.test(n.textContent||'') && n.offsetParent) n.click() }); return 1 })()`)
await sleep(500)
await ev(`(() => { const n=Array.from(document.querySelectorAll('button')).find(function(b){ return b.textContent.trim()==='UI 工作台' }); if(n) n.click(); return !!n })()`)
await sleep(900)

// 1) 大画布 + 滚动
console.log('web preset', await clickText('.uis-pill,.uis-pills > *', 'Web 1440'))
await sleep(700)
console.log('scroll', await ev(`(() => { const w=document.querySelector('.uis-canvaswrap'); if(!w) return 'no-wrap'; const c=document.querySelector('.uis-canvas'); return JSON.stringify({cw:w.clientWidth, ch:w.clientHeight, sw:w.scrollWidth, sh:w.scrollHeight, canvas:c?[c.offsetWidth,c.offsetHeight]:null, scrollableH: w.scrollHeight>w.clientHeight+2, scrollableW: w.scrollWidth>w.clientWidth+2}) })()`))
console.log('scrolled', await ev(`(() => { const w=document.querySelector('.uis-canvaswrap'); w.scrollTop=200; w.scrollLeft=120; return JSON.stringify({t:w.scrollTop,l:w.scrollLeft}) })()`))
await shot('57-app-p18-scroll.png')

// 2) 生成页签
console.log('gen tab', await clickText('.uis-tab', '生成'))
await sleep(400)
console.log('gen panel', await ev(`(() => { const t=document.querySelector('[data-gen-prompt]'); if(!t) return 'no'; t.value='数据看板，顶部搜索栏，三张统计卡，一个表格，右下导出按钮'; return JSON.stringify({ta:true,chips:Array.from(document.querySelectorAll('[data-gen]')).map(function(x){return x.textContent})}) })()`))
await sleep(300)
console.log('gen run', await clickText('[data-gen]', '生成'))
await sleep(900)
console.log('after gen', await ev(`(() => { const d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); return JSON.stringify({els:(d.els||[]).length, names:(d.els||[]).map(function(e){return e.name}).slice(-6)}) })()`))
await shot('58-app-p18-generated.png')

// 3) 创建新画布
console.log('gen create skip', 'single-button')
await sleep(900)
console.log('after create', await ev(`(() => { const d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); return JSON.stringify({pages:(d.pages||[]).length, pageName:d.pageName, els:(d.els||[]).length, tabs:Array.from(document.querySelectorAll('.uis-pagetab')).map(function(x){return x.textContent.trim()})}) })()`))
await shot('59-app-p18-newpage.png')

// 4) 菜单按钮边框透明
await send('Page.navigate', { url: BASE })
await sleep(2500)
await ev(`(() => { const n=Array.from(document.querySelectorAll('button')).find(function(b){ return b.textContent.trim()==='UI 工作台' }); if(n) n.click(); return !!n })()`)
await sleep(800)
console.log('add menu', await clickText('[data-add]', '菜单按钮'))
await sleep(700)
console.log('menu kids', await ev(`(() => { const g=Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find(function(e){ return e.getAttribute('data-kind')==='group' && e.textContent.indexOf('菜单按钮')<0 }); const d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); const grp=(d.els||[]).find(function(e){return e.kind==='group'&&e.props&&e.props.kids&&e.props.kids.length===4}); if(!grp) return 'no-grp'; const bg=grp.props.kids[0]; return JSON.stringify({fill:bg.style&&bg.style.fillMode, bg:bg.style&&bg.style.bg, lineColor:grp.props.kids[1].style.bg}) })()`))

console.log('errs', JSON.stringify(errs.slice(0, 4)))
ws.close()
process.exit(0)
