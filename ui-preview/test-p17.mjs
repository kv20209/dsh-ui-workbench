import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { await fetch('http://127.0.0.1:9422/json/close/' + t.id) }
const target = await (await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })).json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0; const pending = new Map(); const errs = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); return } if (m.method === 'Runtime.exceptionThrown') errs.push(((m.params.exceptionDetails.exception || {}).description) || m.params.exceptionDetails.text) })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: (r.exceptionDetails.exception || {}).description }; return r.result.value }
const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(HERE, 'shots', n), Buffer.from(r.data, 'base64')); console.log('saved', n) }

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(500)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2500)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload'); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(500)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2500)

// 切到「图层」页签
await ev(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab')).find(n=>(n.innerText||'').trim()==='图层'); if(t) t.click(); return 1 })()`)
await sleep(700)
const rows = `(() => { const r = Array.from(document.querySelectorAll('.uis-lrow')); return { n: r.length, grp: r.filter(x=>x.getAttribute('data-lay-grp')).length, tri: r.filter(x=>x.querySelector('.uis-ltri')).length } })()`
console.log('rows0', JSON.stringify(await ev(rows)))

// Shift 多选 3 个元素行
console.log('msel', await ev(`(() => { const r = Array.from(document.querySelectorAll('.uis-lrow.el[data-lay-el]')).slice(0,3); r[0].dispatchEvent(new MouseEvent('click',{bubbles:true})); r[1].dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true})); r[2].dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true})); return r.length })()`))
await sleep(600)
console.log('afterMsel', JSON.stringify(await ev(`(() => ({ msel: document.querySelectorAll('.uis-lrow.msel').length, mkgrp: !!Array.from(document.querySelectorAll('.uis-laybar button')).find(b=>(b.innerText||'').includes('新建组') && !b.disabled) }))()`)))
// 新建组
console.log('mkgrp', await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-laybar button')).find(n=>(n.innerText||'').includes('新建组')); if(!b) return 'no'; b.click(); return 'ok' })()`))
await sleep(800)
console.log('afterGrp', JSON.stringify(await ev(`(() => { const g = document.querySelector('.uis-lrow.grp'); return { grp: !!g, name: g && (g.querySelector('.uis-lname')||{}).textContent, cnt: g && (g.querySelector('.uis-lcnt')||{}).textContent, tri: g && (g.querySelector('.uis-ltri')||{}).textContent, kids: document.querySelectorAll('.uis-lrow.kid').length } })()`)))
// 折叠 / 展开
console.log('collapse', await ev(`(() => { const t = document.querySelector('.uis-lrow.grp .uis-ltri'); if(!t) return 'no'; t.click(); return 'ok' })()`))
await sleep(600)
console.log('collapsed', JSON.stringify(await ev(`(() => ({ grp: !!document.querySelector('.uis-lrow.grp'), kids: document.querySelectorAll('.uis-lrow.kid').length, tri: (document.querySelector('.uis-lrow.grp .uis-ltri')||{}).textContent }))()`)))
console.log('expand', await ev(`(() => { const t = document.querySelector('.uis-lrow.grp .uis-ltri'); if(!t) return 'no'; t.click(); return 'ok' })()`))
await sleep(600)
console.log('expanded', JSON.stringify(await ev(`(() => ({ kids: document.querySelectorAll('.uis-lrow.kid').length, tri: (document.querySelector('.uis-lrow.grp .uis-ltri')||{}).textContent }))()`)))
// 点组行 → 全选
console.log('grpSel', await ev(`(() => { const g = document.querySelector('.uis-lrow.grp'); if(!g) return 'no'; g.click(); return 'ok' })()`))
await sleep(600)
console.log('afterGrpSel', JSON.stringify(await ev(`(() => ({ msel: document.querySelectorAll('.uis-lrow.msel').length, status: (document.querySelector('.uis-status')||{}).textContent }))()`)))
await shot('56-app-p17-layer-groups.png')
// 拖一个组外元素进组（合成 DnD）
console.log('dragIn', await ev(`(() => { const g = document.querySelector('.uis-lrow.grp'); const src = Array.from(document.querySelectorAll('.uis-lrow.el[data-lay-el]')).find(x=>!x.classList.contains('kid')); if(!g||!src) return 'no'; const store = new DataTransfer(); src.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:store})); g.dispatchEvent(new DragEvent('dragenter',{bubbles:true,dataTransfer:store})); g.dispatchEvent(new DragEvent('dragover',{bubbles:true,dataTransfer:store})); g.dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:store,clientX:100,clientY:g.getBoundingClientRect().top+5})); return 'ok' })()`))
await sleep(800)
console.log('afterDragIn', JSON.stringify(await ev(`(() => { const g = document.querySelector('.uis-lrow.grp'); return { cnt: g && (g.querySelector('.uis-lcnt')||{}).textContent, kids: document.querySelectorAll('.uis-lrow.kid').length } })()`)))
// 删组 → 元素释放
console.log('delGrp', await ev(`(() => { const x = document.querySelector('.uis-lrow.grp .uis-lgx'); if(!x) return 'no'; x.click(); return 'ok' })()`))
await sleep(700)
console.log('afterDel', JSON.stringify(await ev(`(() => ({ grp: !!document.querySelector('.uis-lrow.grp'), rows: document.querySelectorAll('.uis-lrow.el').length, kids: document.querySelectorAll('.uis-lrow.kid').length }))()`)))
// 元素拖到元素上 = 绑定
console.log('bind', await ev(`(() => { const rows = Array.from(document.querySelectorAll('.uis-lrow.el[data-lay-el]')); const a = rows[0], b = rows[1]; if(!a||!b) return 'no'; const rb = b.getBoundingClientRect(); const store = new DataTransfer(); a.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:store})); b.dispatchEvent(new DragEvent('dragover',{bubbles:true,dataTransfer:store})); b.dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:store,clientX:rb.left+20,clientY:rb.top+rb.height/2})); return 'ok' })()`))
await sleep(900)
console.log('afterBind', JSON.stringify(await ev(`(() => { const rows = Array.from(document.querySelectorAll('.uis-lrow.el[data-lay-el]')); return { rows: rows.length, names: rows.slice(0,3).map(function(x){ return (x.querySelector('.uis-lname')||{}).textContent }), status: (document.querySelector('.uis-status')||{}).textContent } })()`)))
console.log('errs', JSON.stringify(errs.slice(0, 3)))
ws.close(); process.exit(0)
