import fs from 'node:fs'
const f = 'ui-preview/test-group.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = "var texts = (p.els||[]).filter(function(e){return e.kind==='text'}).slice(0,2)"
if (s.split(a).length - 1 !== 1) throw new Error('anchor missing')
s = s.replace(a, 'var texts = (p.els||[]).slice(0,2)')
fs.writeFileSync(f, s, 'utf8')
console.log('patched')
