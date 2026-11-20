import fs from 'node:fs'
const f = 'ui-preview/test-group.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = "await clickCenter('.uis-pagetab.add')\nawait sleep(1200)"
if (s.indexOf(a) < 0) throw new Error('anchor missing')
s = s.replace(a, a + "\nawait ev(\"(function(){var t=[].slice.call(document.querySelectorAll('.uis-pagetab')).filter(function(e){return e.textContent.indexOf('插件版')===0})[0];if(t)t.click()})()\")\nawait sleep(1000)")
fs.writeFileSync(f, s, 'utf8')
console.log('patched4')
