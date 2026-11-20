import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const keys = ['function bindSel', 'function groupSel', 'bindToGroup', 'mergeSel', 'makeGroup', 'uitype', "type: 'comp'", '"comp"', "'comp'"]
for (const k of keys) {
  let i = -1, c = 0
  while ((i = s.indexOf(k, i + 1)) > 0 && c < 3) {
    console.log('==', k, i, JSON.stringify(s.slice(i - 120, i + 160)))
    c++
  }
}
