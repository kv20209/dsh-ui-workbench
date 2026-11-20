import fs from 'node:fs'
const F = 'ui-preview/test-export-modal4.mjs'
let s = fs.readFileSync(F, 'utf8')
const before = "querySelector('[data-id=\\\""
const after = "querySelector('[data-el=\\\""
if (!s.includes(before)) throw new Error('no anchor')
s = s.split(before).join(after)
fs.writeFileSync(F, s, 'utf8')
console.log('attr fixed')
