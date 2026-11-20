// P2 验收：颜色与背景（纯色/渐变/透明度）、文字、形状、背景特效、撤销、刷新持久。
// 前置：先跑 auth-probe.mjs 生成 auth-cookie.json。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const OUT = path.join(HERE, 'shots')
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
    ws.addEventListener('error', (e) => reject(new Error('ws ' + e.message)))
    ws.addEventListener('open', () => resolve({
      send(method, params = {}) {
        return new Promise((res, rej) => {
          const mid = ++id
          pending.set(mid, { res, rej })
          ws.send(JSON.stringify({ id: mid, method, params }))
        })
      },
      close() { ws.close() },
    }))
  })
}

const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable')
await cdp.send('Runtime.enable')
await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })

async function evaluate(expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 600))
  return r.result.value
}

async function shot(name) {
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64'))
  console.log('saved', name)
}

const CLOSE_NOTICE = `(() => {
  const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent || '').trim()));
  if (b) b.click();
  return true;
})()`

const OPEN_PANEL = `(() => {
  const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台');
  if (!leaf) return false;
  (leaf.closest('button') || leaf).click();
  return true;
})()`

async function openPanel() {
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(9000)
  await evaluate(CLOSE_NOTICE)
  await sleep(800)
  await evaluate(OPEN_PANEL)
  await sleep(2200)
}

async function mouse(type, x, y) {
  await cdp.send('Input.dispatchMouseEvent', {
    type,
    x: Math.round(x),
    y: Math.round(y),
    button: type === 'mouseMoved' ? 'none' : 'left',
    buttons: type === 'mouseReleased' ? 0 : 1,
    clickCount: 1,
  })
}

async function clickAt(x, y) {
  await mouse('mouseMoved', x, y)
  await sleep(60)
  await mouse('mousePressed', x, y)
  await sleep(60)
  await mouse('mouseReleased', x, y)
  await sleep(500)
}

const FIND_STAT = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e) => (e.textContent || '').includes('12,480'))`
const FIND_TEXT = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e) => (e.textContent || '').trim() === '文字')`
const FIND_SHAPE = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e) => e.querySelector('.uis-el') === null && getComputedStyle(e).clipPath !== 'none' && e.style.left)`

async function clickEl(expr) {
  const p = await evaluate(`(() => {
    const el = ${expr};
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  })()`)
  if (!p) return false
  await clickAt(p.x, p.y)
  return true
}

async function setRange(label, value) {
  return evaluate(`(() => {
    const rows = Array.from(document.querySelectorAll('.uis-xrow'));
    const row = rows.find((r) => ((r.querySelector('span') || {}).textContent || '').trim() === ${JSON.stringify(label)});
    if (!row) return { ok: false, why: 'no row ' + ${JSON.stringify(label)} };
    const inp = row.querySelector('input[type=range]');
    if (!inp) return { ok: false, why: 'no range' };
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(inp, String(${value}));
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    return { ok: true, v: inp.value };
  })()`)
}

function log(name, value) {
  console.log(name, JSON.stringify(value))
}

// —— 0. 从干净文档开始 ——
await openPanel()
await evaluate(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await openPanel()

const start = await evaluate(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas .uis-el'));
  return { count: els.length, hasPanel: !!document.querySelector('.uis-right'), status: document.querySelector('.uis-status').innerText.split('\\n').slice(0, 4) };
})()`)
log('start', start)

// —— 1. 选中统计卡，换纯色 ——
log('select stat', await clickEl(FIND_STAT))
const selInfo = await evaluate(`(() => {
  const h = document.querySelector('.uis-rhead');
  const secs = Array.from(document.querySelectorAll('.uis-right .uis-sect h4')).map((x) => x.textContent.replace(/\\s+/g, ' ').trim());
  return { head: h ? h.innerText.split('\\n')[0] : null, sections: secs };
})()`)
log('selected panel', selInfo)

const swatch = await evaluate(`(() => {
  const sw = Array.from(document.querySelectorAll('.uis-right .uis-sw'));
  const target = sw.find((s) => s.style.background === 'rgb(229, 83, 61)') || sw[5];
  target.click();
  return { ok: true };
})()`)
await sleep(500)
swatch.applied = await evaluate(`(() => {
  const st = document.querySelector('.uis-canvas .e-stat');
  return { bg: getComputedStyle(st).backgroundColor, style: (${FIND_STAT}).getAttribute('style') };
})()`)
log('solid color', swatch)

// —— 2. 渐变 ——
const grad = await evaluate(`(() => {
  const seg = document.querySelectorAll('.uis-right .uis-mini3')[0];
  const btns = Array.from(seg.querySelectorAll('div'));
  btns[1].click();
  return true;
})()`)
await sleep(400)
const gradState = await evaluate(`(() => {
  const st = document.querySelector('.uis-canvas .e-stat');
  return { image: getComputedStyle(st).backgroundImage.slice(0, 90), rows: Array.from(document.querySelectorAll('.uis-right .uis-xrow span')).map((s) => s.textContent) };
})()`)
log('gradient', gradState)

// —— 3. 透明度 ——
log('opacity slider', await setRange('透明度', 40))
await sleep(500)
log('opacity applied', await evaluate(`(() => {
  const el = ${FIND_STAT};
  return { opacity: el.style.opacity, computed: getComputedStyle(el).opacity };
})()`))

