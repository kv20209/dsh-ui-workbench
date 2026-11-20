import fs from 'node:fs'
const p = 'plugin/client.js'
let s = fs.readFileSync(p, 'utf8')
const a = "generator: 'dsh-ui-studio v0.11.1'"
if (s.split(a).length - 1 !== 1) throw new Error('anchor generator')
s = s.replace(a, "generator: 'dsh-ui-studio v0.11.2'")
fs.writeFileSync(p, s)
console.log('bump ok', s.length)
