import fs from 'node:fs'
const F = 'ui-preview/test-export-modal4.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = s.indexOf("console.log('seg:'")
const b = s.indexOf("await sleep(900)", a)
if (a < 0 || b < 0) throw new Error('anchors')
const repl = [
  "console.log('seg:', await clickExact('打开弹窗'))",
  "",
].join('\n')
s = s.slice(0, a) + repl + s.slice(b)
fs.writeFileSync(F, s, 'utf8')
console.log('seg click patched')
