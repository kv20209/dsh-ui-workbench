import fs from 'node:fs'
const p = 'plugin/client.js'
let s = fs.readFileSync(p, 'utf8')
const a = "generator: 'dsh-ui-studio v0.11.0'"
if (s.indexOf(a) < 0) throw new Error('anchor missing')
s = s.replace(a, "generator: 'dsh-ui-studio v0.11.1'")
fs.writeFileSync(p, s)
console.log('ok', s.length)
