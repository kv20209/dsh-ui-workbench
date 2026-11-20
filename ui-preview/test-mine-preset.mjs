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

// 清文档，从干净状态开始
await evalJs("localStorage.removeItem('dsh-ui-studio:doc:v1')")
await send('Page.reload')
await sleep(3200)

// 打开面板
await evalJs(`(function(){var b=[...document.querySelectorAll('button,div,span')].find(e=>e.textContent.trim()==='UI 工作台');if(b){b.click();return 'ok'}return 'no-btn'})()`)
await sleep(1200)

// 切预设页签
await evalJs(`(function(){var t=[...document.querySelectorAll('.uis-tab,.uis-tabs *')].find(e=>e.textContent.trim()==='预设');if(t){t.click();return 'ok'}return 'no-tab'})()`)
await sleep(700)

await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync('ui-preview/shots/42-v11-presets.png', Buffer.from(r.result.data, 'base64'))
})
console.log('saved 42-v11-presets.png')

const before = await evalJs(`({ save: !!document.querySelector('[data-preset-act="save"]'), cards: document.querySelectorAll('.uis-pcard').length, mine: document.querySelectorAll('.uis-pcard.mine').length })`)
console.log('preset panel before:', before)

// 点「存为预设」→ 填名字 → 确定
await evalJs(`document.querySelector('[data-preset-act="save"]').click()`)
await sleep(500)
await evalJs(`(function(){var i=document.querySelector('.uis-ask-i');if(!i)return 'no-input';i.value='测试我的预设';i.dispatchEvent(new Event('input',{bubbles:true}));var b=document.querySelector('.uis-ask-b[data-ask="1"]');if(b){b.click();return 'ok'}return 'no-ok'})()`)
await sleep(800)
const afterSave = await evalJs(`({ mine: document.querySelectorAll('.uis-pcard.mine').length, name: (document.querySelector('.uis-pcard.mine b')||{}).textContent || '', tip: (document.querySelector('.uis-toast')||{}).textContent || '' })`)
console.log('after save:', afterSave)

// 放入自定义预设：先记元素数，再点卡片
const els0 = await evalJs(`document.querySelectorAll('.uis-el').length`)
await evalJs(`(function(){var c=document.querySelector('.uis-pcard.mine');if(!c)return 'no-card';c.click();return 'ok'})()`)
await sleep(900)
const els1 = await evalJs(`document.querySelectorAll('.uis-el').length`)
console.log('insert custom preset:', { before: els0, after: els1 })

// 改名
await evalJs(`document.querySelector('.uis-pops a[data-preset-act="rename"]').click()`)
await sleep(400)
await evalJs(`(function(){var i=document.querySelector('.uis-ask-i');if(!i)return 'no-input';i.value='改名后的预设';var b=document.querySelector('.uis-ask-b[data-ask="1"]');if(b){b.click();return 'ok'}return 'no-ok'})()`)
await sleep(700)
const renamed = await evalJs(`(document.querySelector('.uis-pcard.mine b')||{}).textContent || ''`)
console.log('after rename:', renamed)

await evalJs(`(function(){var c=document.querySelector('.uis-pcard.mine');if(c)c.scrollIntoView({block:'center'});return 'ok'})()`)
await sleep(400)
await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync('ui-preview/shots/47-v11-my-presets.png', Buffer.from(r.result.data, 'base64'))
})
console.log('saved 47-v11-my-presets.png')
ws.close()
