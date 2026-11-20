// 诊断：Ctrl+Shift+] 是否真的改变层叠顺序
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })
const target = await r.json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id)
    pending.delete(m.id)
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)
  }
})
await new Promise((res) => ws.addEventListener('open', res))
const send = (method, params = {}) => new Promise((res, rej) => {
  const mid = ++id
  pending.set(mid, { res, rej })
  ws.send(JSON.stringify({ id: mid, method, params }))
})
await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })

async function ev(expression) {
  const out = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (out.exceptionDetails) throw new Error(JSON.stringify(out.exceptionDetails).slice(0, 400))
  return out.result.value
}

await send('Page.navigate', { url: BASE })
await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true })()`)
await sleep(800)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button')||leaf).click(); return true })()`)
await sleep(2500)

await ev(`(() => { window.__err = null; window.addEventListener('error', (e) => { window.__err = e.message }); return true })()`)

const order = `Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).map((e) => e.getAttribute('data-el'))`
console.log('order before', JSON.stringify(await ev(order)))

// 选中统计卡
await ev(`(() => {
  const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => (e.textContent||'').includes('活跃用户'));
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: r.x + 20, clientY: r.y + 20, button: 0 }));
  window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  return el.getAttribute('data-el');
})()`)
await sleep(400)
console.log('sel', JSON.stringify(await ev(`(document.querySelector('.uis-canvas .uis-el.is-sel')||{}).getAttribute ? document.querySelector('.uis-canvas .uis-el.is-sel').getAttribute('data-el') : null`)))

await ev(`window.dispatchEvent(new KeyboardEvent('keydown',{key:']',ctrlKey:true,shiftKey:true,bubbles:true}))`)
await sleep(500)
console.log('order after', JSON.stringify(await ev(order)))
console.log('err', JSON.stringify(await ev('window.__err')))
console.log('status', JSON.stringify(await ev(`(document.querySelector('.uis-status')||{}).innerText`)))

ws.close()
