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

// 选中「导出报表」按钮
console.log('sel', await ev(`(() => { const e = document.querySelector('.uis-canvas > .uis-el[data-kind="button"]'); if(!e) return 'no'; const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 'ok' })()`))
await sleep(600)
// 应用「淡入」
await ev(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab')).find(n=>(n.innerText||'').trim()==='动效库'); if(t) t.click(); return 1 })()`)
await sleep(700)
console.log('card', await ev(`(() => { const c = Array.from(document.querySelectorAll('[data-anim]')).find(n=>n.getAttribute('data-anim')==='fadeIn'); if(!c) return 'no-card'; c.click(); return 'ok' })()`))
await sleep(800)

const tg = `(() => { const btns = Array.from(document.querySelectorAll('.uis-tgl')); return { n: btns.length, labels: btns.map(b=>(b.innerText||'').trim()), on: btns.map(b=>b.classList.contains('on')) } })()`
const anim = `(() => { const e = document.querySelector('.uis-el.is-sel'); const cs = getComputedStyle(e); return { name: cs.animationName, dur: cs.animationDuration, iter: cs.animationIterationCount } })()`

console.log('t0', JSON.stringify(await ev(tg)))
console.log('anim0', JSON.stringify(await ev(anim)))
// 点「点击时播放」→ 两个都开
console.log('clickTgl', await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-tgl')).find(n=>(n.innerText||'').trim()==='点击时播放'); if(!b) return 'no'; b.click(); return 'ok' })()`))
await sleep(700)
console.log('t1', JSON.stringify(await ev(tg)))
console.log('anim1', JSON.stringify(await ev(anim)))
// 截图：两个都开的状态
console.log('scroll', await ev(`(() => { const s=Array.from(document.querySelectorAll('.uis-sect')).find(x=>((x.querySelector('h4')||{}).textContent||'').indexOf('动效')===0); if(!s) return 'no-sect'; let p=s.parentElement; while(p && p.scrollHeight<=p.clientHeight+4) p=p.parentElement; if(!p) return 'no-scroll'; const r=s.getBoundingClientRect(), pr=p.getBoundingClientRect(); p.scrollTop += (r.top-pr.top)-60; return 'ok:'+Math.round(p.scrollTop) })()`))
await ev(`(() => { document.querySelectorAll('div').forEach(function(d){ var s=getComputedStyle(d); if(s.position==='fixed' && Number(s.zIndex)>=10){ var r=d.getBoundingClientRect(); if(r.left>innerWidth-420 && r.top>innerHeight-420) d.style.display='none' } }); return 1 })()`)
await sleep(400)
await shot('54-app-p16-both-triggers.png')
// 关掉「进入时播放」→ 只剩点击
console.log('offEnter', await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-tgl')).find(n=>(n.innerText||'').trim()==='进入时播放'); if(!b) return 'no'; b.click(); return 'ok' })()`))
await sleep(700)
console.log('t2', JSON.stringify(await ev(tg)))
console.log('anim2', JSON.stringify(await ev(anim)))
// 点元素 → 应播
await ev(`(() => { const e = document.querySelector('.uis-el.is-sel'); const r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:r.x+6,clientY:r.y+6})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 1 })()`)
await sleep(150)
console.log('anim3', JSON.stringify(await ev(anim)))
console.log('t3', JSON.stringify(await ev(tg)))
console.log('scroll', await ev(`(() => { const s=Array.from(document.querySelectorAll('.uis-sect')).find(x=>((x.querySelector('h4')||{}).textContent||'').indexOf('动效')===0); if(!s) return 'no-sect'; let p=s.parentElement; while(p && p.scrollHeight<=p.clientHeight+4) p=p.parentElement; if(!p) return 'no-scroll'; const r=s.getBoundingClientRect(), pr=p.getBoundingClientRect(); p.scrollTop += (r.top-pr.top)-60; return 'ok:'+p.className+':'+Math.round(p.scrollTop) })()`))
await ev(`(() => { document.querySelectorAll('div').forEach(function(d){ var s=getComputedStyle(d); if(s.position==='fixed' && Number(s.zIndex)>=10){ var r=d.getBoundingClientRect(); if(r.left>innerWidth-420 && r.top>innerHeight-420) d.style.display='none' } }); return 1 })()`)
await sleep(500)
await shot('55-app-p16-click-only.png')
// 试图两个都关 → 应被拦
console.log('tryOffClick', await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-tgl')).find(n=>(n.innerText||'').trim()==='点击时播放'); if(!b) return 'no'; b.click(); return 'ok' })()`))
await sleep(600)
console.log('t4', JSON.stringify(await ev(tg)))
console.log('errs', JSON.stringify(errs.slice(0, 3)))
ws.close(); process.exit(0)
