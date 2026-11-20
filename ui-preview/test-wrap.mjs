import fs from 'node:fs'
const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function cdp() {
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
  return { send, evalJs, ws }
}

const { send, evalJs, ws } = await cdp()
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || BASE + '/', path: '/', httpOnly: true })
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(3000)

await evalJs("localStorage.removeItem('dsh-ui-studio:doc:v1')")
await send('Page.reload')
await sleep(3000)

// 打开 UI 工作台
await evalJs(`(function(){var b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='UI 工作台');if(b){b.click();return 'ok'}return 'no-btn'})()`)
await sleep(1200)

// 左栏「文字」加入画布
const added = await evalJs(`(function(){var b=document.querySelector('.uis-comp[data-add="text"]');if(!b)return 'no-palette';b.click();return 'ok'})()`)
await sleep(700)

// 取最后一个文字元素的屏幕坐标
const rect = await evalJs(`(function(){var els=[...document.querySelectorAll('.uis-el[data-el]')];var e=els[els.length-1];if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()`)
console.log('added:', added, 'rect:', rect)

// 双击进入编辑
if (rect) {
  const { x, y } = rect
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 2 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 2 })
  await sleep(500)
}

const tag = await evalJs(`(function(){var t=document.querySelector('.uis-edit');return t?t.tagName:'none'})()`)
console.log('editor tag:', tag)

// 输入两行文字（insertText 支持换行）
await evalJs(`(function(){var t=document.querySelector('.uis-edit');if(!t)return 'no';t.focus();t.select();return 'ok'})()`)
await send('Input.insertText', { text: '第一行文字\n第二行文字' })
await sleep(300)
const editing = await evalJs(`(function(){var t=document.querySelector('.uis-edit');return t?t.value:''})()`)
console.log('editing value:', JSON.stringify(editing))

// 用 blur 提交（点击空白在缩放画布上不稳定）
await evalJs(`(function(){var t=document.querySelector('.uis-edit');if(t){t.blur();return 'ok'}return 'no'})()`)
await sleep(1200)

const result = await evalJs(`(function(){
  var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');
  var hit=(d.els||[]).filter(function(e){return e.props && typeof e.props.text==='string' && e.props.text.indexOf(String.fromCharCode(10))>=0});
  var node=hit[0]?document.querySelector('.uis-el[data-el="'+hit[0].id+'"]'):null;
  var t=node?node.querySelector('.e-text'):null;
  var cs=t?getComputedStyle(t):null;
  return {
    found:hit.length,
    text:hit[0]?hit[0].props.text:'',
    h:hit[0]?hit[0].h:0,
    ws:cs?cs.whiteSpace:'',
    client:t?t.clientHeight:0,
    scroll:t?t.scrollHeight:0,
    lines:t?Math.round(t.clientHeight/(parseFloat(cs.lineHeight)||1)):0
  }
})()`)
const dump = await evalJs(`(function(){
  var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');
  return { keys:Object.keys(d), n:(d.els||[]).length, texts:(d.els||[]).map(function(e){return {id:e.id,kind:e.kind,h:e.h,t:(e.props&&e.props.text)||''}}) }
})()`)
console.log('dump:', JSON.stringify(dump))
console.log('result:', JSON.stringify(result, null, 1))

await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync('ui-preview/shots/57-v11-text-wrap.png', Buffer.from(r.result.data, 'base64'))
})
console.log('saved 57-v11-text-wrap.png')
ws.close()
