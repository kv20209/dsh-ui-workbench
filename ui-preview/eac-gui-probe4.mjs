// 第四步：确认 .eac-composer-controls 内容、点模式选择、并用快捷键打开设置找 EAC 工作台。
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
    await sleep(30)
  }
}

const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await cdp.send('Page.navigate', { url: BASE })
await sleep(11000)

const box = await evaluate(cdp, `(() => {
  const cs = document.querySelectorAll('.eac-composer-controls');
  const out = [];
  cs.forEach((el) => {
    const r = el.getBoundingClientRect();
    out.push({
      text: el.innerText.replace(/\\n/g, ' | '),
      x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
      html: el.outerHTML.slice(0, 900),
      kids: Array.from(el.children).map((c) => { const cr = c.getBoundingClientRect(); return { t: (c.textContent || '').trim().slice(0, 16), cls: String(c.className).slice(0, 40), x: Math.round(cr.x), y: Math.round(cr.y) }; }),
    });
  });
  return { count: cs.length, boxes: out };
})()`)
console.log('controls', JSON.stringify(box, null, 1))

// 点第一枚子控件（模式选择器）
if (box.boxes.length) {
  const b = box.boxes[0]
  const kid = (b.kids || []).find((k) => k.t) || b.kids[0]
  if (kid) {
    await click(cdp, kid.x + 20, kid.y + 8)
    await sleep(1200)
    const after = await evaluate(cdp, `(() => {
      const hits = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        const t = (n.textContent || '').trim();
        if (!t) continue;
        if (/剪辑|Design|正常模式|设计模式/.test(t)) { const r = n.parentElement.getBoundingClientRect(); if (r.width) hits.push({ t: t.slice(0, 20), x: Math.round(r.x), y: Math.round(r.y) }); }
      }
      return hits.slice(0, 30);
    })()`)
    console.log('after mode click', JSON.stringify(after, null, 1))
    await shot(cdp, '96b-eac-mode.png')
  }
}

// Ctrl+Alt+, 打开设置
await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: 3, key: 'Comma', code: 'Comma', windowsVirtualKeyCode: 188 })
await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 3, key: 'Comma', code: 'Comma', windowsVirtualKeyCode: 188 })
await sleep(2500)
const settings = await evaluate(cdp, `(() => {
  const dlg = document.querySelector('[role="dialog"]');
  const scope = dlg || document.body;
  const items = Array.from(scope.querySelectorAll('*')).filter((el) => el.children.length === 0 && (el.textContent || '').trim())
    .map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || '').trim().slice(0, 24), x: Math.round(r.x), y: Math.round(r.y), cls: String(el.parentElement.className).slice(0, 30) }; })
    .filter((o) => o.y > 0 && o.y < 1000 && o.x < 520);
  return { dialog: !!dlg, items: items.slice(0, 50), eac: items.filter((o) => /EAC|工作台|剪辑|Design/i.test(o.t)).slice(0, 20) };
})()`)
console.log('settings', JSON.stringify(settings, null, 1))
await shot(cdp, '97-eac-settings.png')
cdp.close()
