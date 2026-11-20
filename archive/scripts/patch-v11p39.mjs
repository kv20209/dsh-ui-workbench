import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  const n = s.split(a).length - 1
  if (n !== 1) throw new Error('anchor x' + n + ': ' + a.slice(0, 80))
  s = s.replace(a, b)
}
// 组内成员行：把 ⇤ 图标改成文字「移出」，一眼能看懂、点击区更大
rep(`(isKid ? '<i class="uis-lgx" data-lay-act="ugroup" data-lay-id="' + e.id + '" title="移出组">⇤</i>' : '')`,
  `(isKid ? '<i class="uis-lgx txt" data-lay-act="ugroup" data-lay-id="' + e.id + '" title="把这个元素移出整体">移出</i>' : '')`)
rep('.uis-lgx{padding:0 3px;font-size:12px;',
  '.uis-lgx.txt{flex:0 0 auto;padding:0 5px;height:17px;line-height:17px;border-radius:4px;background:#232c40;color:#9db0d8;font-size:10.5px;font-style:normal;margin-left:4px;cursor:pointer}.uis-lgx.txt:hover{background:#2f3d5e;color:#cfe0ff}.uis-lgx{padding:0 3px;font-size:12px;')
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
