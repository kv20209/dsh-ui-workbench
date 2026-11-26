// 修复验收：坐标兜底 / 双击复位 / 背景特效全量
// 用法：node ui-preview/test-fix3.mjs   （需 9422 上的 headless Edge）
import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const DOC_KEY = 'dsh-ui-studio:doc:v1'
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { try { await fetch('http://127.0.0.1:9422/json/close/' + t.id) } catch (e) {} }
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0; const pend = new Map(); const errs = []
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.method === 'Runtime.exceptionThrown') errs.push(((m.params.exceptionDetails.exception || {}).description || '').slice(0, 200))
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : null }
const check = (name, ok, extra) => console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra != null ? '  ' + JSON.stringify(extra) : ''))
const mouse = (type, x, y, o = {}) => send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'none', buttons: 0, clickCount: 0 }, o))
const key = async (k) => {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k })
}

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(2500)
await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
await send('Page.reload'); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(900)

// ---- 1. 造一个比画布还宽的元素（1200 > 900），验证对齐/方向键不再产生负坐标 ----
await ev("(function(){var n=document.querySelector('[data-add=\"shape:round\"]'); if(n) n.click(); return !!n})()")
await sleep(600)
const wide = await ev("(function(){try{var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));if(!d||!d.els||!d.els.length)return 'nodoc';var e=d.els[d.els.length-1];e.w=1200;e.h=120;e.x=20;e.y=30;localStorage.setItem('" + DOC_KEY + "',JSON.stringify(d));return {id:e.id,w:e.w,x:e.x,canvas:d.w}}catch(err){return 'ERR '+err.message}})()")
console.log('seeded', JSON.stringify(wide))
await send('Page.reload'); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(1000)

// 选中该元素：走图层面板（DOM 点击，绕开画布上可能的遮罩）
await ev("(function(){var t=Array.from(document.querySelectorAll('*')).filter(function(n){return n.children.length===0&&n.textContent.trim()==='图层'});if(t[0])t[0].click();return !!t[0]})()")
await sleep(500)
const rowClicked = await ev("(function(){var rows=Array.from(document.querySelectorAll('.uis-lrow'));if(!rows.length)return 'norows';rows[0].click();return rows[0].textContent.trim().slice(0,20)})()")
await sleep(500)
const sel = await ev("(function(){var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var s=document.querySelector('.uis-selbox');return {hasBox:!!s,count:d.els.length}})()")
console.log('rowClicked', rowClicked, 'selected', JSON.stringify(sel))

// 右栏 X 输入设成 500：元素宽 1200 > 画布 900，修复前会算成 -300，修复后应夹到 0
const xSet = await ev(`(function(){
  var flds=Array.from(document.querySelectorAll('.uis-fld'));
  var f=flds.find(function(n){var s=n.querySelector('span');return s && s.textContent.trim()==='X'});
  if(!f) return 'no-x-field';
  var inp=f.querySelector('input'); if(!inp) return 'no-input';
  var setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
  setter.call(inp,'500');
  inp.dispatchEvent(new Event('input',{bubbles:true}));
  return 'set';
})()`)
await sleep(1100)
const afterAlign = await ev("(function(){var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var e=d.els.find(function(x){return x.w===1200});return e?{x:e.x,w:e.w}:null})()")
console.log('xInput', xSet, 'afterAlign', JSON.stringify(afterAlign))
check('水平居中后 x 不为负', afterAlign && afterAlign.x >= 0, afterAlign)

// 方向键向右不应因「元素比画布宽」而变负
await key('ArrowRight'); await key('ArrowRight')
await sleep(400)
const afterKey = await ev("(function(){var d=JSON.parse(localStorage.getItem('" + DOC_KEY + "'));var e=d.els[d.els.length-1];return {x:e.x,y:e.y}})()")
check('方向键后 x 不为负', afterKey && afterKey.x >= 0, afterKey)

