import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b); n++
}

rep(
  `h('b', null, '正在编辑弹窗「' + (doc.pageName || '') + '」'),`,
  `h('b', null, '弹窗「' + (doc.pageName || '') + '」'),`,
)
rep(
  `h('span', { className: 'back', onClick: function () { backToPage() } }, '← 返回页面'),`,
  `h('span', { className: 'back', onClick: function () { backToPage() } }, '返回页面'),`,
)
rep(
  `.uis-modalbanner{display:flex;align-items:center;gap:10px;height:26px;padding:0 10px;border-radius:7px;border:1px solid #6b4dff;background:#231d3d;color:#dcd4ff;font-size:12px}`,
  `.uis-modalbanner{display:flex;align-items:center;gap:8px;height:26px;padding:0 10px;border-radius:7px;border:1px solid #6b4dff;background:#231d3d;color:#dcd4ff;font-size:12px;flex:0 0 auto;white-space:nowrap;max-width:230px;overflow:hidden}`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
