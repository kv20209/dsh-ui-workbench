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
await sleep(600)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2500)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload'); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(600)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2500)
console.log('palette', JSON.stringify(await ev(`(() => ({ total: document.querySelectorAll('[data-add]').length, shapes: Array.from(document.querySelectorAll('[data-add^="shape:"]')).map(n => n.getAttribute('data-add').slice(6)) }))()`)))
console.log('addRound', JSON.stringify(await ev(`(() => { const b = document.querySelector('[data-add="shape:round"]'); b.click(); return 1 })()`)))
await sleep(600)
console.log('roundStyle', JSON.stringify(await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return { br: cs.borderRadius, w: r.width, h: r.height } })()`)))
console.log('addSquare', JSON.stringify(await ev(`(() => { document.querySelector('[data-add="shape:square"]').click(); return 1 })()`)))
await sleep(600)
console.log('squareStyle', JSON.stringify(await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); const cs = getComputedStyle(e); return { br: cs.borderRadius, clip: cs.clipPath } })()`)))
console.log('addPoly', JSON.stringify(await ev(`(() => { document.querySelector('[data-add="shape:poly"]').click(); return 1 })()`)))
await sleep(600)
console.log('polyStyle', JSON.stringify(await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); const cs = getComputedStyle(e); const segs = Array.from(document.querySelectorAll('.uis-mini5 > *')).map(n => (n.textContent||'').trim()); return { clip: cs.clipPath.slice(0, 70), segs: segs, sidesShown: (document.querySelector('.uis-right')||{}).innerText.indexOf('边数') >= 0 } })()`)))
// select a button to inspect link section tidy
console.log('selBtn', JSON.stringify(await ev(`(() => { const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el[data-kind="button"]')); const e = els[0]; const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 1 })()`)))
await sleep(700)
console.log('linkPanel', JSON.stringify(await ev(`(() => { const rb = document.querySelector('.uis-right'); const sects = Array.from(rb.querySelectorAll('.uis-sect')); const t = sects.find(s => { const h = s.querySelector('h4'); return h && (h.textContent||'').indexOf('点击跳转') === 0 }); if (!t) return 'no'; rb.scrollTop = Math.max(0, t.offsetTop - 240); const btns = Array.from(t.querySelectorAll('.uis-mini4 > *, .uis-mini2 > *')).map(n => ({ txt: (n.textContent||'').trim(), h: n.getBoundingClientRect().height })); return JSON.stringify(btns) })()`)))
await sleep(400)
console.log('grpSect', JSON.stringify(await ev(`(() => { const rb = document.querySelector('.uis-right'); return (rb.innerText||'').indexOf('解绑（拆回单个元素）') >= 0 ? 'still-there' : 'removed' })()`)))
await shot('51-app-p15-shapes-link.png')
console.log('errs', JSON.stringify(errs.slice(0, 2)))
ws.close(); process.exit(0)
