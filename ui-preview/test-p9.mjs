// P9 验收：形状改色、文字改色、特效再点关闭、等间距、PS 式取色器（拖动实时改色 + 点外面关）。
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

async function dismissAndOpen() {
  await evaluate(`(() => {
    const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent || '').trim()));
    if (b) b.click();
    return true;
  })()`)
  await sleep(1000)
  await evaluate(`(() => {
    const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台');
    (leaf.closest('button') || leaf).click();
    return true;
  })()`)
  await sleep(2000)
}

async function openPanel() {
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(9000)
  await dismissAndOpen()
}

async function mouse(type, x, y) {
  await cdp.send('Input.dispatchMouseEvent', {
    type, x: Math.round(x), y: Math.round(y),
    button: type === 'mouseMoved' ? 'none' : 'left',
    buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1,
  })
}

await openPanel()
await evaluate(`(() => { window.__uisDebug = true; try { localStorage.removeItem('dsh-ui-studio:doc:v1'); } catch (e) {} return true; })()`)
await openPanel()
await evaluate(`(() => { window.__uisDebug = true; return true; })()`)

const count = `document.querySelectorAll('.uis-canvas > .uis-el').length`
const FIND_BTN = `Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => e.querySelector('.e-btn'))`
const FIND_TEXT = `Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => (e.textContent || '').trim() === '文字')`

async function centerOf(expr) {
  return evaluate(`(() => {
    const el = ${expr};
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  })()`)
}

async function clickExpr(expr) {
  const p = await centerOf(expr)
  if (!p) throw new Error('element not found: ' + expr)
  await mouse('mousePressed', p.x, p.y)
  await mouse('mouseReleased', p.x, p.y)
  await sleep(400)
}

async function addFromLeft(label) {
  await evaluate(`(() => {
    const t = Array.from(document.querySelectorAll('.uis-lscroll .uis-comp, .uis-lscroll .uis-mini, .uis-lscroll [data-add]')).find((el) => (el.textContent || '').trim() === '${label}');
    if (t) t.click();
    return !!t;
  })()`)
  await sleep(500)
}

// 面板右栏滚动到顶，保证「颜色与背景」可见
async function panelTop() {
  await evaluate(`(() => { const r = document.querySelector('.uis-right'); if (r) r.scrollTop = 0; return true; })()`)
  await sleep(300)
}

console.log('before', JSON.stringify({ count: await evaluate(count) }))

// ── 1. 形状改色 ──
await addFromLeft('三角')
await evaluate(`(() => {
  const t = document.querySelector('.uis-lscroll [data-add="shape:tri"]');
  if (t) t.click();
  return !!t;
})()`)
await sleep(600)
await panelTop()
const triBefore = await evaluate(`(() => {
  const el = document.querySelector('.uis-canvas > .uis-el.is-sel') || Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => e.style.clipPath);
  return el ? { cls: el.className, bg: getComputedStyle(el).backgroundColor, varBg: el.style.getPropertyValue('--elbg'), clip: (el.style.clipPath || '').slice(0, 24) } : null;
})()`)
await evaluate(`(() => {
  const sw = document.querySelector('.uis-right .uis-swatches .uis-sw');
  const target = document.querySelector('.uis-right .uis-swatches .uis-sw:nth-child(7)') || sw;
  target && target.click();
  return !!target;
})()`)
await sleep(500)
const triAfter = await evaluate(`(() => {
  const el = document.querySelector('.uis-canvas > .uis-el.is-sel') || Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => e.style.clipPath);
  return el ? { bg: getComputedStyle(el).backgroundColor, varBg: el.style.getPropertyValue('--elbg') } : null;
})()`)
console.log('shape color', JSON.stringify({ before: triBefore, after: triAfter }))

