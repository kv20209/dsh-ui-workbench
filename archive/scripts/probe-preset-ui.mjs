import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
for (const k of ['uis-pgrid', 'data-add', 'const PRESETS', 'presetEls', 'uis-pcard']) {
  console.log(k, s.split(k).length - 1)
}
let i = s.indexOf('uis-pcard')
while (i !== -1) {
  const seg = s.slice(Math.max(0, i - 120), i + 120)
  if (seg.includes('className') || seg.includes('h(')) {
    console.log('--- hit', i)
    console.log(seg.replace(/\n/g, ' '))
  }
  i = s.indexOf('uis-pcard', i + 1)
}
