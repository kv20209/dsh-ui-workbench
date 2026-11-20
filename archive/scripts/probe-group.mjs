import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const i = s.indexOf("kind: 'group'")
console.log('idx', i)
console.log(s.slice(Math.max(0, i - 320), i + 520))
const k = s.indexOf("props: { kids")
console.log('---kids idx', k)
console.log(s.slice(Math.max(0, k - 260), k + 360))
