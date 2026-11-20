import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const needle = "addEventListener('keydown'"
let i = -1
let n = 0
while ((i = s.indexOf(needle, i + 1)) >= 0 && n < 8) {
  console.log('===', i)
  console.log(s.slice(Math.max(0, i - 380), i + 140).replace(/\n/g, ' | '))
  n++
}
