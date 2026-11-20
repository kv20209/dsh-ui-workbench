// 诊断：图层页签为什么没切换 / 行没渲染
import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

const r0 = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })
const target = await r0.json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) }
})
await new Promise((r) => ws.addEventListener('open', r))
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) return { ERR: JSON.stringify(r.exceptionDetails).slice(0, 300) }
  return r.result.value
}

await send('Page.navigate', { url: BASE })
await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el)=>/^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true })()`)
await sleep(800)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el)=>el.children.length===0 && (el.textContent||'').trim()==='UI 工作台'); (leaf.closest('button')||leaf).click(); return true })()`)
await sleep(1800)

console.log('tabs', JSON.stringify(await ev(`(() => Array.from(document.querySelectorAll('.uis-tab')).map((t)=>({t:t.textContent.trim(), on:t.classList.contains('on')})))()`)))
console.log('before rows', JSON.stringify(await ev(`(() => ({ rows: document.querySelectorAll('.uis-lrow').length, scroll: (document.querySelector('.uis-lscroll')||{}).innerHTML ? document.querySelector('.uis-lscroll').innerHTML.length : -1 }))()`)))

console.log('click layer', JSON.stringify(await ev(`(() => {
  const t = Array.from(document.querySelectorAll('.uis-tab')).find((x)=>x.textContent.trim()==='图层');
  t.dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true, view:window}));
  return !!t;
})()`)))
await sleep(800)
console.log('after rows', JSON.stringify(await ev(`(() => ({
  on: Array.from(document.querySelectorAll('.uis-tab.on')).map((t)=>t.textContent.trim()),
  rows: document.querySelectorAll('.uis-lrow').length,
  names: Array.from(document.querySelectorAll('.uis-lname')).map((n)=>n.textContent).slice(0,8),
  len: document.querySelector('.uis-lscroll').innerHTML.length,
}))()`)))
ws.close()
