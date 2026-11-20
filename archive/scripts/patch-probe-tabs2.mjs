import fs from 'node:fs'
const F = 'ui-preview/test-tabs2.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `  var t=el.querySelector('.uis-ptrack'); var th=el.querySelector('.uis-pthumb');`
const b = `  var bar=el.closest('.uis-top'); var t=bar&&bar.querySelector('.uis-ptrack'); var th=bar&&bar.querySelector('.uis-pthumb');`
if (s.split(a).length - 1 !== 1) throw new Error('anchor')
s = s.replace(a, b)
// trackH should read computed height only when visible
s = s.replace(`trackH: t ? t.offsetHeight : 0`, `trackH: (t && getComputedStyle(t).display !== 'none') ? t.offsetHeight : 0`)
fs.writeFileSync(F, s, 'utf8')
console.log('ok')
