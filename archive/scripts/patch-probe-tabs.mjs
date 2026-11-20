import fs from 'node:fs'
const F = 'ui-preview/test-tabs2.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `  var el=document.querySelector('.uis-pages'); var t=document.querySelector('.uis-ptrack'); var th=document.querySelector('.uis-pthumb');
  if(!el) return {none:1};`
const b = `  var all=[].slice.call(document.querySelectorAll('.uis-pages')).filter(function(x){var r=x.getBoundingClientRect();return r.width>40&&r.height>0});
  var el=all[all.length-1]; if(!el) return {none:1};
  var t=el.querySelector('.uis-ptrack'); var th=el.querySelector('.uis-pthumb');`
if (s.split(a).length - 1 !== 1) throw new Error('anchor')
s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('ok')
