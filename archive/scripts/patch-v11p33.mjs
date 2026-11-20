import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  const n = s.split(a).length - 1
  if (n !== 1) throw new Error('anchor x' + n + ': ' + a.slice(0, 60))
  s = s.replace(a, b)
}
rep(
  `          var ovf = sw > cw + 1
          track.className = 'uis-ptrack'`,
  `          var ovf = sw > cw + 1
          var adds = host.querySelectorAll('.uis-pagetab.add')
          for (var ai = 0; ai < adds.length; ai++) {
            var ab = adds[ai]
            var off = 0
            for (var aj = ai + 1; aj < adds.length; aj++) off += adds[aj].offsetWidth + 6
            ab.style.position = 'sticky'
            ab.style.zIndex = '3'
            ab.style.background = '#171b23'
            ab.style.right = off + 'px'
            ab.style.boxShadow = '-6px 0 8px -6px #171b23'
          }
          track.className = 'uis-ptrack'`,
)
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
