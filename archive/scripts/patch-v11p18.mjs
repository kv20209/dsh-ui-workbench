import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 90))
  s = s.replace(a, b); n++
}

// 提交时按内容高度自动加高元素（多行/折行都不再被裁）
rep(
  `                        onBlur: function (event) {
                          var t = event.target.value
                          var ed = edit
                          setEdit(null)
                          if (t !== ed.val) propPatch(ed.id, ed.key, t, 'ie')
                        },`,
  `                        onBlur: function (event) {
                          var t = event.target.value
                          var ed = edit
                          var needH = Math.max(ed.h, Math.ceil(event.target.scrollHeight) + 8)
                          setEdit(null)
                          if (t !== ed.val) propPatch(ed.id, ed.key, t, 'ie')
                          if (needH > ed.h + 1) { try { patchEl(ed.id, { h: needH }) } catch (err) {} }
                        },`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
