import fs from 'node:fs'
import path from 'node:path'

const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const mark = (name, ok, extra) => { results.push({ name, ok, extra }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' :: ' + extra : '')) }

const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { try { await fetch('http://127.0.0.1:9422/json/close/' + t.id) } catch (e) {} }
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0
const pend = new Map()
const errs = []
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return }
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.text || '') + ' ' + ((m.params.exceptionDetails.exception || {}).description || '').slice(0, 160))
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('console:' + m.params.args.map((a) => a.value || a.description || '').join(' ').slice(0, 160))
  if (m.method === 'Page.javascriptDialogOpening') ws.send(JSON.stringify({ id: ++id, method: 'Page.handleJavaScriptDialog', params: { accept: true, promptText: '回归测试页' } }))
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) { errs.push('eval:' + (r.result.exceptionDetails.text || '')) } return r.result && r.result.result ? r.result.result.value : null }

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(2800)

// 干净文档
await ev("localStorage.removeItem('dsh-ui-studio:doc:v1'); localStorage.removeItem('dsh-ui-studio:ai:v1'); 1")
await send('Page.reload'); await sleep(2600)

// 打开面板
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() });1")
await sleep(1600)
mark('打开面板', await ev("!!document.querySelector('.uis')"))

const tabs = await ev("Array.from(document.querySelectorAll('.uis-tab')).map(function(n){return n.textContent.trim()})")
mark('五个页签', JSON.stringify(tabs) === JSON.stringify(['预设', '组件', '动效库', '生成', '图层']), JSON.stringify(tabs))

const tab = async (name) => { await ev(`(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()===${JSON.stringify(name)}})[0]; if(t) t.click(); return 1})()`); await sleep(600) }

await tab('生成')
const aiVals = await ev("Array.from(document.querySelectorAll('[data-ai]')).map(function(n){return n.getAttribute('data-ai')+'='+n.value})")
mark('AI 默认预填', JSON.stringify(aiVals) === JSON.stringify(['url=http://127.0.0.1:11434/v1', 'model=qwen2.5', 'key=']), JSON.stringify(aiVals))

await tab('组件')
await sleep(300)
const before = await ev("document.querySelectorAll('.uis-canvas > .uis-el').length")
await ev("(function(){var c=document.querySelector('[data-add=\"rect\"]'); if(c) c.click(); return !!c})()")
await sleep(500)
const after = await ev("document.querySelectorAll('.uis-canvas > .uis-el').length")
mark('加矩形元素', after === before + 1, before + '->' + after)

// 元素拖动
const dragRes = await ev(`(function(){
  var els=document.querySelectorAll('.uis-canvas > .uis-el'); var e=els[els.length-1];
  var r=e.getBoundingClientRect(); var x=r.left+r.width/2, y=r.top+r.height/2;
  var o={bubbles:true,clientX:x,clientY:y,button:0,buttons:1};
  e.dispatchEvent(new PointerEvent('pointerdown',o));
  window.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:x+60,clientY:y+40,buttons:1}));
  window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:x+60,clientY:y+40}));
  return e.getAttribute('data-el')
})()`)
await sleep(600)
const moved = await ev(`(function(){var e=document.querySelector('[data-el="${dragRes}"]'); if(!e) return null; return e.style.left+','+e.style.top})()`)
mark('拖动元素', !!moved && moved !== '0px,0px', String(moved))

// 撤销
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-btn')).filter(function(n){return n.getAttribute('title')&&n.getAttribute('title').indexOf('撤销（Ctrl')===0})[0]; if(b) b.click(); return !!b})()")
await sleep(500)
const undoLeft = await ev(`(function(){var e=document.querySelector('[data-el="${dragRes}"]'); return e?e.style.left:'gone'})()`)
mark('Ctrl+Z 撤销', undoLeft === '0px' || undoLeft === 'gone', String(undoLeft))

// 选区 + 颜色
await ev(`(function(){var e=document.querySelector('[data-el="${dragRes}"]'); var r=e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+5,clientY:r.top+5,button:0})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 1})()`)
await sleep(500)
await ev("(function(){var s=document.querySelectorAll('.uis-sw'); if(s[1]) s[1].click(); return s.length})()")
await sleep(500)
const bg = await ev(`(function(){var e=document.querySelector('[data-el="${dragRes}"]'); return e?getComputedStyle(e).getPropertyValue('--elbg').trim():''})()`)
mark('改颜色', !!bg && bg !== '', String(bg))

// 动效
await tab('动效库')
await ev("(function(){var a=document.querySelector('[data-anim=\"fadeIn\"]'); if(a) a.click(); return !!a})()")
await sleep(700)
const anim1 = await ev(`(function(){var e=document.querySelector('[data-el="${dragRes}"]'); return e?getComputedStyle(e).animationName:''})()`)
mark('应用动效', String(anim1).indexOf('uis-fadeIn') >= 0, String(anim1))
await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tgl')).filter(function(n){return n.textContent.indexOf('点击时')>=0})[0]; if(t) t.click(); var e=Array.from(document.querySelectorAll('.uis-tgl')).filter(function(n){return n.textContent.indexOf('进入时')>=0})[0]; if(e) e.click(); return 1})()")
await sleep(600)
const anim2 = await ev(`(function(){var e=document.querySelector('[data-el="${dragRes}"]'); return e?getComputedStyle(e).animationName:''})()`)
mark('点击时才播（进入不播）', String(anim2) === 'none', String(anim2))


