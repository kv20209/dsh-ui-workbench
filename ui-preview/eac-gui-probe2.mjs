// 第二步：确认 eac-design-world 的客户端模块是否被加载、输入框工具栏是否出现「剪辑/Design」模式。
// 前置：node ensure-edge.mjs；node auth-probe.mjs。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const HOST = process.argv[2] || '127.0.0.1:60661'
const BASE = 'http://' + HOST + '/'
const OUT_DIR = path.join(HERE, 'shots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

const ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()
console.log('edge', ver.Browser)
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
    ws.addEventListener('open', () =>
      resolve({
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

const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable')
await cdp.send('Runtime.enable')
await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', {
  name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict',
})
await cdp.send('Page.navigate', { url: BASE })
await sleep(11000)

const res = await evaluate(cdp, `(() => {
  const perf = performance.getEntriesByType('resource').map((e) => e.name);
  const eacRes = perf.filter((n) => /eac|design-world/i.test(n));
  const mods = perf.filter((n) => /\\/dsh-|client/i.test(n)).slice(0, 40);
  // 输入框工具栏：找 body 底部区域里的按钮
  const btns = Array.from(document.querySelectorAll('button, [role="button"]')).map((el) => {
    const r = el.getBoundingClientRect();
    return { t: (el.textContent || '').trim().slice(0, 24), aria: el.getAttribute('aria-label') || '', title: el.getAttribute('title') || '', x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  }).filter((b) => b.w > 0 && b.y > 780);
  const composerText = Array.from(document.querySelectorAll('*')).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.height > 40 && r.width > 300 && r.y > 800 && el.children.length && el.children.length < 40;
  }).slice(-3).map((el) => ({ cls: String(el.className).slice(0, 60), text: el.innerText.slice(0, 300) }));
  return {
    eacRes,
    modCount: mods.length,
    bootKeys: Object.keys(window.__DSH_BOOT__ || {}).slice(0, 20),
    bottomButtons: btns.slice(0, 40),
    composerText,
    totalRes: perf.length,
  };
})()`)
console.log(JSON.stringify(res, null, 1))
await shot(cdp, '95-eac-composer.png')
cdp.close()
