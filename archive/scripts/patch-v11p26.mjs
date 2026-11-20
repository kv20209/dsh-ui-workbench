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
  `        function sync() {
          if (!host || !track) return
          if (!track.isConnected && host) host.appendChild(track)`,
  `        function pickHost() {
          var all = document.querySelectorAll('.uis-pages')
          var best = null
          for (var i = 0; i < all.length; i++) {
            var r = all[i].getBoundingClientRect()
            if (r.width > 40 && r.height > 0) best = all[i]
          }
          return best
        }
        function sync() {
          if (!host || !track) return
          if (!host.isConnected) {
            host = pickHost()
            if (!host) return
            host.appendChild(track)
            host.addEventListener('scroll', sync, { passive: true })
            if (ro) ro.disconnect()
            ro = new ResizeObserver(sync)
            ro.observe(host)
            if (mo) mo.disconnect()
            mo = new MutationObserver(sync)
            mo.observe(host, { childList: true, subtree: true })
          }
          if (!track.isConnected) host.appendChild(track)`,
)

rep(
  `        function attach() {
          host = document.querySelector('.uis-pages')
          if (!host) return false`,
  `        function attach() {
          host = pickHost()
          if (!host) return false`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'size', s.length)
