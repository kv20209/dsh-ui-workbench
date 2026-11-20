// P10 验收（CR-08）：空白容器（合并图片/插槽）+ 图形扩充（不堆叠）+ 动效软提醒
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

async function addByAttr(attr) {
  const ok = await evaluate(`(() => { const t = document.querySelector('.uis-lscroll [data-add="${attr}"]'); if (t) t.click(); return !!t; })()`)
  await sleep(600)
  return ok
}

await openPanel()
await evaluate(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1'); } catch (e) {} return true; })()`)
await openPanel()

// ── 1. 左侧面板：基础 4 个（矩形/文字/按钮/容器），无图片/插槽；形状 9 个 ──
const palette = await evaluate(`(() => {
  const all = Array.from(document.querySelectorAll('.uis-lscroll [data-add]'));
  const adds = all.map((x) => x.getAttribute('data-add'));
  const shapeCards = document.querySelectorAll('.uis-lscroll [data-add^="shape:"]');
  const s3 = document.querySelector('.uis-grid.s3');
  const cols = s3 ? getComputedStyle(s3).gridTemplateColumns.split(' ').length : 0;
  return {
    adds,
    hasImage: adds.includes('image'),
    hasSlot: adds.includes('slot'),
    baseCards: document.querySelectorAll('.uis-lscroll .uis-comp:not(.sm)').length,
    shapeCount: shapeCards.length,
    shapeCols: cols,
    csub: (document.querySelector('.uis-lscroll .uis-csub') || {}).textContent || '',
  };
})()`)
console.log('palette', JSON.stringify(palette))

// ── 2. 加容器 → 填充切到「插槽」→ 画布出现 e-slot；再切「空白」→ 消失 ──
const addedContainer = await addByAttr('container')
const fillSect = await evaluate(`(() => {
  const h = Array.from(document.querySelectorAll('.uis-right h4')).map((x) => x.textContent);
  const sect = Array.from(document.querySelectorAll('.uis-right .uis-sect')).find((s) => ((s.querySelector('h4') || {}).textContent || '').indexOf('容器填充') === 0);
  const segs = sect ? Array.from(sect.querySelectorAll('.uis-mini3 > *')).map((x) => x.textContent) : [];
  return { heads: h, hasFill: !!sect, segs };
})()`)
console.log('container', JSON.stringify({ addedContainer, fillSect }))

async function pickFill(label) {
  await evaluate(`(() => {
    const sect = Array.from(document.querySelectorAll('.uis-right .uis-sect')).find((s) => ((s.querySelector('h4') || {}).textContent || '').indexOf('容器填充') === 0);
    const it = Array.from(sect.querySelectorAll('.uis-mini3 > *')).find((x) => (x.textContent || '').trim() === '${label}');
    it && it.click();
    return !!it;
  })()`)
  await sleep(600)
}

await pickFill('插槽')
const slotState = await evaluate(`(() => {
  const el = document.querySelector('.uis-canvas > .uis-el.is-sel');
  const sec = Array.from(document.querySelectorAll('.uis-right .uis-sect')).find((s) => ((s.querySelector('h4') || {}).textContent || '').indexOf('容器填充') === 0);
  const roles = sec ? Array.from(sec.querySelectorAll('.uis-btn')).map((x) => x.textContent) : [];
  const inputs = sec ? Array.from(sec.querySelectorAll('input')).map((x) => x.value) : [];
  return { hasSlot: !!(el && el.querySelector('.e-slot')), slotText: el && el.querySelector('.e-slot') ? el.querySelector('.e-slot b').textContent : null, buttons: roles, inputs };
})()`)
console.log('fill-slot', JSON.stringify(slotState))
await shot('41-app-p10-container.png')

await pickFill('空白')
const cleared = await evaluate(`(() => { const el = document.querySelector('.uis-canvas > .uis-el.is-sel'); return { hasSlot: !!(el && el.querySelector('.e-slot')) }; })()`)
console.log('fill-none', JSON.stringify(cleared))

// ── 3. 图形扩充：五角星 / 菱形 的裁剪路径（10 点 / 4 点）──
await addByAttr('shape:star')
const star = await evaluate(`(() => {
  const el = document.querySelector('.uis-canvas > .uis-el.is-sel');
  if (!el) return null;
  const clip = el.style.clipPath || getComputedStyle(el).clipPath;
  return { clip, points: (clip.match(/%/g) || []).length / 2, shape: JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}').els.slice(-1)[0].props };
})()`)
await addByAttr('shape:diamond')
const diamond = await evaluate(`(() => {
  const el = document.querySelector('.uis-canvas > .uis-el.is-sel');
  if (!el) return null;
  const clip = el.style.clipPath || getComputedStyle(el).clipPath;
  return { clip, points: (clip.match(/%/g) || []).length / 2 };
})()`)
const typePills = await evaluate(`(() => {
  const sect = Array.from(document.querySelectorAll('.uis-right .uis-sect')).find((s) => ((s.querySelector('h4') || {}).textContent || '').indexOf('形状') === 0);
  if (!sect) return null;
  const g = sect.querySelector('.uis-mini5');
  return { items: Array.from(g.querySelectorAll('*')).map((x) => x.textContent), cols: getComputedStyle(g).gridTemplateColumns.split(' ').length };
})()`)
console.log('shapes', JSON.stringify({ star, diamond, typePills }))
await shot('42-app-p10-shapes.png')

// ── 4. 旧文档迁移：塞一个 image 元素 → 刷新后应变成容器 ──
await evaluate(`(() => {
  const key = 'dsh-ui-studio:doc:v1';
  const d = JSON.parse(localStorage.getItem(key));
  d.els.push({ id: 'el-legacy-img', kind: 'image', name: '旧图片', x: 40, y: 40, w: 120, h: 90, style: { border: '1px dashed #b9c4d6' }, props: {} });
  d.els.push({ id: 'el-legacy-slot', kind: 'slot', name: '旧插槽', x: 200, y: 40, w: 200, h: 100, style: {}, props: {} });
  localStorage.setItem(key, JSON.stringify(d));
  return d.els.length;
})()`)
await openPanel()
const migrated = await evaluate(`(() => {
  const imgEl = document.querySelector('.uis-el[data-el="el-legacy-img"]');
  const slotEl = document.querySelector('.uis-el[data-el="el-legacy-slot"]');
  return {
    imgKindDom: imgEl ? (imgEl.getAttribute('data-kind') || 'no-attr') : 'missing',
    slotKindDom: slotEl ? (slotEl.getAttribute('data-kind') || 'no-attr') : 'missing',
    slotRender: !!(slotEl && slotEl.querySelector('.e-slot')),
    imgRender: !!(imgEl && imgEl.querySelector('.e-fit')),
  };
})()`)
console.log('migrate', JSON.stringify(migrated))

// ── 5. FR-8e 软提醒：8 个元素已有动效时，再应用应提示「已有 8 个元素带动效」──
await evaluate(`(() => {
  const key = 'dsh-ui-studio:doc:v1';
  const d = JSON.parse(localStorage.getItem(key));
  d.els.slice(0, 8).forEach((e) => { e.style = Object.assign({}, e.style || {}, { anim: 'fadeIn', animDur: 400 }); });
  localStorage.setItem(key, JSON.stringify(d));
  return true;
})()`)
await openPanel()
await evaluate(`(() => {
  const el = document.querySelector('.uis-canvas > .uis-el');
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: Math.round(r.x + 8), clientY: Math.round(r.y + 8), pointerId: 1 }));
  return true;
})()`)
await sleep(500)
await evaluate(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab,.uis-tabs > *')).find((x) => (x.textContent || '').trim() === '动效库'); t && t.click(); return true; })()`)
await sleep(600)
await evaluate(`(() => { const c = document.querySelector('[data-anim="fadeIn"]'); c && c.click(); return !!c; })()`)
await sleep(1600)
const toast = await evaluate(`(() => {
  const t = document.querySelector('.uis-toast');
  return { text: t ? t.innerText.replace(/\\n/g, ' ') : null, els: JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}').els.filter((e) => e.style && e.style.anim).length };
})()`)
console.log('fr8e', JSON.stringify(toast))

console.log('done')
cdp.close()
