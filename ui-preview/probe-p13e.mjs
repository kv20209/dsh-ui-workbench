import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const target = await (await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })).json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0; const pending = new Map(); const errs = []
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); return } if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception||{}).description||m.params.exceptionDetails.text) })
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __err: (r.exceptionDetails.exception||{}).description || 'err' }; return r.result.value }
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
const openPanel = async () => {
  const r = await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if(!leaf) return 'no-leaf'; (leaf.closest('button') || leaf).click(); return 'clicked' })()`)
  await sleep(2500)
  return r
}
const state = async () => await ev(`(() => ({ uis: !!document.querySelector('.uis'), sel: document.querySelectorAll('.uis-el.is-sel').length, status: (document.querySelector('.uis-status')||{}).innerText||'', heads: Array.from(document.querySelectorAll('.uis-right h4')).map(n=>(n.innerText||'').split('\\n')[0]).slice(0,4) }))()`)
await send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(700)
console.log('open1', await openPanel())
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload'); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(700)
console.log('open2', await openPanel())
console.log('base', JSON.stringify(await state()))
console.log('add-menu', await ev(`(() => { const c = Array.from(document.querySelectorAll('[data-add]')).find(n=>n.getAttribute('data-add')==='preset:menubtn'); if(!c) return 'no-card'; c.click(); return 'ok' })()`))
await sleep(800)
console.log('after-add', JSON.stringify(await state()))
console.log('click-el', await ev(`(() => { const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')); const e = els[els.length-1]; if(!e) return 'no-el'; const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 'ok' })()`))
await sleep(800)
console.log('after-click', JSON.stringify(await state()))
console.log('errs', JSON.stringify(errs.slice(0,3)))
ws.close(); process.exit(0)
