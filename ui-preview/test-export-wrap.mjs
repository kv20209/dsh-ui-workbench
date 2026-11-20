import fs from 'node:fs'
const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
const page = list.find((x) => x.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const waiters = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id) }
})
const send = (method, params = {}) => new Promise((res) => { const i = ++id; waiters.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400))
  return r.result && r.result.result ? r.result.result.value : undefined
}

await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || BASE + '/', path: '/', httpOnly: true })
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })

await evalJs(`(function(){var t=document.querySelector('.uis-pagetab');if(t)t.click();return 'ok'})()`)
await sleep(900)
const clicked = await evalJs(`(function(){var b=[...document.querySelectorAll('.uis-btn')].find(e=>e.textContent.trim()==='导出包');if(!b)return 'no-btn';b.click();return 'ok'})()`)
console.log('export click:', clicked)
await sleep(1200)
const btns = await evalJs(`(function(){return [...document.querySelectorAll('.uis-btn,.uis-dlg button')].map(function(b){return b.textContent.trim()}).slice(0,20)})()`)
console.log('btns:', JSON.stringify(btns))
const dlgBtn = await evalJs(`(function(){var b=[...document.querySelectorAll('.uis-btn,.uis-dlg button')].find(function(x){return x.textContent.trim()==='导出'||x.textContent.trim()==='开始导出'||x.textContent.trim()==='确定'});if(!b)return 'no';b.click();return b.textContent.trim()})()`)
console.log('dlg confirm:', dlgBtn)
await sleep(3500)
const dlg = await evalJs(`(function(){var t=document.body.innerText;var i=t.indexOf('导出');return t.slice(i,i+200)})()`)
console.log('body:', dlg && dlg.slice(0, 120))

const file = 'C:\\Users\\Administrator\\Desktop\\dsh-ui-studio-导出\\index.html'
console.log('file exists:', fs.existsSync(file))
if (fs.existsSync(file)) {
  const html = fs.readFileSync(file, 'utf8')
  console.log('size:', html.length)
  console.log('has text:', html.includes('第一行文字'))
  console.log('pre-wrap:', html.includes('white-space:pre-wrap'))
  const i = html.indexOf('第一行文字')
  console.log('snippet:', JSON.stringify(html.slice(i - 120, i + 80)))
}
ws.close()