// ---- 2. 缩放与双击空白复位（走缩放角标按钮 + DOM dblclick，绕开遮罩）----
const before = await ev("(function(){var c=document.querySelector('.uis-canvas');var r=c.getBoundingClientRect();return {w:Math.round(r.width)}})()")
const zoomHits = await ev(`(function(){
  var bs=Array.from(document.querySelectorAll('.uis-zoombadge .zbtn'));
  var plus=bs.find(function(b){return b.textContent.trim()==='＋'});
  if(!plus) return 'no-plus';
  plus.click(); plus.click(); plus.click();
  return bs.length;
})()`)
await sleep(500)
const zoomed = await ev("(function(){var c=document.querySelector('.uis-canvas');var r=c.getBoundingClientRect();return {w:Math.round(r.width)}})()")
const dblHit = await ev(`(function(){
  var box=document.querySelector('.uis-canvasbox'); if(!box) return 'no-box';
  var r=box.getBoundingClientRect();
  var x=Math.round(r.x+8), y=Math.round(r.y+8);
  box.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,cancelable:true,clientX:x,clientY:y}));
  return 'sent';
})()`)
await sleep(600)
const after = await ev("(function(){var c=document.querySelector('.uis-canvas');var r=c.getBoundingClientRect();return {w:Math.round(r.width)}})()")
console.log('zoom', JSON.stringify({ before, zoomHits, zoomed, dblHit, after }))
check('缩放角标可放大', zoomed && before && zoomed.w > before.w + 3, { before: before && before.w, zoomed: zoomed && zoomed.w })
check('双击空白复位到适应窗口', after && before && Math.abs(after.w - before.w) <= 4, { before: before && before.w, after: after && after.w })

// 重置为干净文档再测背景特效（避免大元素占满画布、无法点空白取消选中）
await ev("localStorage.removeItem('" + DOC_KEY + "'); 1")
await send('Page.reload'); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(1200)

// ---- 3. 背景特效全量 ----
const fxInfo = await ev("(function(){var ss=Array.from(document.querySelectorAll('.uis-sect'));for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.replace(/\\s+/g,'').indexOf('背景特效')===0){var grid=ss[i].querySelector('.uis-fxg');var chips=grid?Array.from(grid.children):[];return {title:h.textContent.replace(/\\s+/g,' '),n:chips.length}}}return null})()")
console.log('fxSection', JSON.stringify(fxInfo))
const fxResult = await ev(`(async function(){
  var ss=Array.from(document.querySelectorAll('.uis-sect')); var sec=null;
  for(var i=0;i<ss.length;i++){var h=ss[i].querySelector('h4');if(h&&h.textContent.replace(/\\s+/g,'').indexOf('背景特效')===0){sec=ss[i];break}}
  if(!sec) return {err:'no-section'};
  var grid=sec.querySelector('.uis-fxg'); if(!grid) return {err:'no-grid'};
  var chips=Array.from(grid.children); var out=[];
  for(var i=0;i<chips.length;i++){
    var c=chips[i]; var name=c.textContent.trim(); c.click();
    // 闪烁类特效（闪电 260ms、波纹脉冲）需要多次采样取最大值
    var painted=0,w=0,h=0;
    for(var s=0;s<12;s++){
      await new Promise(function(r){setTimeout(r,90)});
      var cv=document.querySelector('.uis-fx canvas');
      if(!cv) continue;
      w=cv.width; h=cv.height;
      var g=cv.getContext('2d'); var d=g.getImageData(0,0,w,h).data; var n=0;
      for(var k=3;k<d.length;k+=16){ if(d[k]>0) n++ }
      if(n>painted) painted=n;
      if(painted>6 && s>=4) break;
    }
    out.push({name:name,painted:painted,w:w,h:h});
  }
  return {out:out};
})()`)
const rows = (fxResult && fxResult.out) || []
const bad = rows.filter((r) => !r.painted || r.painted < 3)
console.log('fx总览', JSON.stringify({ total: rows.length, failed: bad.length }))
if (bad.length) console.log('fx异常', JSON.stringify(bad.slice(0, 8)))
check('背景特效全部有像素输出', rows.length >= 20 && bad.length === 0, { total: rows.length, failed: bad.length })

console.log('errs', JSON.stringify(errs))
ws.close(); process.exit(0)
