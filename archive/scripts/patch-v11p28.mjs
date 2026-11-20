import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
const a = `        function sync() {
          if (!host || !track) return
          if (!host.isConnected) {`
const b = `        function sync() {
          if (!track) return
          var cur = pickHost()
          if (cur && cur !== host) {
            host = cur
            if (track.parentNode) track.parentNode.removeChild(track)
            host.appendChild(track)
          }
          if (!host) return
          if (!host.isConnected) {`
if (s.split(a).length - 1 !== 1) throw new Error('anchor')
s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
