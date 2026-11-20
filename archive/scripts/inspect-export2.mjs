import fs from 'node:fs'
const L = fs.readFileSync('plugin/client.js', 'utf8').split('\n')
const want = /setExp\(|导出包|export\/info|dsh-ui-studio\/export|exp\.busy|exp\.msg|exp\.done/
const show = new Set()
L.forEach((l, i) => { if (want.test(l)) { for (let k = i; k <= i + 2; k++) show.add(k) } })
;[...show].sort((a, b) => a - b).forEach((n) => console.log(n, L[n - 1]))