// —— 4. 撤销一次（回到渐变不透明度 100）——
await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-btn')).find((e) => e.textContent.trim() === '↶'); b.click(); return true; })()`)
await sleep(600)
log('after undo', await evaluate(`(() => {
  const el = ${FIND_STAT};
  return { opacity: el.style.opacity || '1' };
})()`))

// —— 5. 文字：加一个文字元素，改字号 24 / 文字色 ——
await evaluate(`document.querySelector('[data-add="text"]').click()`)
await sleep(900)
const textEl = await evaluate(`(() => {
  const el = ${FIND_TEXT};
  if (!el) {
    const all = Array.from(document.querySelectorAll('.uis-canvas .uis-el')).map((e) => e.textContent.trim().slice(0, 6));
    return { found: false, all };
  }
  const r = el.getBoundingClientRect();
  return { found: true, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
})()`)
log('text el', textEl)
if (textEl.found) {
  await clickAt(textEl.x, textEl.y)
  log('font size', await setRange('字号', 24))
  await sleep(400)
  const colored = await evaluate(`(() => {
    const rows = Array.from(document.querySelectorAll('.uis-xrow'));
    const row = rows.find((r) => ((r.querySelector('span') || {}).textContent || '').trim() === '文字色');
    if (!row) return { ok: false };
    const hex = row.querySelector('.uis-hex');
    hex.focus();
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(hex, '#e5533d');
    hex.dispatchEvent(new Event('input', { bubbles: true }));
    hex.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    hex.blur();
    return { ok: true };
  })()`)
  await sleep(500)
  log('font applied', await evaluate(`(() => {
    const t = document.querySelector('.uis-canvas .e-text');
    const cs = getComputedStyle(t);
    return { size: cs.fontSize, color: cs.color, text: t.textContent };
  })()`))
  log('color commit', colored)
}

// —— 6. 形状：加三角，验证 clip-path ——
await evaluate(`document.querySelector('[data-add="shape:tri"]').click()`)
await sleep(900)
log('shape', await evaluate(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas .uis-el'));
  const sh = els.filter((e) => getComputedStyle(e).clipPath !== 'none');
  const last = sh[sh.length - 1];
  return { count: sh.length, clip: last ? getComputedStyle(last).clipPath : null,
    sections: Array.from(document.querySelectorAll('.uis-right .uis-sect h4')).map((x) => x.textContent.replace(/\\s+/g, ' ').trim()) };
})()`))
await shot('14-app-p2-element.png')

// —— 7. 点空白处 → 画布背景 + 特效 ——
const blank = await evaluate(`(() => {
  const c = document.querySelector('.uis-canvas').getBoundingClientRect();
  for (let fy = 0.55; fy <= 0.97; fy += 0.06) {
    for (let fx = 0.12; fx <= 0.94; fx += 0.06) {
      const x = c.x + c.width * fx;
      const y = c.y + c.height * fy;
      const hit = document.elementFromPoint(x, y);
      if (hit && hit.closest && !hit.closest('.uis-el') && !hit.closest('.uis-selbox') && !hit.closest('.uis-hd')) {
        return { x: Math.round(x), y: Math.round(y) };
      }
    }
  }
  return null;
})()`)
log('blank point', blank)
if (blank) await clickAt(blank.x, blank.y)
log('canvas panel', await evaluate(`(() => ({
  head: (document.querySelector('.uis-rhead') || {}).innerText,
  sections: Array.from(document.querySelectorAll('.uis-right .uis-sect h4')).map((x) => x.textContent.replace(/\\s+/g, ' ').trim()),
  fxCount: document.querySelectorAll('.uis-fxg div').length,
}))()`))

await evaluate(`(() => {
  const items = Array.from(document.querySelectorAll('.uis-fxg div'));
  const it = items.find((d) => d.textContent.trim() === '粒子漂浮') || items[0];
  it.click();
  return true;
})()`)
await sleep(1500)
log('fx state', await evaluate(`(() => {
  const cv = document.querySelector('.uis-fx canvas');
  if (!cv) return { ok: false };
  const g = cv.getContext('2d');
  const d = g.getImageData(0, 0, cv.width, cv.height).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++;
  return { ok: true, w: cv.width, h: cv.height, painted: n, active: (${FIND_STAT}) ? true : true,
    on: Array.from(document.querySelectorAll('.uis-fxg div.on')).map((x) => x.textContent) };
})()`))
await shot('15-app-p2-fx.png')

// —— 8. 刷新持久 ——
const beforeReload = await evaluate(`(() => {
  const doc = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  return { els: (doc.els || []).length, bg: doc.bg || null, fx: doc.fx ? doc.fx.name : null,
    stat: ((doc.els || []).find((e) => (e.style || {}).fillMode) || {}).style || null };
})()`)
log('saved', beforeReload)

await evaluate(`location.reload()`)
await sleep(9000)
await evaluate(CLOSE_NOTICE)
await sleep(800)
await evaluate(OPEN_PANEL)
await sleep(2200)
log('after reload', await evaluate(`(() => {
  const doc = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  return { els: Array.from(document.querySelectorAll('.uis-canvas .uis-el')).length, fxCanvas: !!document.querySelector('.uis-fx canvas'),
    fx: doc.fx ? doc.fx.name : null };
})()`))
cdp.close()
