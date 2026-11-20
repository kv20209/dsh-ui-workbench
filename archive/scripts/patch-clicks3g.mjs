import fs from 'node:fs'
const f = 'ui-preview/test-clicks3.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = `console.log('add text:', await js("(function(){var t=document.querySelector('[data-add=\\"text\\"]');if(!t)return 'no-tile';t.click();return 'ok'})()"))`
if (s.indexOf(a) < 0) throw new Error('anchor missing')
const b = `console.log('add text:', await clickCenter('[data-add="text"]'))
await sleep(600)
console.log('p2 els on canvas:', await js("document.querySelectorAll('.uis-el').length"))`
s = s.replace(a, b)
fs.writeFileSync(f, s, 'utf8')
console.log('patched7')
