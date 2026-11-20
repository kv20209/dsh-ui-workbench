import fs from 'node:fs'
const F = 'ui-preview/test-cat4.mjs'
let s = fs.readFileSync(F, 'utf8')
const old = `await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'g', code: 'KeyG', windowsVirtualKeyCode: 71, modifiers: 2 })
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'g', code: 'KeyG', windowsVirtualKeyCode: 71, modifiers: 2 })
await sleep(700)`
const neu = `const bctx = await ev(\`(function(){
  var bs=[...document.querySelectorAll('button')].filter(function(b){return (b.textContent||'').trim()==='绑定' && b.getBoundingClientRect().width>0});
  if(!bs.length) return null; var r=bs[0].getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2}
})()\`)
console.log('bind button', bctx)
if (bctx) { await click(bctx.x, bctx.y); await sleep(800) }
console.log('right text', await ev(\`(document.querySelector('.uis-right')||{textContent:''}).textContent.slice(0,80)\`))`
if (!s.includes('bind button')) s = s.replace(old, neu)
fs.writeFileSync(F, s, 'utf8')
console.log('patched click-bind')
