import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b, expect) => {
  const c = s.split(a).length - 1
  if (c !== (expect || 1)) throw new Error('anchor x' + c + ': ' + a.slice(0, 90))
  s = s.replace(a, b); n++
}

// 1) 文本元素允许换行
rep(
  `.e-text{position:absolute;inset:0;display:flex;align-items:center;justify-content:var(--elalign,flex-start);font-size:var(--elfs,13px);font-weight:var(--elfw,400);line-height:var(--ellh,1.4);color:var(--elcolor,#243044);overflow:hidden;white-space:nowrap}`,
  `.e-text{position:absolute;inset:0;display:flex;align-items:center;justify-content:var(--elalign,flex-start);font-size:var(--elfs,13px);font-weight:var(--elfw,400);line-height:var(--ellh,1.4);color:var(--elcolor,#243044);overflow:hidden;white-space:pre-wrap;word-break:break-word}`,
)

// 2) 就地编辑改为 textarea，支持多行（Enter 换行，Ctrl/Cmd+Enter 或点空白提交，Esc 取消）
const oldEdit = `                  edit
                    ? h('input', {
                        key: 'edit-inline',
                        className: 'uis-edit',
                        autoFocus: true,
                        defaultValue: edit.val,
                        style: {
                          left: edit.left + 'px',
                          top: edit.top + 'px',
                          width: edit.w + 'px',
                          height: edit.h + 'px',
                          fontSize: edit.fs + 'px',
                          textAlign: edit.align,
                        },
                        onPointerDown: function (event) { event.stopPropagation() },
                        onBlur: function (event) {
                          var t = event.target.value
                          var ed = edit
                          setEdit(null)
                          if (t !== ed.val) propPatch(ed.id, ed.key, t, 'ie')
                        },
                        onKeyDown: function (event) {
                          if (event.key === 'Enter') event.target.blur()
                          else if (event.key === 'Escape') { event.target.value = edit.val; event.target.blur() }
                        },
                      })
                    : null,`
const newEdit = `                  edit
                    ? h('textarea', {
                        key: 'edit-inline',
                        className: 'uis-edit',
                        autoFocus: true,
                        defaultValue: edit.val,
                        style: {
                          left: edit.left + 'px',
                          top: edit.top + 'px',
                          width: edit.w + 'px',
                          minHeight: edit.h + 'px',
                          fontSize: edit.fs + 'px',
                          lineHeight: 1.4,
                          textAlign: edit.align,
                          resize: 'none',
                          overflow: 'hidden',
                        },
                        onPointerDown: function (event) { event.stopPropagation() },
                        onBlur: function (event) {
                          var t = event.target.value
                          var ed = edit
                          setEdit(null)
                          if (t !== ed.val) propPatch(ed.id, ed.key, t, 'ie')
                        },
                        onKeyDown: function (event) {
                          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) event.target.blur()
                          else if (event.key === 'Escape') { event.target.value = edit.val; event.target.blur() }
                        },
                      })
                    : null,`
rep(oldEdit, newEdit)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
