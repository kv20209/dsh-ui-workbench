import fs from 'node:fs'
const P = 'plugin/client.js'
let s = fs.readFileSync(P, 'utf8')
const at = s.length
function must(needle, n = 1) {
  const c = s.split(needle).length - 1
  if (c !== n) throw new Error('BAD anchor (' + c + '): ' + needle.slice(0, 80))
}
function rep(a, b) { must(a); s = s.replace(a, b) }

// 1) openExport 用函数式合并，别把 opts/total 冲掉
rep(
  "setExp({ open: true, dir: exp.dir || '', busy: false, msg: '', done: '' })",
  "setExp(function (prev) { return Object.assign({}, prev, { open: true, dir: prev.dir || '', busy: false, msg: '', done: '' }) })"
)

// 2) 对话框里 opts 兜底，避免老文档/异常状态把渲染搞崩
rep(
  "exp.open\n          ? h(              'div',",
  "exp.open\n          ? h(\n              'div',"
)
rep(
  "checked: exp.opts.preview !== false,",
  "checked: (exp.opts || {}).preview !== false,"
)
rep(
  "checked: exp.opts.spec !== false,",
  "checked: (exp.opts || {}).spec !== false,"
)
rep(
  "checked: exp.opts.readme !== false,",
  "checked: (exp.opts || {}).readme !== false,"
)

fs.writeFileSync(P, s)
console.log('ok', at, '->', s.length)
