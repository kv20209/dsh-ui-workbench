import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\/$/, '')
const targets = await (await fetch('http://127.0.0.1:9422/json/list')).json()
let t = targets.find(x => x.type === 'page')
if (!t) { const r = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' }); t = await r.json() }
const ws = new WebSocket(t.webSocketDebuggerUrl)
await new Promise(r => ws.addEventListener('open', r))
let id = 0; const pend = new Map()
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
const send = (method, params) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const evalJs = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value
await send('Page.enable'); await send('Runtime.enable')
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || BASE + '/', path: '/', httpOnly: true })
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await new Promise(r => setTimeout(r, 4500))
await evalJs(`window.__err=[];window.addEventListener('error',e=>window.__err.push(String(e.message)));`)
console.log('open', await evalJs(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='UI 工作台');if(!b)return 'no';b.click();return 'ok'})()`))
await new Promise(r => setTimeout(r, 2000))
console.log('tab', await evalJs(`(()=>{const b=[...document.querySelectorAll('*')].find(x=>x.children.length===0&&x.textContent.trim()==='预设');if(!b)return 'no';b.click();return 'ok'})()`))
await new Promise(r => setTimeout(r, 1200))
console.log('cards', await evalJs(`document.querySelectorAll('[data-add^="preset:"]').length`))
const out = await evalJs(`(()=>{
  const c=[...document.querySelectorAll('[data-add^="preset:"]')].find(x=>x.textContent.includes('数据看板'));
  if(!c) return {err:'no-card'};
  const before=document.querySelectorAll('.uis-el').length;
  c.click();
  return new Promise(res=>setTimeout(()=>{
    const txt=document.body.innerText;
    res({before, after:document.querySelectorAll('.uis-el').length,
      toast:(txt.match(/已放入[^\\n]*|预设失败[^\\n]*/)||[''])[0],
      errs:window.__err.slice(0,3)});
  },900));
})()`)
console.log('click result', out)
ws.close()
