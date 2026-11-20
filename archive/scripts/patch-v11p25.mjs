import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 60))
  s = s.replace(a, b); n++
}

rep(
  `.uis-ptrack.drag .uis-pthumb{background:#4f7cff}`,
  `.uis-ptrack.drag .uis-pthumb{background:#4f7cff}
.uis-top.tight .uis-brandtext span{display:none}
.uis-top.tight .uis-brandtext b{font-size:12px}`,
)

rep(
  `          var ovf = sw > cw + 1
          track.className = 'uis-ptrack' + (ovf ? ' on' : '')`,
  `          var ovf = sw > cw + 1
          track.className = 'uis-ptrack' + (ovf ? ' on' : '')
          var top = host.closest('.uis-top')
          if (top) top.classList.toggle('tight', ovf)`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'size', s.length)
