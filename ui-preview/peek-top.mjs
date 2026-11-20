import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
for (const k of ['uis-top', 'uis-topbar', 'uis-head', 'uis-bar']) {
  let i = -1, n = 0
  while ((i = s.indexOf(k, i + 1)) > 0 && n < 3) { console.log(k, i); n++ }
}
let i = s.indexOf("'导出包'")
console.log('---', i)
console.log(s.slice(i - 500, i + 80))
