// 第三步：点开输入框「模式」下拉看是否有 剪辑/Design；再进设置看是否有 EAC 工作台。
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

const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await cdp.send('Page.navigate', { url: BASE })
await sleep(11000)

// 1) 点「正常模式」看菜单
const modeClick = await evaluate(cdp, `(() => {
  const el = Array.from(document.querySelectorAll('button, [role="button"], div, span'))
    .filter((e) => (e.textContent || '').trim() === '正常模式' && e.getBoundingClientRect().y > 850)
    .pop();
  if (!el) return { ok: false };
  const r = el.getBoundingClientRect();
  let node = el; for (let i = 0; i < 3 && node.parentElement; i++) node = node.parentElement;
  node.click();
  return { ok: true, tag: el.tagName, x: Math.round(r.x), y: Math.round(r.y), parent: String(node.className).slice(0, 60) };
})()`)
console.log('mode click', JSON.stringify(modeClick))
await sleep(1200)
const menu = await evaluate(cdp, `(() => {
  const items = Array.from(document.querySelectorAll('[role="menu"] *, [class*="menu"] *, [class*="popup"] *'))
    .filter((el) => el.children.length === 0 && (el.textContent || '').trim())
    .map((el) => (el.textContent || '').trim()).filter((t) => t.length < 14);
  return { items: Array.from(new Set(items)).slice(0, 40), bodyTail: document.body.innerText.slice(-400) };
})()`)
console.log('menu', JSON.stringify(menu, null, 1))
await shot(cdp, '96-eac-mode-menu.png')

// 2) 进设置：点头像菜单
const openSettings = await evaluate(cdp, `(() => {
  const avatar = Array.from(document.querySelectorAll('button, [role="button"]')).find((el) => (el.getAttribute('aria-label') || '') === '账号菜单');
  if (!avatar) return { ok: false };
  avatar.click(); return { ok: true };
})()`)
console.log('avatar', JSON.stringify(openSettings))
await sleep(1000)
const clickedSettings = await evaluate(cdp, `(() => {
  const el = Array.from(document.querySelectorAll('button, [role="button"], [role="menuitem"], li, div, span'))
    .find((e) => /设置/.test((e.textContent || '').trim()) && (e.textContent || '').trim().length <= 8 && e.getBoundingClientRect().width > 0);
  if (!el) return { ok: false };
  el.click(); return { ok: true, text: (el.textContent || '').trim() };
})()`)
console.log('settings item', JSON.stringify(clickedSettings))
await sleep(2500)

const settingsProbe = await evaluate(cdp, `(() => {
  const scope = document.querySelector('[role="dialog"]') || document.body;
  const texts = Array.from(scope.querySelectorAll('*')).filter((el) => el.children.length === 0 && (el.textContent || '').trim())
    .map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || '').trim().slice(0, 30), x: Math.round(r.x), y: Math.round(r.y) }; })
    .filter((o) => o.y > 0 && o.y < 1000);
  const navish = texts.filter((o) => o.x < 480);
  const eac = texts.filter((o) => /EAC|工作台|剪辑|Design/i.test(o.t));
  return { nav: navish.slice(0, 40), eac: eac.slice(0, 20), head: scope.innerText.slice(0, 600) };
})()`)
console.log('settings', JSON.stringify(settingsProbe, null, 1))
await shot(cdp, '97-eac-settings.png')
cdp.close()
