import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const L = s.split('\n')
const hits = []
L.forEach((l, i) => {
  if (/buildPackage|导出|download|createObjectURL|export\/file|exportHtml/.test(l)) hits.push(i + 1)
})
const show = new Set()
hits.forEach((n) => { for (let k = n - 1; k <= n + 1; k++) show.add(k) })
;[...show].sort((a, b) => a - b).forEach((n) => console.log(n, L[n - 1]))
