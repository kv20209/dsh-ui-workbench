import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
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
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  fs.writeFileSync('ui-preview/shots/' + name, Buffer.from(r.data, 'base64'))
}
const clickBtn = async (label, scope) => {
  const box = await ev(`(function(){
    var root=document.querySelector(${JSON.stringify(scope || 'body')});
    var el=[].slice.call(root.querySelectorAll('.uis-btn')).filter(function(b){return b.textContent.trim()===${JSON.stringify(label)}})[0];
    if(!el) return null; var r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};
  })()`)
  if (!box) return false
  for (const type of ['mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 })
  return true
}

// 1) open panel if needed
const panel = await ev(`!!document.querySelector('.uis-canvas')`)
if (!panel) {
  await ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return /UI 工作台/.test(x.textContent)})[0]; if(b) b.click()})()`)
  await sleep(1200)
}
console.log('panel:', await ev(`!!document.querySelector('.uis-canvas')`))

// 2) open export dialog
await clickBtn('导出包', '.uis-top')
await sleep(900)
const dlg = await ev(`(function(){var m=document.querySelector('.uis-mcard'); if(!m) return null; return {h3:(m.querySelector('h3')||{}).textContent, opts:document.querySelectorAll('.uis-expchk').length, rows:m.querySelectorAll('.row').length}})()`)
console.log('dialog:', dlg)
await shot('69-v11-export-dialog.png')

// 3) first export
await clickBtn('开始导出', '.uis-mcard')
let msg1 = ''
for (let i = 0; i < 80; i++) {
  await sleep(1000)
  msg1 = (await ev(`(function(){var m=document.querySelector('.uis-mcard .msg'); return m?m.textContent:''})()`)) || ''
  if (/成功|失败/.test(msg1)) break
}
console.log('export#1:', msg1)
await shot('70-v11-export-done.png')

// 4) uncheck 说明.md then export again
const uncheck = await ev(`(function(){
  var ls=[].slice.call(document.querySelectorAll('.uis-expchk'));
  var lab=ls.filter(function(l){return /说明/.test(l.textContent)})[0];
  if(!lab) return 'no label';
  var cb=lab.querySelector('input'); cb.click(); return {checked:cb.checked, labels:ls.map(function(l){return l.textContent.trim()})}
})()`)
console.log('uncheck:', uncheck)
await sleep(400)
await clickBtn('开始导出', '.uis-mcard')
let msg2 = ''
for (let i = 0; i < 80; i++) {
  await sleep(1000)
  msg2 = (await ev(`(function(){var m=document.querySelector('.uis-mcard .msg'); return m?m.textContent:''})()`)) || ''
  if (/成功|失败/.test(msg2) && msg2 !== msg1) break
}
console.log('export#2:', msg2)

// 5) open folder
const opened = await clickBtn('打开文件夹', '.uis-expdone')
await sleep(700)
console.log('open-folder clicked:', opened, 'toast:', await ev(`(function(){var t=document.querySelector('.uis-toast');return t?t.textContent.trim():''})()`))

// 6) disk check
const dir = await ev(`(function(){var c=document.querySelector('.uis-expdone code');return c?c.textContent.trim():''})()`)
console.log('dir:', dir)
if (dir && fs.existsSync(dir)) {
  console.log('files:', fs.readdirSync(dir))
  const spec = JSON.parse(fs.readFileSync(path.join(dir, '规范.json'), 'utf8'))
  console.log('spec:', { version: spec.version, requirement: spec.requirement, generator: spec.generator, exportedAt: !!spec.exportedAt, groups: (spec.elements || []).filter((e) => e.group).length })
  const g = (spec.elements || []).filter((e) => e.group)[0]
  console.log('first group:', g && { name: g.name, children: (g.children || []).length, c0: g.children && g.children[0] })
  const md = fs.readFileSync(path.join(dir, '说明.md'), 'utf8')
  console.log('readme head:', md.split('\n').slice(0, 6))
}
await shot('71-v11-export-after.png')
ws.close()
process.exit(0)
