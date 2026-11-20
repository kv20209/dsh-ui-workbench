import fs from 'node:fs'
const F = 'ui-preview/test-wrap.mjs'
let s = fs.readFileSync(F, 'utf8')
const bad = "e.props.text.indexOf('\\\\n')>=0"
const good = 'e.props.text.indexOf(String.fromCharCode(10))>=0'
if (s.includes(bad)) {
  s = s.split(bad).join(good)
  fs.writeFileSync(F, s, 'utf8')
}
console.log('probe fixed:', s.includes('fromCharCode'))
