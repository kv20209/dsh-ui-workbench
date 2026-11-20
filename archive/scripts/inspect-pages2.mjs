import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const key = "uis-pages'"
let i = -1, n = 0
while ((i = s.indexOf(key, i + 1)) >= 0 && n < 6) {
  n++
  console.log('=== at', i)
  console.log(s.slice(Math.max(0, i - 900), i + 1100))
}
