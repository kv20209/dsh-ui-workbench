import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
const startMark = '      // 页签溢出：只在内容超出时出现的细滚动条'
const endMark = '      function bindSelection() {'
const i = s.indexOf(startMark)
const j = s.indexOf(endMark, i)
if (i < 0 || j < 0) throw new Error('marks missing')

const block = `      // 页签溢出：只在内容超出时出现的细滚动条（挂在顶栏上，不参与页签条的滚动尺寸）
      React.useEffect(function () {
        var host = null
        var bar = null
        var track = null
        var thumb = null
        var ro = null
        var mo = null

        function pickHost() {
          var all = document.querySelectorAll('.uis-pages')
          var best = null
          for (var i = 0; i < all.length; i++) {
            var r = all[i].getBoundingClientRect()
            if (r.width > 40 && r.height > 0) best = all[i]
          }
          return best
        }

        function ensure() {
          host = pickHost()
          if (!host) return false
          bar = host.closest('.uis-top')
          if (!bar) return false
          if (!track) {
            track = document.createElement('div')
            track.className = 'uis-ptrack'
            thumb = document.createElement('div')
            thumb.className = 'uis-pthumb'
            track.appendChild(thumb)
            bar.appendChild(track)
            thumb.addEventListener('mousedown', function (e) {
              e.preventDefault()
              e.stopPropagation()
              var startX = e.clientX
              var startLeft = host.scrollLeft
              var cw = host.clientWidth
              var maxScroll = Math.max(1, host.scrollWidth - cw)
              track.classList.add('drag')
              function mv(ev2) {
                var dx = ev2.clientX - startX
                host.scrollLeft = startLeft + (dx / Math.max(1, cw - thumb.offsetWidth)) * maxScroll
              }
              function up() {
                track.classList.remove('drag')
                document.removeEventListener('mousemove', mv)
                document.removeEventListener('mouseup', up)
              }
              document.addEventListener('mousemove', mv)
              document.addEventListener('mouseup', up)
            })
            ro = new ResizeObserver(sync)
            mo = new MutationObserver(sync)
          }
          if (!track.isConnected) bar.appendChild(track)
          ro.disconnect(); ro.observe(host); ro.observe(bar)
          mo.disconnect(); mo.observe(host, { childList: true, subtree: true })
          host.addEventListener('scroll', sync, { passive: true })
          return true
        }

        function sync() {
          if (!track) return
          if (!host || !host.isConnected) { if (!ensure()) return }
          var cw = host.clientWidth
          var sw = host.scrollWidth
          var ovf = sw > cw + 1
          track.className = 'uis-ptrack' + (ovf ? ' on' : '') + (track.classList.contains('drag') ? ' drag' : '')
          if (!ovf) {
            thumb.style.width = '0px'
            return
          }
          var hr = host.getBoundingClientRect()
          var br = bar.getBoundingClientRect()
          track.style.left = Math.round(hr.left - br.left) + 'px'
          track.style.width = Math.round(cw) + 'px'
          var tw = Math.max(20, Math.round((cw / sw) * cw))
          var maxLeft = Math.max(0, cw - tw)
          var left = ((host.scrollLeft || 0) / Math.max(1, sw - cw)) * maxLeft
          thumb.style.width = tw + 'px'
          thumb.style.transform = 'translateX(' + Math.round(left) + 'px)'
          if (bar) bar.classList.toggle('tight', ovf)
        }

        ensure()
        var timer = setInterval(function () {
          if (!track) { ensure(); return }
          sync()
        }, 400)
        return function () {
          clearInterval(timer)
          if (ro) ro.disconnect()
          if (mo) mo.disconnect()
          if (host) host.removeEventListener('scroll', sync)
          if (track && track.parentNode) track.parentNode.removeChild(track)
          track = null; thumb = null; host = null; bar = null
        }
      }, [])

`
s = s.slice(0, i) + block + s.slice(j)
fs.writeFileSync(F, s, 'utf8')
console.log('rewrote effect, size', s.length)
