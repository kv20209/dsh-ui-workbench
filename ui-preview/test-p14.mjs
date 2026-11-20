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
// select 导出报表 button
console.log('sel', await ev(`(() => { const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el[data-kind="button"]')); const e = els[0]; if(!e) return 'no'; const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 'ok' })()`))
await sleep(700)
// apply fadeIn from library
console.log('apply', await ev(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab')).find(n=>(n.innerText||'').trim()==='动效库'); if(!t) return 'no-tab'; t.click(); return 'ok' })()`))
await sleep(700)
console.log('card', await ev(`(() => { const c = Array.from(document.querySelectorAll('[data-anim]')).find(n=>n.getAttribute('data-anim')==='fadeIn'); if(!c) return 'no-card'; c.click(); return 'ok' })()`))
await sleep(700)
console.log('beforeTrigger', JSON.stringify(await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); return { anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration } })()`)))
console.log('setClick', await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-mini2 .uis-btn, .uis-mini2 div')).find(n=>(n.innerText||'').trim()==='点击时播放'); if(!b) return 'no-btn'; b.click(); return 'ok' })()`))
await sleep(700)
console.log('afterSet', JSON.stringify(await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); const cs = getComputedStyle(e); return { anim: cs.animationName, style: (e.getAttribute('style')||'').slice(0,80) } })()`)))
// 模拟点一遍元素：应重启
console.log('clickEl', await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+5,clientY:r.y+5})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 'ok' })()`))
await sleep(200)
console.log('afterClick', JSON.stringify(await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); return { anim: getComputedStyle(e).animationName, key: e.getAttribute('data-el') } })()`)))
await shot('49-app-p14-click-anim.png')
// export & inspect
console.log('export', await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-btn')).find(n=>(n.innerText||'').trim()==='导出包'); if(!b) return 'no-btn'; b.click(); return 'ok' })()`))
await sleep(1200)
console.log('run', await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-btn.primary, .uis-btn')).find(n=>(n.innerText||'').trim()==='开始导出'); if(!b) return 'no-run'; b.click(); return 'ok' })()`))
await sleep(4000)
console.log('msg', await ev(`(() => { const m = document.querySelector('.uis-mmsg, .uis-mcard .uis-note, .uis-modal'); return (m && m.innerText || '').slice(0,120) })()`))
console.log('errs', JSON.stringify(errs.slice(0, 3)))
ws.close(); process.exit(0)
