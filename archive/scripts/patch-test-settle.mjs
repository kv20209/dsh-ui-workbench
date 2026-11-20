import fs from 'node:fs'
const F = 'ui-preview/test-tabs2.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `await sleep(1800)`
const b = `await sleep(3400)`
if (s.split(a).length - 1 !== 1) throw new Error('anchor ' + (s.split(a).length - 1))
s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('ok')
