// 诊断：键盘快捷键（Delete/方向键/Ctrl+Z、Ctrl+]）是否被 offsetParent 守卫挡住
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
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) } })
await new Promise((r) => ws.addEventListener('open', r))
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { ERR: JSON.stringify(r.exceptionDetails).slice(0, 300) }; return r.result.value }

await send('Page.navigate', { url: BASE })
await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el)=>/^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true })()`)
await sleep(700)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el)=>el.children.length===0 && (el.textContent||'').trim()==='UI 工作台'); (leaf.closest('button')||leaf).click(); return true })()`)
await sleep(1800)

console.log('root', JSON.stringify(await ev(`(() => {
  const el = document.querySelector('.uis-root') || document.querySelector('.uis-panel');
  return { cls: el && el.className, offsetParent: el && (el.offsetParent ? el.offsetParent.className : null), rects: el && el.getClientRects().length };
})()`)))

// 选中一个元素（点画布上的统计卡）
await ev(`(() => {
  const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e)=>(e.textContent||'').includes('活跃用户'));
  const b = el.getBoundingClientRect();
  window.__pt = { x: Math.round(b.x + 30), y: Math.round(b.y + 20) };
  return window.__pt;
})()`)
const pt = await ev('window.__pt')
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 })
await sleep(500)
const s1 = await ev(`(() => ({ sel: (document.querySelector('.uis-rhead')||{}).innerText, x: (document.querySelector('.uis-xrow')||{}).innerText }))()`)
console.log('selected', JSON.stringify(s1))

const order = async () => ev(`(() => Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).map((e)=>e.getAttribute('data-el')))()`)
const before = await order()
await ev(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: ']', ctrlKey: true, bubbles: true })); return true })()`)
await sleep(500)
const after = await order()
const selId = await ev(`(() => (document.querySelector('.uis-rhead .tag')||{}).innerText)`)
console.log('order lens', before.length, after.length, 'idx before', before.indexOf(before[3]), 'selTag', selId)
const idxB = before.findIndex((v, i) => after[i] !== v)
console.log('first diff at', idxB, JSON.stringify({ before: before.slice(0, 6), after: after.slice(0, 6) }))
const status = await ev(`(() => (document.querySelector('.uis-status')||{}).innerText.split('\\n')[0])()`)
console.log('status', JSON.stringify(status))
ws.close()
