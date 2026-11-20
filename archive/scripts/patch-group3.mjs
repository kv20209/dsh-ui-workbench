import fs from 'node:fs'
const f = 'ui-preview/test-group.mjs'
let s = fs.readFileSync(f, 'utf8')

const startMark = "// 造一个含「整体」的文档：把 p1 里两个文字元素包进 group"
const endMark = "// 导出"
const i = s.indexOf(startMark)
const j = s.indexOf(endMark)
if (i < 0 || j < 0 || j < i) throw new Error('mark missing')

const body = `// 用真实交互造「整体」：Shift 多选两个元素 → 绑定成一个整体
const ids = await ev("(function(){return [].slice.call(document.querySelectorAll('.uis-el')).map(function(e){return e.getAttribute('data-el')})})()")
console.log('ids before:', ids.length)
const r0 = await clickCenter('[data-el="' + ids[0] + '"]')
const r1 = await ev("(function(){var e=document.querySelector('[data-el=\\"' + ids[1] + '\\"]');var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()")
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r1.x, y: r1.y, button: 'left', clickCount: 1, modifiers: 8 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r1.x, y: r1.y, button: 'left', clickCount: 1, modifiers: 8 })
await sleep(500)
await clickExact('绑定成一个整体')
await sleep(800)
const ids2 = await ev("(function(){return [].slice.call(document.querySelectorAll('.uis-el')).map(function(e){return e.getAttribute('data-el')})})()")
const gid = ids2.filter(function(x){ return ids.indexOf(x) < 0 })[0]
console.log('group id:', gid, 'ids now:', ids2.length)
await clickCenter('[data-el="' + gid + '"]')
await sleep(600)
await shot('63-v11-group-canvas.png')

`
s = s.slice(0, i) + body + s.slice(j)
fs.writeFileSync(f, s, 'utf8')
console.log('patched3')
