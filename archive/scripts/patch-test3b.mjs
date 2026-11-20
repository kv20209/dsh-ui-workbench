import fs from 'node:fs'
const F = 'ui-preview/test-export-modal3.mjs'
let s = fs.readFileSync(F, 'utf8')
const oldStep = `console.log('pick el:', await js(\`(function(){var es=document.querySelectorAll('.uis-el');if(!es.length)return 'no-el';es[0].click();return es.length})()\`))
await sleep(800)`
const newStep = `const elBox = await js(\`(function(){var es=document.querySelectorAll('.uis-el');if(!es.length)return null;var r=es[0].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,n:es.length}})()\`)
console.log('pick el box:', JSON.stringify(elBox))
if (elBox && elBox.x) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: elBox.x, y: elBox.y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: elBox.x, y: elBox.y, button: 'left', clickCount: 1 })
}
await sleep(900)
console.log('selected:', await js(\`(function(){var h=document.querySelector('.uis-rhead');return h?h.textContent.replace(/\\\\s+/g,' ').slice(0,30):'none'})()\`))`
`
if (!s.includes(oldStep)) throw new Error('step anchor missing')
s = s.replace(oldStep, newStep)
fs.writeFileSync(F, s, 'utf8')
console.log('patched pick step')