// ── 2. 文字改色（颜色区应变成「文字颜色」）──
await evaluate(`(() => { const t = document.querySelector('[data-add=\"text\"]'); t && t.click(); return !!t; })()`)
await sleep(600)
await panelTop()
const textHead = await evaluate(`(() => {
  const hs = Array.from(document.querySelectorAll('.uis-right h4')).map((x) => x.textContent);
  const el = ${FIND_TEXT};
  return { heads: hs, color: el ? getComputedStyle(el.querySelector('.e-text') || el).color : null };
})()`)
await evaluate(`(() => {
  const sws = document.querySelectorAll('.uis-right .uis-swatches .uis-sw');
  if (sws.length > 8) sws[8].click();
  return sws.length;
})()`)
await sleep(500)
const textAfter = await evaluate(`(() => {
  const el = ${FIND_TEXT};
  return el ? { color: getComputedStyle(el.querySelector('.e-text') || el).color, st: el.style.getPropertyValue('--elcolor') } : null;
})()`)
console.log('text color', JSON.stringify({ head: textHead.heads.slice(0, 3), before: textHead.color, after: textAfter }))

// ── 3. 背景特效：点一次开、再点一次关 ──
await evaluate(`(() => { const c = document.querySelector('.uis-canvas'); c && c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return true; })()`)
await sleep(400)
const fxToggle = await evaluate(`(() => {
  const g = document.querySelector('.uis-fxg');
  if (!g) return { err: 'no fx grid' };
  const it = Array.from(g.children).find((x) => x.textContent.includes('粒子漂浮'));
  it.click();
  return { first: it.className };
})()`)
await sleep(600)
const fxOn = await evaluate(`(() => ({ canvas: !!document.querySelector('.uis-fx canvas'), saved: JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}').fx }))()`)
await evaluate(`(() => {
  const g = document.querySelector('.uis-fxg');
  const it = Array.from(g.children).find((x) => x.textContent.includes('粒子漂浮'));
  it.click();
  return true;
})()`)
await sleep(600)
const fxOff = await evaluate(`(() => ({ canvas: !!document.querySelector('.uis-fx canvas'), saved: JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}').fx, closeBtn: !!Array.from(document.querySelectorAll('.uis-dash')).find((x) => (x.textContent || '').includes('关闭特效层')) }))()`)
console.log('fx toggle', JSON.stringify({ on: fxOn, off: fxOff }))

// ── 4. 等间距（先把中间的卡挪歪 → 选 3 张 → 菜单水平等间距 → 间隙复原）──
const picked = await evaluate(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).filter((e) => !e.classList.contains('is-kid'));
  const byText = (t) => els.find((e) => (e.textContent || '').includes(t));
  const list = [byText('活跃用户'), byText('新增订单'), byText('失败率')];
  if (list.some((x) => !x)) return { err: 'missing' };
  const fire = (el, shift) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: Math.round(r.x + 6), clientY: Math.round(r.y + 6), pointerId: 1, shiftKey: !!shift })); };
  fire(list[1], false);
  return { ids: list.map((e) => e.getAttribute('data-el')) };
})()`)
await sleep(400)
for (let i = 0; i < 6; i++) {
  await evaluate(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true })); return true; })()`)
}
await sleep(500)
await mouse('mousePressed', 700, 860)
await mouse('mouseReleased', 700, 860)
await sleep(500)
await evaluate(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).filter((e) => !e.classList.contains('is-kid'));
  const byText = (t) => els.find((e) => (e.textContent || '').includes(t));
  const list = [byText('活跃用户'), byText('新增订单'), byText('失败率')];
  const fire = (el) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: Math.round(r.x + 6), clientY: Math.round(r.y + 6), pointerId: 1, shiftKey: true })); };
  list.forEach(fire);
  return document.querySelectorAll('.uis-el.is-msel').length;
})()`)
await sleep(700)
const distBefore = await evaluate(`(() => {
  const ids = ${JSON.stringify(picked.ids || [])};
  const box = ids.map((id) => { const el = document.querySelector('.uis-el[data-el="' + id + '"]'); const r = el.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right) } });
  box.sort((a, b) => a.l - b.l);
  return { n: box.length, gaps: box.slice(1).map((v, i) => v.l - box[i].r) };
})()`)
await evaluate(`(() => {
  const el = document.querySelector('.uis-el.is-msel') || document.querySelector('.uis-el.is-sel');
  const b = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: Math.round(b.x + 6), clientY: Math.round(b.y + 6), button: 2 }));
  return true;
})()`)
await sleep(500)
const distMenu = await evaluate(`(() => { const m = document.querySelector('.uis-menu'); return { open: !!m, n: m ? m.querySelectorAll('.mi').length : 0, items: m ? Array.from(m.querySelectorAll('.mi')).map((x) => x.innerText.split('\\n')[0]) : [] }; })()`)
await evaluate(`(() => {
  const it = Array.from(document.querySelectorAll('.uis-menu .mi')).find((x) => x.innerText.includes('水平等间距'));
  it && it.click();
  return !!it;
})()`)
await sleep(600)
const distAfter = await evaluate(`(() => {
  const ids = ${JSON.stringify(picked.ids || [])};
  const box = ids.map((id) => { const el = document.querySelector('.uis-el[data-el="' + id + '"]'); const r = el.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right) } });
  box.sort((a, b) => a.l - b.l);
  return { n: box.length, gaps: box.slice(1).map((v, i) => v.l - box[i].r) };
})()`)
const distDbg = await evaluate(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}'); const row = (d.els || []).map((e) => [e.id, e.x, e.w]); const st = document.querySelector('.uis-foot'); return { row: ${JSON.stringify([])}.length ? [] : row.slice(0, 20), status: st ? st.innerText.replace(/\\n/g, ' ') : '' }; })()`)
console.log('distribute', JSON.stringify({ picked: picked.n || picked.err, menu: distMenu && distMenu.n, menuHas: (distMenu && distMenu.items || []).filter((x) => x.includes('等间距')), before: distBefore, after: distAfter, dbg: distDbg, log: await evaluate(`(() => window.__distLog || null)()`) }))
await shot('39-app-p9-shape-text.png')

