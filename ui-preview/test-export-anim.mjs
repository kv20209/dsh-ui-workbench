import fs from 'node:fs'
import http from 'node:http'
const COOKIE = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const get = (p) =>
  new Promise((res, rej) =>
    http
      .get('http://127.0.0.1:9422' + p, (r) => {
        let d = ''
        r.on('data', (c) => (d += c))
        r.on('end', () => res(JSON.parse(d)))
      })
      .on('error', rej),
  )

async function connect() {
  const tab = (await get('/json/list')).filter((t) => t.type === 'page')[0]
  const ws = new WebSocket(tab.webSocketDebuggerUrl)
  let id = 0
  const pend = new Map()
  const send = (m, p) =>
    new Promise((r) => {
      const i = ++id
      pend.set(i, r)
      ws.send(JSON.stringify({ id: i, method: m, params: p || {} }))
    })
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pend.has(m.id)) {
      pend.get(m.id)(m.result)
      pend.delete(m.id)
    }
  }
  await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
  await send('Runtime.enable')
  await send('Page.enable')
  const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value
  const shot = async (name, opts) => {
    const r = await send('Page.captureScreenshot', Object.assign({ format: 'png', captureBeyondViewport: false }, opts || {}))
    fs.writeFileSync('ui-preview/shots/' + name, Buffer.from(r.data, 'base64'))
  }
  const clickBox = async (b) => {
    for (const type of ['mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 })
  }
  const clickReact = async (sel, label) => {
    const expr =
      '(function(sel,lab){' +
      'var els=[].slice.call(document.querySelectorAll(sel));' +
      'var el=null;for(var i=0;i<els.length;i++){if(!lab||els[i].textContent.trim()===lab){el=els[i];break}}' +
      'if(!el)return {ok:false,why:1};' +
      'var k=Object.keys(el).filter(function(x){return x.indexOf("__reactProps")===0})[0];' +
      'if(!k)return {ok:false,why:2};' +
      'var p=el[k];if(!p||typeof p.onClick!=="function")return {ok:false,why:3};' +
      'try{p.onClick({})}catch(e){return {ok:false,why:String(e&&e.message)}}' +
      'return {ok:true};' +
      '})(' + JSON.stringify(sel) + ',' + JSON.stringify(label || '') + ')'
    const out = await ev(expr)
    console.log('[clickReact]', sel, label, JSON.stringify(out))
    return !!(out && out.ok)
  }
  const rect = async (sel, label) => {
    const b = await ev(`(function(){
      var els=[].slice.call(document.querySelectorAll(${JSON.stringify(sel)}));
      var lab=${JSON.stringify(label || '')};
      var el=null;
      for(var i=0;i<els.length;i++){ if(!lab || els[i].textContent.trim()===lab){ el=els[i]; break } }
      if(!el) return null;
      var r=el.getBoundingClientRect();
      return {x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height, n:els.length};
    })()`)
    if (!b) console.log('[rect miss]', sel, label)
    return b
  }
  const nav = async (url) => {
    await send('Page.navigate', { url })
    await sleep(2200)
  }
  return { send, ev, shot, clickBox, clickReact, rect, nav, ws }
}

const FIXTURE = {
  pageId: 'p1',
  pageName: '导出测试',
  w: 900,
  h: 640,
  bg: '#ffffff',
  fx: 'none',
  bgImg: null,
  auto: null,
  modal: false,
  layGroups: [],
  presets: [],
  theme: { main: '#2f5fd0', sub: '#4f7cff', bg: '#f6f8fc', text: '#243044' },
  pages: [
    {
      id: 'p1',
      name: '导出测试',
      w: 900,
      h: 640,
      bg: '#ffffff',
      fx: 'none',
      bgImg: null,
      auto: null,
      modal: false,
      els: [],
    },
    {
      id: 'p2',
      name: '第二页',
      w: 900,
      h: 640,
      bg: '#ffffff',
      fx: 'none',
      bgImg: null,
      auto: null,
      modal: false,
      els: [
        { id: 't2', kind: 'text', name: '第二页文字', x: 40, y: 40, w: 300, h: 26, style: {}, props: { text: '这是第二页的内容' } },
        { id: 'b3', kind: 'button', name: '回第一页', x: 40, y: 90, w: 120, h: 32, style: { link: { mode: 'page', page: 'p1' } }, props: { text: '回第一页' } },
      ],
    },
    {
      id: 'm1',
      name: '弹窗1',
      w: 360,
      h: 220,
      bg: '#ffffff',
      fx: 'none',
      bgImg: null,
      auto: null,
      modal: true,
      els: [
        { id: 'm-t', kind: 'text', name: '弹窗标题', x: 24, y: 24, w: 240, h: 26, style: {}, props: { text: '确认删除这条记录？' } },
        { id: 'm-b', kind: 'button', name: '确认按钮', x: 24, y: 150, w: 100, h: 32, style: {}, props: { text: '确定删除' } },
      ],
    },
  ],
  els: [
    { id: 'h1', kind: 'head', name: '标题栏', x: 0, y: 0, w: 900, h: 56, style: {}, props: { title: '导出测试' } },
    { id: 't1', kind: 'text', name: '多行文字', x: 24, y: 84, w: 300, h: 47, style: { size: 14, anim: 'fadeUp', animDur: 700, animDelay: 120, animClick: true }, props: { text: '第一行文字\n第二行文字' } },
    {
      id: 'b1',
      kind: 'button',
      name: '打开弹窗',
      x: 24,
      y: 140,
      w: 120,
      h: 32,
      style: { link: { mode: 'modal', modal: 'm1' } },
      props: { text: '打开弹窗' },
    },
    {
      id: 'b2',
      kind: 'button',
      name: '去第二页',
      x: 164,
      y: 140,
      w: 120,
      h: 32,
      style: { link: { mode: 'page', page: 'p2' } },
      props: { text: '去第二页' },
    },
  ],
}

const c = await connect()
// seed fixture on app origin
await c.nav('http://127.0.0.1:60661')
await c.ev(`localStorage.setItem('dsh-ui-studio:doc:v1', ${JSON.stringify(JSON.stringify(FIXTURE))})`)
await c.send('Page.reload')
await sleep(2500)
await c.ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return /UI 工作台/.test(x.textContent)})[0]; if(b&&!document.querySelector('.uis-canvas')) b.click()})()`)
await sleep(1500)
console.log('panel:', await c.ev(`!!document.querySelector('.uis-canvas')`), 'tabs:', await c.ev(`document.querySelectorAll('.uis-pagetab').length`))

// export
console.log('dom:', await c.ev(`(function(){return {btns:document.querySelectorAll('.uis-btn').length, top:document.querySelectorAll('.uis-top').length, canvas:document.querySelectorAll('.uis-canvas').length}})()`))
console.log('labels:', await c.ev(`(function(){return [].slice.call(document.querySelectorAll('.uis-btn')).map(function(b){return [JSON.stringify(b.textContent), b.className]})})()`))
let btn = await c.rect('.uis-top .uis-btn', '导出包')
if (!btn) btn = await c.rect('.uis-btn', '导出包')
console.log('export btn:', btn)
if (!btn) { c.ws.close(); process.exit(1) }
await c.clickReact('.uis-btn', '导出包')
await sleep(900)
console.log('dialog:', await c.ev(`(function(){var m=document.querySelector('.uis-mcard'); if(!m) return null; return {opts:document.querySelectorAll('.uis-expchk').length}})()`))
const go = (await c.rect('.uis-mcard .uis-btn', '开始导出')) || (await c.rect('.uis-mcard .foot .uis-btn.primary'))
await c.clickBox(go)
let msg = ''
for (let i = 0; i < 90; i++) {
  await sleep(1000)
  msg = (await c.ev(`(function(){var m=document.querySelector('.uis-mcard .msg');return m?m.textContent:''})()`)) || ''
  if (/成功|失败/.test(msg)) break
}
console.log('export:', msg)
await c.shot('72-v11-export-fixture.png')

const dir = (await c.ev(`(function(){var x=document.querySelector('.uis-expdone code');return x?x.textContent.trim():''})()`)) || ''
const spec = JSON.parse(fs.readFileSync(dir + '\\规范.json', 'utf8'))
console.log('spec pages:', spec.pages.map((p) => p.name + (p.modal ? '(弹窗)' : '') + ':' + p.elements))
console.log('spec links:', JSON.stringify(spec.links))

// open exported file and verify runtime
const url = 'file:///' + dir.replace(/\\/g, '/') + '/index.html'
await c.nav(url)
await c.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 780, deviceScaleFactor: 1, mobile: false })
await sleep(400)
console.log('exported title:', await c.ev(`document.title`), 'pages:', await c.ev(`document.querySelectorAll('.uis-page').length`))
console.log('text wrap:', await c.ev(`(function(){var e=document.querySelector('[data-el="t1"]');return e?{h:e.clientHeight,txt:e.textContent}:null})()`))
await c.shot('73-v11-export-page1.png')
// click 打开弹窗
const mb = await c.rect('[data-el="b1"]')
await c.clickBox(mb)
await sleep(600)
console.log('modal open:', await c.ev(`document.querySelectorAll('.uis-popwrap').length`), await c.ev(`(function(){var w=document.querySelector('.uis-popwrap');return w?w.textContent.trim().slice(0,40):''})()`))
await c.shot('74-v11-export-modal.png')
await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await sleep(400)
console.log('modal closed:', await c.ev(`document.querySelectorAll('.uis-popwrap').length`))
// click 去第二页
const pb = await c.rect('[data-el="b2"]')
await c.clickBox(pb)
await sleep(600)
console.log('page2 visible:', await c.ev(`(function(){var s=document.querySelector('[data-page="p2"]');return s?getComputedStyle(s).display:'missing'})()`))
await c.shot('75-v11-export-page2.png')
await sleep(300)

// ---- animation export checks ----
const html = fs.readFileSync(dir + '\\index.html', 'utf8')
console.log('keyframes fadeUp:', html.indexOf('@keyframes uis-fadeUp') >= 0, '| total kf:', (html.match(/@keyframes uis-/g) || []).length)
const t1tag = (html.match(/<div class="uis-el"[^>]*data-el="t1"[^>]*>/) || [''])[0]
console.log('t1 anim name:', /animation-name:\s*uis-fadeUp/.test(t1tag), '| dur:', /animation-duration:\s*700ms/.test(t1tag), '| delay:', /animation-delay:\s*120ms/.test(t1tag))
console.log('t1 attrs:', /data-anim-enter="1"/.test(t1tag), /data-anim-click="1"/.test(t1tag))

await c.nav(url)
await c.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 780, deviceScaleFactor: 1, mobile: false })
await sleep(500)
await c.clickBox(await c.rect('[data-el="b2"]'))
await sleep(400)
await c.clickBox(await c.rect('[data-el="b3"]'))
await sleep(340)
console.log('replay currentTime:', await c.ev("(function(){var e=document.querySelector('[data-el=\"t1\"]');var as=e.getAnimations();return as.length?Math.round(as[0].currentTime):-1})()"))
await c.shot('78-v11-export-anim.png')
await sleep(700)
await c.shot('79-v11-export-anim-done.png')

await c.clickBox(await c.rect('[data-el="t1"]'))
await sleep(120)
console.log('click replay:', await c.ev("(function(){var e=document.querySelector('[data-el=\"t1\"]');var as=e.getAnimations();return {n:getComputedStyle(e).animationName,t:as.length?Math.round(as[0].currentTime):-1}})()"))
c.ws.close()
process.exit(0)
