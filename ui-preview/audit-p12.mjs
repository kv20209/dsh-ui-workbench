// P12 体检：盘点界面上的可点击项，并逐个检查“有没有反应”。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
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
        const { res, rej } = pending.get(msg.id); pending.delete(msg.id)
        msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result)
      }
    })
    ws.addEventListener('error', (e) => reject(new Error('ws ' + e.message)))
    ws.addEventListener('open', () => resolve({
      send(method, params = {}) {
        return new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
      },
      close() { ws.close() },
    }))
  })
}

const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })

const errors = []
cdp.send('Log.enable').catch(() => {})
const evaluate = async (expression) => {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 400))
  return r.result.value
}

async function openPanel() {
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(9000)
  await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true; })()`)
  await sleep(800)
  await evaluate(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
  await sleep(2500)
}

await openPanel()
await evaluate(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1'); } catch (e) {} return true; })()`)
await openPanel()

// 1) 界面可点击项清单（带 data-* 的 + 顶栏按钮）
const inventory = await evaluate(`(() => {
  const out = [];
  document.querySelectorAll('.uis-root [data-add],.uis-root [data-anim],.uis-root [data-fav],.uis-root [data-cat],.uis-root [data-newanim],.uis-root [data-impanim],.uis-root [data-expanim],.uis-root [data-cust],.uis-root [data-custdel],.uis-root [data-lay-act],.uis-root [data-align]').forEach((el) => {
    out.push({ kind: Object.keys(el.dataset).join(','), text: (el.innerText||'').trim().slice(0,20) });
  });
  const tops = Array.from(document.querySelectorAll('.uis-top button, .uis-pages button, .uis-top .uis-pill')).map((b) => (b.innerText||'').trim().slice(0,14));
  return { counts: out.length, sample: out.slice(0, 40), tops };
})()`)
console.log('INVENTORY', JSON.stringify(inventory))

// 2) 逐项“有没有反应”检查：点一下，看状态是否有变化
async function clickText(sel, text) {
  return evaluate(`(() => {
    const el = Array.from(document.querySelectorAll('${sel}')).find((n) => (n.innerText||'').trim() === '${text}');
    if (!el) return 'missing';
    el.click(); return 'clicked';
  })()`)
}

const results = {}

// 顶栏：预览 / 动效播放
results.previewBefore = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-top button')).find((x)=>(x.innerText||'').trim()==='预览'); if(!b) return 'missing'; b.click(); return 'clicked'; })()`)
await sleep(700)
results.previewAfter = await evaluate(`(() => ({ previewOn: !!document.querySelector('.uis-canvas.is-preview'), tip: (document.querySelector('.uis-toast')||{}).textContent }))()`)

// 动效播放开关
results.playingToggle = await evaluate(`(() => {
  const b = Array.from(document.querySelectorAll('.uis-top button, .uis-top .uis-playwrap')).find((x)=>(x.innerText||'').includes('动效播放'));
  if (!b) return 'missing';
  b.click();
  return 'clicked';
})()`)
await sleep(500)
results.playingState = await evaluate(`(() => ({ nomotion: !!document.querySelector('.uis-canvas.nomotion'), label: (Array.from(document.querySelectorAll('.uis-top button')).map(x=>(x.innerText||'').trim()).filter(Boolean)) }))()`)

// 图层：绑定所选 / 解绑 / 删除 三个按钮是否存在且可用
results.layerBar = await evaluate(`(() => Array.from(document.querySelectorAll('.uis-laybar button, .uis-laybar .btn')).map((b) => ({ text: (b.innerText||'').trim(), disabled: b.disabled || b.classList.contains('off') })))()`)

// 左栏各 tab 是否有内容
results.tabs = await evaluate(`(() => {
  const out = {};
  ['组件','动效库','我的','图层'].forEach((t) => {
    const tab = Array.from(document.querySelectorAll('.uis-tabs button, .uis-tabs .tab')).find((b)=>(b.innerText||'').trim()===t);
    if (!tab) { out[t] = 'missing-tab'; return; }
    tab.click();
    out[t] = (document.querySelector('.uis-lpanel')||{}).innerText ? 'ok' : 'empty';
  });
  return out;
})()`)

// 文本内容：双击按钮就地编辑 → 是否出现输入框
results.inlineEdit = await evaluate(`(() => {
  const el = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => e.querySelector('.e-btn'));
  if (!el) return 'no-button';
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, clientX: r.x+10, clientY: r.y+10 }));
  return 'dblclicked';
})()`)
await sleep(600)
results.inlineEditState = await evaluate(`(() => ({ hasInput: !!document.querySelector('.uis-edit') }))()`)

// 导出弹窗：打开 → 是否列出文件
results.exportDialog = await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-top button')).find((x)=>(x.innerText||'').trim()==='导出包'); if(!b) return 'missing'; b.click(); return 'clicked'; })()`)
await sleep(1200)
results.exportState = await evaluate(`(() => { const m = document.querySelector('.uis-modal'); return { open: !!m, title: m ? (m.querySelector('h3')||{}).innerText : null, files: m ? Array.from(m.querySelectorAll('li,.uis-file')).length : 0 }; })()`)
await evaluate(`(() => { const b = Array.from(document.querySelectorAll('.uis-modal button')).find((x)=>(x.innerText||'').trim()==='关闭'); if (b) b.click(); return true; })()`)
await sleep(400)

// 页签：新建 → 改名（双击）→ 右键删除
results.pages = await evaluate(`(() => {
  const add = Array.from(document.querySelectorAll('.uis-pages button')).find((b) => (b.innerText||'').trim() === '+');
  if (!add) return { add: 'missing' };
  add.click();
  return { add: 'clicked' };
})()`)
await sleep(700)
results.pagesAfter = await evaluate(`(() => Array.from(document.querySelectorAll('.uis-pagetab')).map((b) => (b.innerText||'').trim()))()`)

// 容器：加一个 → 容器填充是否为三种
results.container = await evaluate(`(() => {
  const c = document.querySelector('[data-add="container"]');
  if (!c) return 'missing';
  c.click();
  return 'clicked';
})()`)
await sleep(700)
results.containerFill = await evaluate(`(() => {
  const heads = Array.from(document.querySelectorAll('.rbody h4, .uis-right h4')).map((h) => (h.innerText||'').trim());
  return { hasFill: heads.some((h) => h.indexOf('容器填充') === 0), heads: heads.slice(0, 8) };
})()`)

// 收尾：把面板文本里出现“P2 接/P3 接/TODO/敬请期待”的位置列出来
results.stubs = await evaluate(`(() => {
  const txt = (document.querySelector('.uis-root')||{}).innerText || '';
  const hits = [];
  ['P2 接','P3 接','P4 接','TODO','敬请期待','暂未','待实现','未实现'].forEach((w) => { if (txt.indexOf(w) >= 0) hits.push(w); });
  return hits;
})()`)

console.log('RESULTS', JSON.stringify(results, null, 1))
console.log('done')
cdp.close()