// ── 5. PS 式取色器：点色块 → 拖动 → 实时变色 → 点外面关闭 ──
await evaluate(`(() => {
  const el = document.querySelector('.uis-canvas > .uis-el[style*="clip-path"]') || document.querySelector('.uis-canvas > .uis-el');
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.x + 10, clientY: r.y + 10, pointerId: 1 }));
  return true;
})()`)
await sleep(400)
await panelTop()
await evaluate(`(() => {
  const chip = document.querySelector('.uis-right .uis-cpk');
  chip && chip.click();
  return !!chip;
})()`)
await sleep(500)
const popOpen = await evaluate(`(() => {
  const p = document.querySelector('.uis-cpop');
  if (!p) return { open: false };
  const r = p.getBoundingClientRect();
  return { open: true, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], sv: !!p.querySelector('.sv'), hue: !!p.querySelector('.hue') };
})()`)
const svBox = await evaluate(`(() => { const s = document.querySelector('.uis-cpop .sv'); if (!s) return null; const r = s.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })()`)
const beforePick = await evaluate(`(() => {
  const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => e.style.clipPath);
  return el ? getComputedStyle(el).backgroundColor : null;
})()`)
if (svBox) {
  await mouse('mousePressed', svBox.x + 20, svBox.y + 20)
  await mouse('mouseMoved', svBox.x + Math.round(svBox.w * 0.7), svBox.y + Math.round(svBox.h * 0.4))
  await mouse('mouseReleased', svBox.x + Math.round(svBox.w * 0.7), svBox.y + Math.round(svBox.h * 0.4))
  await sleep(400)
}
const afterPick = await evaluate(`(() => {
  const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => e.style.clipPath);
  const p = document.querySelector('.uis-cpop');
  return { bg: el ? getComputedStyle(el).backgroundColor : null, stillOpen: !!p };
})()`)
await shot('40-app-p9-colorpicker.png')
await mouse('mousePressed', 620, 700)
await mouse('mouseReleased', 620, 700)
await sleep(400)
const closed = await evaluate(`(() => ({ pop: !!document.querySelector('.uis-cpop') }))()`)
console.log('picker', JSON.stringify({ popOpen, svBox, beforePick, afterPick, closed }))

await evaluate(`(async () => { try { await fetch('/dsh-ui-studio/export/info'); } catch (e) {} return true; })()`)
console.log('done')
cdp.close()
