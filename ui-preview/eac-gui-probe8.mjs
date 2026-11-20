// 第八步：带日志与超时的探针，定位卡在哪一步；确认设置内 EAC 面板渲染。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const HOST = process.argv[2] || '127.0.0.1:60661'
const BASE = 'http://' + HOST + '/'
const OUT_DIR = path.join(HERE, 'shots')
const LOG = path.join(HERE, 'eac-probe8.log')
try { fs.unlinkSync(LOG) } catch {}
const log = (m) => { fs.appendFileSync(LOG, m + '\n'); console.log(m) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

function withTimeout(p, ms, label) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout: ' + label)), ms))])
}
async function newTarget() {
  for (const method of ['PUT', 'GET']) {
    const r = await withTimeout(fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method }), 8000, 'json/new')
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
        return withTimeout(new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) }), 20000, method)
      },
      close() { try { ws.close() } catch {} },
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
  log('saved ' + p + ' ' + fs.statSync(p).size)
}
async function click(cdp, x, y) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    await sleep(40)
  }
}

try {
  log('newTarget...')
  const target = await newTarget()
  log('target ok')
  const cdp = await connect(target.webSocketDebuggerUrl)
  log('ws ok')
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
  await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
  log('navigate...')
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(11000)
  log('loaded')
  await click(cdp, 700, 300)
  await sleep(300)
  const k = ',', code = 'Comma', vk = 188, mods = 3
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: mods, key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: mods, key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk })
  await sleep(2500)
  log('settings opened? ' + JSON.stringify(await evaluate(cdp, `!!document.querySelector('[role="dialog"]')`)))

  const pos = await evaluate(cdp, `(() => {
    const el = Array.from(document.querySelectorAll('*')).filter((e) => e.children.length === 0 && (e.textContent || '').trim() === 'EAC design world')
      .map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
    return el[0] || null;
  })()`)
  log('eac nav ' + JSON.stringify(pos))
  if (pos) {
    await click(cdp, pos.x, pos.y)
    log('clicked eac nav')
    await sleep(5000)
    log('panel dump ' + JSON.stringify(await evaluate(cdp, `(() => {
      const dlg = document.querySelector('[role="dialog"]');
      const items = Array.from((dlg || document.body).querySelectorAll('*'))
        .filter((e) => e.children.length === 0 && (e.textContent || '').trim())
        .map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || '').trim().slice(0, 40), x: Math.round(r.x), y: Math.round(r.y) }; })
        .filter((o) => o.x > 600 && o.y > 0 && o.y < 1000);
      return { dialog: !!dlg, right: items.slice(0, 40) };
    })()`), null, 1))
    await shot(cdp, '99-eac-workspace.png')
  }
  cdp.close()
} catch (e) {
  log('ERROR ' + (e && e.message))
}
log('done')
process.exit(0)
