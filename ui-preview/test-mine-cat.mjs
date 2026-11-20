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
    if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300))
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
await sleep(3200)
await evalJs("localStorage.removeItem('dsh-ui-studio:doc:v1')")
await send('Page.reload')
await sleep(3200)
await evalJs(`(function(){var b=[...document.querySelectorAll('button,div,span')].find(e=>e.textContent.trim()==='UI 工作台');if(b){b.click();return 'ok'}return 'no-btn'})()`)
await sleep(1200)

// 放两个文字元素
for (let i = 0; i < 2; i++) {
  await evalJs(`document.querySelector('.uis-comp[data-add="text"]').click()`)
  await sleep(350)
}
const els0 = await evalJs(`document.querySelectorAll('.uis-el').length`)

// 真鼠标：点第一个元素，再 Shift 点第二个
async function clickEl(idx, mods = 0) {
  const rect = await evalJs(`(function(){var a=[...document.querySelectorAll('.uis-el')];var e=a[${idx}];if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
  if (!rect) throw new Error('no el ' + idx)
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x: Math.round(rect.x), y: Math.round(rect.y), button: 'left', clickCount: 1, modifiers: mods })
  }
  await sleep(350)
}
await clickEl(0)
await clickEl(1, 8) // shift
const multi = await evalJs(`(function(){var b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='绑定成一个整体');return {sel: document.querySelectorAll('.uis-sel').length, hasBind: !!b}})()`)
console.log('after shift select:', { els0, ...multi })

// 绑定
await evalJs(`(function(){var b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='绑定成一个整体');if(b){b.click();return 'ok'}return 'no-btn'})()`)
await sleep(800)
const grouped = await evalJs(`(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var g=(d.els||[]).filter(function(e){return e.kind==='group'});return {groups:g.length, kids:g[0]&&g[0].props&&g[0].props.kids?g[0].props.kids.length:0}})()`)
console.log('grouped:', grouped)

// 存为类目
await evalJs(`document.querySelector('[data-cat-act="save"]').click()`)
await sleep(500)
await evalJs(`(function(){var i=document.querySelector('.uis-ask-i');if(!i)return 'no-input';i.value='导航条';i.dispatchEvent(new Event('input',{bubbles:true}));var b=document.querySelector('.uis-ask-b[data-ask="1"]');if(b){b.click();return 'ok'}return 'no-ok'})()`)
await sleep(800)
const cats = await evalJs(`(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');return {n:(d.cats||[]).length, name:(d.cats&&d.cats[0]&&d.cats[0].name)||'', cards: document.querySelectorAll('[data-cat-act="put"]').length}})()`)
console.log('cats saved:', cats)

// 新页 → 放入类目
await evalJs(`(function(){var b=[...document.querySelectorAll('.uis-pagetab.add')].find(e=>/新建页面/.test(e.textContent));if(b){b.click();return 'ok'}return 'no-btn'})()`)
await sleep(900)
const beforePut = await evalJs(`document.querySelectorAll('.uis-el').length`)
await evalJs(`(function(){var c=document.querySelector('[data-cat-act="put"]');if(!c)return 'no-card';c.click();return 'ok'})()`)
await sleep(900)
const afterPut = await evalJs(`(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var g=(d.els||[]).filter(function(e){return e.kind==='group'});return {els:d.els.length, groups:g.length, kids:g[0]&&g[0].props&&g[0].props.kids?g[0].props.kids.length:0, cats:(d.cats||[]).length}})()`)
console.log('put cat:', { beforePut, ...afterPut })

await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync('ui-preview/shots/58-v11-my-cats.png', Buffer.from(r.result.data, 'base64'))
})
console.log('saved 58-v11-my-cats.png')
ws.close()
