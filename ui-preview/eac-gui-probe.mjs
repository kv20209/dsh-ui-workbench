// 验收 eac-design-world 客户端半边是否真的出现在 DSH Web GUI 里。
// 前置：node ensure-edge.mjs（9422 端口有头/无头 Edge）；node auth-probe.mjs（生成 auth-cookie.json）。
// 用法：node eac-gui-probe.mjs [host:port]
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const HOST = process.argv[2] || '127.0.0.1:60661'
const BASE = 'http://' + HOST + '/'
const OUT_DIR = path.join(HERE, 'shots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
console.log('cookie authority', auth.authority, 'target', BASE)

async function version() {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/version`)
  return r.json()
}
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
    const events = []
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id)
        pending.delete(msg.id)
        msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result)
      } else if (msg.method) {
        events.push(msg)
      }
    })
    ws.addEventListener('error', (e) => reject(new Error('ws error ' + e.message)))
    ws.addEventListener('open', () =>
      resolve({
        events,
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const mid = ++id
            pending.set(mid, { res, rej })
            ws.send(JSON.stringify({ id: mid, method, params }))
          })
        },
        close() { ws.close() },
      }),
    )
  })
}
async function evaluate(cdp, expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 400))
  return r.result.value
}
async function shot(cdp, name) {
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
  const p = path.join(OUT_DIR, name)
  fs.writeFileSync(p, Buffer.from(s.data, 'base64'))
  console.log('saved', p, fs.statSync(p).size)
}

const v = await version()
console.log('edge', v.Browser)
const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable')
await cdp.send('Runtime.enable')
await cdp.send('Log.enable')
await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', {
  name: auth.name,
  value: auth.value,
  url: BASE,
  domain: '127.0.0.1',
  path: '/',
  httpOnly: true,
  sameSite: 'Strict',
})
await cdp.send('Page.navigate', { url: BASE })
await sleep(10000)

// 关掉宿主「预览版说明」弹窗
const dismissed = await evaluate(cdp, `(() => {
  const btn = Array.from(document.querySelectorAll('button, [role="button"]')).find((el) => ['继续','知道了','我知道了'].includes((el.textContent || '').trim()));
  if (!btn) return { ok: false };
  btn.click(); return { ok: true, text: (btn.textContent || '').trim() };
})()`)
console.log('dismiss', JSON.stringify(dismissed))
await sleep(1200)

const overview = await evaluate(cdp, `(() => {
  const leaf = (txt) => Array.from(document.querySelectorAll('*')).filter((el) => el.children.length === 0 && (el.textContent || '').trim() === txt)
    .map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
  const hits = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = (n.textContent || '').trim();
    if (!t) continue;
    if (/EAC|剪辑|Design|设计工作台|制作工作台/i.test(t)) {
      const r = n.parentElement.getBoundingClientRect();
      hits.push({ t: t.slice(0, 40), x: Math.round(r.x), y: Math.round(r.y) });
    }
  }
  return {
    title: document.title,
    textHead: document.body.innerText.slice(0, 900),
    eacHits: hits.slice(0, 40),
    sidebarBtns: Array.from(document.querySelectorAll('button, [role="button"]')).map((el) => (el.textContent || '').trim()).filter(Boolean).slice(0, 60),
  };
})()`)
console.log('overview', JSON.stringify(overview, null, 1))
await shot(cdp, '93-eac-gui-main.png')

// 打开设置，看是否有 EAC 工作台入口
const openedSettings = await evaluate(cdp, `(() => {
  const btn = Array.from(document.querySelectorAll('button, [role="button"]')).find((el) => /^设置/.test((el.textContent || '').trim()));
  if (!btn) return { ok: false, reason: 'settings-button-not-found' };
  btn.click(); return { ok: true, text: (btn.textContent || '').trim().slice(0, 40) };
})()`)
console.log('settings click', JSON.stringify(openedSettings))
await sleep(2500)

const settingsDump = await evaluate(cdp, `(() => {
  const hits = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = (n.textContent || '').trim();
    if (!t) continue;
    if (/EAC|工作台|剪辑|Design|设计/i.test(t)) {
      const r = n.parentElement.getBoundingClientRect();
      if (r.width > 0) hits.push({ t: t.slice(0, 36), y: Math.round(r.y) });
    }
  }
  const scope = document.querySelector('[role="dialog"], .dsh-settings, [class*="settings"]');
  return { hits: hits.slice(0, 60), dialogText: (scope ? scope.innerText : document.body.innerText).slice(0, 1500) };
})()`)
console.log('settings dump', JSON.stringify(settingsDump, null, 1))
await shot(cdp, '94-eac-gui-settings.png')

const errs = cdp.events
  .filter((e) => e.method === 'Log.entryAdded' && ['error'].includes(e.params.entry.level))
  .map((e) => e.params.entry.text.slice(0, 200))
console.log('console errors', JSON.stringify(errs.slice(0, 12), null, 1))
console.log('exceptions', cdp.events.filter((e) => e.method === 'Runtime.exceptionThrown').length)

cdp.close()
