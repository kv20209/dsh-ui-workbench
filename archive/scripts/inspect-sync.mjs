import fs from 'node:fs'
const L = fs.readFileSync('plugin/client.js', 'utf8').split('\n')
const hits = []
L.forEach((l, i) => { if (/function syncPages|function pageSnap|function withPage|modal:/.test(l)) hits.push(i + 1) })
const show = new Set()
hits.forEach((n) => { for (let k = n - 1; k <= n + 14; k++) show.add(k) })
;[...show].sort((a, b) => a - b).forEach((n) => console.log(n, (L[n - 1] || '').slice(0, 200)))
