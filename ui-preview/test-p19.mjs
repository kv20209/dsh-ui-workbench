import fs from 'node:fs'
import path from 'node:path'

const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const BASE = cookie.url || 'http://127.0.0.1:60661/'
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
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text)
  if (m.method === 'Page.javascriptDialogOpening') { send('Page.handleJavaScriptDialog', { accept: true, promptText: '测试组' }) }
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) return 'ERR:' + r.result.exceptionDetails.text
  return r.result && r.result.result ? r.result.result.value : null
}
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(new URL('./shots/', import.meta.url).pathname.replace(/^\//, ''), name), Buffer.from(r.result.data, 'base64'))
  console.log('saved', name)
}
const clickText = async (sel, txt) => ev(`(() => { const n=Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find(x=>x.textContent.indexOf(${JSON.stringify(txt)})>=0); if(!n) return 'no'; n.click(); return 'ok' })()`)

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: BASE })
await sleep(2600)
await ev(`(() => { Array.from(document.querySelectorAll('button')).forEach(function(n){ if(/继续|知道了/.test(n.textContent||'') && n.offsetParent) n.click() }); return 1 })()`)
await sleep(400)
await ev(`(() => { const n=Array.from(document.querySelectorAll('button')).find(function(b){ return b.textContent.trim()==='UI 工作台' }); if(n) n.click(); return !!n })()`)
await sleep(900)
await clickText('.uis-tab', '图层')
await sleep(500)

// 1) 空组：不选任何元素直接新建组
console.log('empty group', await ev(`(() => { const b=document.querySelector('[data-lay-act="mkgrp"]'); if(!b) return 'no-btn'; b.click(); return 'clicked' })()`))
await sleep(600)
console.log('rows', await ev(`(() => JSON.stringify({ grp: document.querySelectorAll('.uis-lrow.grp').length, names: Array.from(document.querySelectorAll('.uis-lrow.grp')).map(n=>n.textContent.trim().slice(0,20)) }))()`))

// 2) 多选两个元素 → 新建组
await ev(`(() => { const rows=Array.from(document.querySelectorAll('.uis-lrow.el')); rows[0].dispatchEvent(new MouseEvent('click',{bubbles:true})); rows[1].dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true})); return 1 })()`)
await sleep(400)
console.log('msel before', await ev(`document.querySelectorAll('.uis-lrow.el.msel').length`))
console.log('mk group2', await ev(`(() => { const b=document.querySelector('[data-lay-act="mkgrp"]'); b.click(); return 'ok' })()`))
await sleep(700)
console.log('groups', await ev(`(() => JSON.stringify(Array.from(document.querySelectorAll('.uis-lrow.grp')).map(function(n){ return {t:n.textContent.trim().slice(0,24), on:n.classList.contains('on')} })))()`))

// 3) 点组名 → 内嵌输入框改名
console.log('rename', await ev(`(() => { const g=document.querySelector('.uis-lrow.grp'); const nm=g && g.querySelector('.uis-lname'); if(!nm) return 'no-name'; nm.click(); return 'ok' })()`))
await sleep(500)
console.log('ask', await ev(`(() => { const i=document.querySelector('.uis-ask-i'); if(!i) return 'no-input'; i.value='测试组'; i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); return 'typed' })()`))
await sleep(700)
console.log('after rename', await ev(`(() => { const g=document.querySelector('.uis-lrow.grp'); return g ? g.textContent.trim().slice(0,24) : 'none' })()`))
// 4) 单击组行：不应选中成员；行要高亮
console.log('click grp row', await ev(`(() => { const g=document.querySelector('.uis-lrow.grp'); g.click(); return JSON.stringify({on:g.classList.contains('on')}) })()`))
await sleep(400)
console.log('after click', await ev(`(() => JSON.stringify({msel:document.querySelectorAll('.uis-lrow.el.msel').length, grpOn:document.querySelectorAll('.uis-lrow.grp.on').length}))()`))

// 5) 双击组行：全选组内元素（对有成员的组）
await ev(`(() => { const gs=document.querySelectorAll('.uis-lrow.grp'); const g=gs[gs.length-1]; g.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})); return 1 })()`)
await sleep(700)
console.log('after dbl', await ev(`(() => JSON.stringify({msel:document.querySelectorAll('.uis-lrow.el.msel').length, kids:document.querySelectorAll('.uis-lrow.kid').length}))()`))
await shot('60-app-p19-group-ux.png')

// 6) ⇤ 移出组
console.log('detach', await ev(`(() => { const b=document.querySelector('.uis-lrow.kid [data-lay-act="ugroup"]'); if(!b) return 'no-btn'; b.click(); return 'clicked' })()`))
await sleep(700)
console.log('after detach', await ev(`(() => JSON.stringify({kids:document.querySelectorAll('.uis-lrow.kid').length, els:document.querySelectorAll('.uis-lrow.el').length}))()`))

console.log('errs', JSON.stringify(errs.slice(0, 3)))

// 7) 切页再切回：组应仍在
await ev(`(() => { const t=Array.from(document.querySelectorAll('.uis-pagetab')).find(function(n){ return n.classList.contains('add') }); if(t) t.click(); return 1 })()`)
await sleep(1000)
const onPage2 = await ev(`document.querySelectorAll('.uis-lrow.grp').length`)
await ev(`(() => { const t=Array.from(document.querySelectorAll('.uis-pagetab')).find(function(n){ return (n.textContent||'').indexOf('插件版')>=0 }); if(t) t.click(); return 1 })()`)
await sleep(1000)
const back = await ev(`document.querySelectorAll('.uis-lrow.grp').length`)
console.log('switch', JSON.stringify({ onPage2, back }))
console.log('errs2', JSON.stringify(errs.slice(0,3)))
ws.close(); process.exit(0)