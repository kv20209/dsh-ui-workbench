import fs from 'node:fs'
const p = 'ui-preview/test-export-fixture.mjs'
let s = fs.readFileSync(p, 'utf8')
const a = "name: '多行文字', x: 24, y: 84, w: 300, h: 26"
const b = "name: '多行文字', x: 24, y: 84, w: 300, h: 47"
if (s.indexOf(b) >= 0) throw new Error('already patched')
if (s.indexOf(a) < 0) throw new Error('anchor missing')
s = s.replace(a, b)
fs.writeFileSync(p, s)
console.log('ok', s.length)
