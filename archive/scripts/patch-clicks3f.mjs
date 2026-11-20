import fs from 'node:fs'
const f = 'ui-preview/test-clicks3.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = `console.log('add text:', await clickExact('文字'))`
if (s.indexOf(a) < 0) throw new Error('anchor missing')
const b = `console.log('add text:', await js("(function(){var t=document.querySelector('[data-add=\\"text\\"]');if(!t)return 'no-tile';t.click();return 'ok'})()"))`
s = s.replace(a, b)
fs.writeFileSync(f, s, 'utf8')
console.log('patched6')
