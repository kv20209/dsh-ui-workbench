import fs from 'node:fs'
const f = 'ui-preview/test-clicks3.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = `await js("(function(){var t=[].slice.call(document.querySelectorAll('.uis-pagetab')).filter(function(x){return x.getAttribute('data-page')===" + JSON.stringify(p1 ? p1.id : '') + "})[0];if(t)t.click()})()")`
if (s.indexOf(a) < 0) throw new Error('anchor missing')
s = s.replace(a, `console.log('back to p1:', await clickExact(p1 ? p1.name : '插件版'))`)
fs.writeFileSync(f, s, 'utf8')
console.log('patched')
