import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const idxs = []
let i = -1
while ((i = s.indexOf('kids', i + 1)) !== -1) idxs.push(i)
console.log('kids occurrences:', idxs.length)
for (const k of idxs.slice(-6)) {
  console.log('---', k)
  console.log(s.slice(Math.max(0, k - 260), k + 260).replace(/\n/g, ' '))
}
