import fs from 'node:fs'
const f = 'ui-preview/test-group.mjs'
let s = fs.readFileSync(f, 'utf8')
const start = s.indexOf('const ids = await ev(')
const end = s.indexOf('await clickExact(\'绑定成一个整体\')')
if (start < 0 || end < 0) throw new Error('marks')
const body = `const ids = await ev("(function(){return [].slice.call(document.querySelectorAll('.uis-el')).map(function(e){return e.getAttribute('data-el')})})()")
console.log('ids before:', ids.length)
const rects = await ev(\`(function(){
  var ids = \${JSON.stringify(ids.slice(0,2))};
  return ids.map(function(id){
    var e = document.querySelector('[data-el="' + id + '"]');
    if(!e) return null;
    var r = e.getBoundingClientRect();
    return { x: r.left + r.width/2, y: r.top + r.height/2 };
  });
})()\`)
console.log('rects:', rects)
const r0 = rects[0], r1 = rects[1]
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r0.x, y: r0.y, button: 'left', clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r0.x, y: r0.y, button: 'left', clickCount: 1 })
await sleep(300)
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r1.x, y: r1.y, button: 'left', clickCount: 1, modifiers: 8 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r1.x, y: r1.y, button: 'left', clickCount: 1, modifiers: 8 })
await sleep(500)
`
s = s.slice(0, start) + body + s.slice(end)
fs.writeFileSync(f, s, 'utf8')
console.log('patched5')
