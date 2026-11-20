// 诊断 2：改名后 doc/localStorage/渲染 三者状态
import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json()
const ws = new WebSocket(t.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) } })
await new Promise((r) => ws.addEventListener('open', r))
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { ERR: JSON.stringify(r.exceptionDetails).slice(0, 400) }; return r.result.value }

await send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el)=>/^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true })()`)
await sleep(700)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el)=>el.children.length===0 && (el.textContent||'').trim()==='UI 工作台'); (leaf.closest('button')||leaf).click(); return true })()`)
await sleep(1800)
await ev(`(() => { const tt = Array.from(document.querySelectorAll('.uis-tab')).find((x)=>x.textContent.trim()==='图层'); tt.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window})); return true })()`)
await sleep(700)

const idTarget = await ev(`(() => {
  const row = Array.from(document.querySelectorAll('.uis-lrow')).find((r)=>r.querySelector('.uis-lname').textContent.trim()==='统计卡');
  return row.getAttribute('data-lay-ren');
})()`)
console.log('target id', idTarget)

await ev(`(() => { window.prompt = () => '数据卡 A'; return true })()`)
await ev(`(() => {
  const row = Array.from(document.querySelectorAll('.uis-lrow')).find((r)=>r.querySelector('.uis-lname').textContent.trim()==='统计卡');
  row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, view: window }));
  return true;
})()`)
await sleep(1200)
console.log('state', JSON.stringify(await ev(`(() => {
  const raw = localStorage.getItem('dsh-ui-studio:doc:v1');
  const store = raw ? JSON.parse(raw) : null;
  const names = Array.from(document.querySelectorAll('.uis-lrow .uis-lname')).map((n)=>n.textContent);
  return {
    storeName: store ? (store.els.find((e)=>e.id===${JSON.stringify(idTarget)})||{}).name : 'no-store',
    rowNames: names.slice(0,7),
    toast: (document.querySelector('.uis-toast')||{}).innerText,
    htmlLen: document.querySelector('.uis-lscroll').innerHTML.length,
    panels: document.querySelectorAll('.uis-panel').length,
    scrolls: document.querySelectorAll('.uis-lscroll').length,
    tabs: document.querySelectorAll('.uis-tab').length,
    tabOn: Array.from(document.querySelectorAll('.uis-tab.on')).map((t)=>t.textContent.trim()),
    head: (document.querySelector('.uis-rhead')||{}).innerText,
    layerRowsInCanvasDoc: store ? store.els.length : -1,
  };
})()`)))
ws.close()
