import fs from 'node:fs'
import http from 'node:http'

const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\/$/, '')
const CDP = 'http://127.0.0.1:9422'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const tabs = await (await fetch(CDP + '/json/list')).json()
const page = tabs.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const waiting = new Map()
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id) }
}
await new Promise((r) => (ws.onopen = r))
const send = (method, params) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || BASE + '/', path: '/', httpOnly: true })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(3500)

// 打开工作台
await evalJs(`(function(){var b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='UI 工作台');if(b){b.click();return 'ok'}return 'no'})()`)
await sleep(2000)
// 预设页签
await evalJs(`(function(){var t=[...document.querySelectorAll('*')].find(x=>x.textContent.trim()==='预设'&&x.children.length===0);if(t){t.click();return 'ok'}return 'no'})()`)
await sleep(900)

const scrollBottom = `(function(){
  var cards=document.querySelectorAll('.uis-pcard');
  if(!cards.length) return 'no-card';
  var p=cards[cards.length-1];
  while(p && p!==document.body && !(p.scrollHeight>p.clientHeight+8)) p=p.parentElement;
  if(!p||p===document.body) return 'no-scroll';
  p.scrollTop=p.scrollHeight;
  return 'ok'
})()`
console.log('scroll', await evalJs(scrollBottom))
await sleep(500)

const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
fs.writeFileSync('ui-preview/shots/48b-v11-presets-bottom.png', Buffer.from(shot.result.data, 'base64'))
console.log('saved 48b; cards', await evalJs(`document.querySelectorAll('.uis-pcard').length`))
ws.close()
