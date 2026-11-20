import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const needle = "addEventListener('click'"
let i = -1
let n = 0
while ((i = s.indexOf(needle, i + 1)) >= 0 && n < 12) {
  console.log('@' + i + ': ' + s.slice(Math.max(0, i - 170), i + 90).replace(/\n/g, ' | '))
  n++
}
