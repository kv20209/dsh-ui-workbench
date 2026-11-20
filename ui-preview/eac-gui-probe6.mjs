// 第六步：打开设置，确认 settings.section 注入的「创作工作台 / EAC」是否出现。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const HOST = process.argv[2] || '127.0.0.1:60661'
const BASE = 'http://' + HOST + '/'
const OUT_DIR = path.join(HERE, 'shots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

async function newTarget() {
  for (const method of ['PUT', 'GET']) {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method })
    if (r.ok) return r.json()
  }
  throw new Error('cannot create target')
}
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl)
    let id = 0
    const pending = new Map()
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id)
        pending.delete(msg.id)
        msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result)
      }
    })
    ws.addEventListener('error', (e) => reject(new Error('ws error ' + e.message)))
    ws.addEventListener('open', () => resolve({
      send(method, params = {}) {
        return new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
      },
      close() { ws.close() },
    }))
  })
}
async function evaluate(cdp, expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 300))
  return r.result.value
}
async function shot(cdp, name) {
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
  const p = path.join(OUT_DIR, name)
  fs.writeFileSync(p, Buffer.from(s.data, 'base64'))
  console.log('saved', p, fs.statSync(p).size)
}
async function click(cdp, x, y) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    await sleep(40)
  }
}
async function keyCombo(cdp, keyName, codeName, vk, modifiers) {
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers, key: keyName, code: codeName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers, key: keyName, code: codeName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk })
}

const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await cdp.send('Page.navigate', { url: BASE })
await sleep(11000)

// 让页面拿到焦点
await click(cdp, 700, 300)
await sleep(300)
await keyCombo(cdp, ',', 'Comma', 188, 3)
await sleep(2500)
let state = await evaluate(cdp, `(() => ({ dialog: !!document.querySelector('[role="dialog"]'), bodyHas: /设置/.test(document.body.innerText.slice(-3000)) }))()`)
console.log('after Ctrl+Alt+,', JSON.stringify(state))

if (!state.dialog) {
  await keyCombo(cdp, ',', 'Comma', 188, 2) // 仅 Ctrl+,
  await sleep(2000)
  state = await evaluate(cdp, `(() => ({ dialog: !!document.querySelector('[role="dialog"]') }))()`)
  console.log('after Ctrl+,', JSON.stringify(state))
}

if (!state.dialog) {
  // 头像菜单 → 设置
  const av = await evaluate(cdp, `(() => {
    const b = Array.from(document.querySelectorAll('button, [role="button"]')).find((el) => (el.getAttribute('aria-label') || '') === '账号菜单');
    if (!b) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  })()`)
  console.log('avatar', JSON.stringify(av))
  if (av) {
    await click(cdp, av.x, av.y)
    await sleep(900)
    const item = await evaluate(cdp, `(() => {
      const el = Array.from(document.querySelectorAll('[role="menuitem"], button, li, div, span'))
        .filter((e) => (e.textContent || '').trim() === '设置')
        .map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width) }; })
        .filter((o) => o.w > 0);
      return el;
    })()`)
    console.log('settings items', JSON.stringify(item))
    if (item.length) { await click(cdp, item[0].x, item[0].y); await sleep(2500) }
  }
}

const dump = await evaluate(cdp, `(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const scope = dlg || document.body;
  const items = Array.from(scope.querySelectorAll('*')).filter((el) => el.children.length === 0 && (el.textContent || '').trim())
    .map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || '').trim().slice(0, 30), x: Math.round(r.x), y: Math.round(r.y) }; })
    .filter((o) => o.y > 0 && o.y < 1000);
  return { dialog: !!dlg, eac: items.filter((o) => /EAC|创作工作台|剪辑|Design|维护/i.test(o.t)).slice(0, 20), leftNav: items.filter((o) => o.x < 400).slice(0, 40) };
})()`)
console.log('dump', JSON.stringify(dump, null, 1))
await shot(cdp, '98-eac-settings.png')
cdp.close()
