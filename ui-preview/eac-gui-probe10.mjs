// 第十步：展开右侧栏，确认「EAC 作品预览画布」标签出现。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const HOST = process.argv[2] || '127.0.0.1:60661'
const BASE = 'http://' + HOST + '/'
const OUT_DIR = path.join(HERE, 'shots')
const LOG = path.join(HERE, 'eac-probe10.log')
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
  const target = await newTarget()
  const cdp = await connect(target.webSocketDebuggerUrl)
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
  await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(11000)

  const labels = await evaluate(cdp, `(() => Array.from(document.querySelectorAll('button,[role="button"]')).map((b) => ({
    a: b.getAttribute('aria-label') || '', t: (b.textContent || '').trim().slice(0, 14),
    x: Math.round(b.getBoundingClientRect().x + b.getBoundingClientRect().width / 2),
    y: Math.round(b.getBoundingClientRect().y + b.getBoundingClientRect().height / 2),
  })).filter((o) => o.x > 1400 || /侧栏|侧边|面板|sidebar|panel/i.test(o.a)))()`)
  log('top-right buttons ' + JSON.stringify(labels, null, 1))

  const toggle = (labels || []).find((o) => o.a === '打开右侧边栏') || (labels || []).find((o) => /右侧/.test(o.a))
  log('toggle ' + JSON.stringify(toggle))
  if (toggle) {
    await click(cdp, toggle.x, toggle.y)
    await sleep(4000)
  }

  const tabs = await evaluate(cdp, `(() => {
    const out = [];
    for (const el of Array.from(document.querySelectorAll('*'))) {
      if (el.children.length) continue;
      const t = (el.textContent || '').trim();
      if (!/EAC/i.test(t)) continue;
      const r = el.getBoundingClientRect();
      out.push({ t: t.slice(0, 30), x: Math.round(r.x), y: Math.round(r.y) });
    }
    return out;
  })()`)
  log('eac texts ' + JSON.stringify(tabs, null, 1))
  await shot(cdp, '100-eac-rightpane.png')
  cdp.close()
} catch (e) {
  log('ERROR ' + (e && e.message))
}
log('done')
process.exit(0)
