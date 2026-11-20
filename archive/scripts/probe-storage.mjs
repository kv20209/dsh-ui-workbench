import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const re = /dsh-ui-studio[^'"` )]*/g
let m
const seen = new Set()
while ((m = re.exec(s))) {
  const k = m[0]
  if (seen.has(k)) continue
  seen.add(k)
  console.log(k, '@', m.index)
}
console.log('--- defaultDoc/load hints')
for (const key of ['function defaultDoc', 'localStorage.getItem', 'localStorage.setItem']) {
  let i = -1
  let c = 0
  while ((i = s.indexOf(key, i + 1)) !== -1 && c < 4) {
    console.log(key, '@', i, ':', s.slice(i, i + 160).replace(/\n/g, ' '))
    c++
  }
}
