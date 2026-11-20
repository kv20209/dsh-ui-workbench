import fs from 'node:fs'
const F = 'ui-preview/shot-v11p.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = "await shot('42-v11-presets.png', 1200)"
const b = "await shot('42-v11-presets.png', 1000)"
if (!s.includes(a)) throw new Error('anchor missing')
s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('ok')