// 图层 & 组
await tab('图层')
await sleep(400)
const rows = await ev("document.querySelectorAll('.uis-lrow[data-lay-el]').length")
mark('图层行渲染', rows > 0, 'rows=' + rows)
await ev("(function(){var r=document.querySelectorAll('.uis-lrow[data-lay-el]'); r[0].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); r[1] && r[1].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,shiftKey:true})); window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 1})()")
await sleep(500)
await ev("(function(){var b=document.querySelector('[data-lay-act=\"mkgrp\"]'); if(b) b.click(); return !!b})()")
await sleep(700)
const groups = await ev("document.querySelectorAll('.uis-lrow.grp').length")
mark('多选建组', groups >= 1, 'groups=' + groups)

// 多选语义
await tab('组件'); await sleep(400)
const ms = await ev(`(function(){
  var els=document.querySelectorAll('.uis-canvas > .uis-el');
  function tap(i, mod){ var e=els[i]; var r=e.getBoundingClientRect(); var o={bubbles:true,clientX:r.left+5,clientY:r.top+5,button:0,shiftKey:!!(mod&&mod.shift),ctrlKey:!!(mod&&mod.ctrl)}; e.dispatchEvent(new PointerEvent('pointerdown',o)); window.dispatchEvent(new PointerEvent('pointerup',o)) }
  tap(0); var a=document.querySelectorAll('.is-msel').length
  tap(1,{shift:true}); var b=document.querySelectorAll('.is-msel').length
  tap(1,{ctrl:true}); var c=document.querySelectorAll('.is-msel').length
  var w=document.querySelector('.uis-canvaswrap'); var r=w.getBoundingClientRect(); var o2={bubbles:true,clientX:r.left+4,clientY:r.top+4}; w.dispatchEvent(new PointerEvent('pointerdown',o2)); window.dispatchEvent(new PointerEvent('pointerup',o2)); var d=document.querySelectorAll('.is-msel').length
  return [a,b,c,d].join(',')
})()`)
await sleep(400)
mark('Shift 追加 / Ctrl 移除 / 空白清空', String(ms) === '0,2,1,0', String(ms))

// 页 & 弹窗（放在最后，避免切页影响前面的元素测试）
await ev("(function(){var b=document.querySelector('.uis-pagetab.add'); if(b) b.click(); return !!b})()")
await sleep(800)
const pages = await ev("document.querySelectorAll('.uis-pagetab').length")
mark('新建画布页', pages >= 2, 'pagetabs=' + pages)

// 预览
await ev("(function(){var b=document.querySelector('.uis-btn.pv'); if(b) b.click(); return !!b})()")
await sleep(700)
const pvOn = await ev("!!document.querySelector('.uis.is-pv')")
await ev("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))")
await sleep(500)
const pvOff = await ev("!document.querySelector('.uis.is-pv')")
mark('预览进入 / Esc 退出', !!pvOn && !!pvOff, 'on=' + pvOn + ' off=' + pvOff)

// 导出
const outDir = 'C:/Users/Administrator/Desktop/dsh-ui-studio-导出'
await ev("(function(){var b=document.querySelector('.uis-btn.primary'); if(b) b.click(); return !!b})()")
await sleep(1200)
const dlg = await ev("!!document.querySelector('.uis-modal')")
await ev("Array.from(document.querySelectorAll('.uis-modal *')).forEach(function(n){ if(n.textContent.trim()==='开始导出') n.click() })")
await sleep(3500)
const msg = await ev("document.querySelector('.uis-modal') ? document.querySelector('.uis-modal').innerText.replace(/\\n+/g,' | ') : 'closed'")
mark('导出弹窗出现', !!dlg)
mark('导出执行', String(msg).indexOf('导出成功') >= 0, String(msg).slice(0, 120))
const idx = path.join(outDir, 'index.html')
const hasIndex = fs.existsSync(idx)
mark('导出文件落盘', hasIndex, hasIndex ? fs.statSync(idx).size + 'B' : 'missing')
if (hasIndex) {
  const html = fs.readFileSync(idx, 'utf8')
  mark('导出包含跳转/切页能力', html.indexOf('data-page') >= 0 && html.indexOf('uis-pgin') >= 0)
}

mark('运行期无 JS 异常', errs.length === 0, JSON.stringify(errs.slice(0, 3)))
const fails = results.filter((r) => !r.ok).length
console.log('SUMMARY ' + (results.length - fails) + '/' + results.length + ' passed')
fs.writeFileSync(new URL('./release-report.json', import.meta.url), JSON.stringify(results, null, 2))
ws.close(); process.exit(0)
