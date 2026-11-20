import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  const n = s.split(a).length - 1
  if (n !== 1) throw new Error('anchor x' + n + ': ' + a.slice(0, 70))
  s = s.replace(a, b)
}
// 悬停看全文
rep(`h.push('<button class="uis-pcard" data-add="preset:' + it[0] + '"><b>'`,
    `h.push('<button class="uis-pcard" data-add="preset:' + it[0] + '" title="' + catEsc(it[1] + ' — ' + it[2]) + '"><b>'`)
// 卡片微渐变，观感更柔和
rep('background:#1a202b;color:#cfd6e4;font-family:inherit;cursor:pointer;min-width:0;',
    'background:linear-gradient(180deg,#1c2231,#191f29);color:#cfd6e4;font-family:inherit;cursor:pointer;min-width:0;')
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
