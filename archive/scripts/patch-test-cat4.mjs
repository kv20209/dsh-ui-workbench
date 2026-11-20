import fs from 'node:fs'
const F = 'ui-preview/test-cat4.mjs'
let s = fs.readFileSync(F, 'utf8')

// 1) 改用 data-lay-el 行选中两个元素
s = s.replace(
  `const els = await ev(\`(function(){
  var es=[...document.querySelectorAll('.uis-el')];`,
  `const els = await ev(\`(function(){
  var es=[...document.querySelectorAll('.uis-el')];`,
)

const oldPick = `const head = els.slice().sort((a, b) => a.top - b.top)[0]
const side = els.slice().sort((a, b) => b.h * b.w - a.h * a.w)[0]
console.log('pick head', head && { x: head.x, y: head.y, w: head.w, h: head.h }, 'side', side && { x: side.x, y: side.y, w: side.w, h: side.h })
await click(head.x, head.y, false)
await click(side.x, side.y, true)`

const newPick = `// 走图层行（shift 点行 = 多选）
const layTab2 = await ev(\`(function(){
  var b=[...document.querySelectorAll('.uis-tabs button, .uis-tab')].find(function(x){return (x.textContent||'').trim()==='图层'});
  if(!b) return null; var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()\`)
if (layTab2) { await click(layTab2.x, layTab2.y); await sleep(500) }
const rows2 = await ev(\`(function(){
  var rs=[...document.querySelectorAll('[data-lay-el]')].filter(function(e){return e.getBoundingClientRect().height>16});
  return rs.slice(0,2).map(function(e){var r=e.getBoundingClientRect();return {id:e.getAttribute('data-lay-el'), x:r.left+80, y:r.top+r.height/2, t:(e.textContent||'').trim().slice(0,10)}})
})()\`)
console.log('layer rows', rows2)
if (rows2.length >= 2) {
  await click(rows2[0].x, rows2[0].y, false)
  await click(rows2[1].x, rows2[1].y, true)
}`

if (!s.includes('layer rows')) s = s.replace(oldPick, newPick)

// 2) 绑定用 Ctrl+G（源码里是 meta/ctrl + g），不是裸 G
s = s.replace(
  `const bind = await btnAt('绑定')
console.log('bind btn', bind)
if (bind) { await click(bind.x, bind.y); await sleep(600) }`,
  `await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'g', code: 'KeyG', windowsVirtualKeyCode: 71, modifiers: 2 })
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'g', code: 'KeyG', windowsVirtualKeyCode: 71, modifiers: 2 })
await sleep(700)`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched test-cat4')
