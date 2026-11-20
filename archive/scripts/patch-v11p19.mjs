import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 90))
  s = s.replace(a, b); n++
}

rep(
  `          h('input', {
            className: 'uis-tin',
            defaultValue: v,
            onBlur: function (event) {
              var t = event.target.value
              if (t !== v) onChange(t)
            },
            onKeyDown: function (event) {
              if (event.key === 'Enter') event.target.blur()
              else if (event.key === 'Escape') { event.target.value = v; event.target.blur() }
            },
            onPointerDown: function (event) { event.stopPropagation() },
            onClick: function (event) { event.stopPropagation() },
          }),`,
  `          h('textarea', {
            className: 'uis-tin uis-tin-multi',
            defaultValue: v,
            rows: 2,
            onBlur: function (event) {
              var t = event.target.value
              if (t !== v) onChange(t)
            },
            onKeyDown: function (event) {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) event.target.blur()
              else if (event.key === 'Escape') { event.target.value = v; event.target.blur() }
            },
            onPointerDown: function (event) { event.stopPropagation() },
            onClick: function (event) { event.stopPropagation() },
          }),`,
)

rep(
  `.uis-tin:focus{border-color:#4f7cff}\n`,
  `.uis-tin:focus{border-color:#4f7cff}\n.uis-tin-multi{height:auto;min-height:54px;padding:6px 8px;line-height:1.55;resize:vertical;font-family:inherit}\n`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
