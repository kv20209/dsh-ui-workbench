import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b); n++
}

// 1) 自绘滚动条样式 + 品牌不被挤压
rep(
  `.uis-pages::-webkit-scrollbar-thumb:hover{background:#4f7cff}
.uis-top>.uis-btn,.uis-top>.uis-pills{flex:0 0 auto}`,
  `.uis-pages::-webkit-scrollbar-thumb:hover{background:#4f7cff}
.uis-top>.uis-btn,.uis-top>.uis-pills{flex:0 0 auto}
.uis-brand{flex:0 0 auto}
.uis-pages{position:relative;padding-bottom:4px}
.uis-ptrack{position:absolute;left:0;right:0;bottom:0;height:4px;border-radius:2px;background:rgba(255,255,255,.05);display:none}
.uis-ptrack.on{display:block}
.uis-pthumb{position:absolute;left:0;top:0;height:4px;border-radius:2px;background:#39445a;cursor:pointer;transition:background .15s}
.uis-ptrack:hover .uis-pthumb{background:#4f7cff}
.uis-ptrack.drag .uis-pthumb{background:#4f7cff}`,
)

// 2) 组件内挂载自绘滚动条
rep(
  `      function bindSelection() {`,
  `      // 页签溢出：只在内容超出时出现的细滚动条（自绘，原生 overlay 滚动条在 Edge 里不占位）
      React.useEffect(function () {
        var host = null, track = null, thumb = null, ro = null, mo = null
        function sync() {
          if (!host || !track) return
          if (!track.isConnected && host) host.appendChild(track)
          var cw = host.clientWidth
          var sw = host.scrollWidth
          var ovf = sw > cw + 1
          track.className = 'uis-ptrack' + (ovf ? ' on' : '')
          if (!ovf) return
          var tw = Math.max(20, Math.round((cw / sw) * cw))
          var maxLeft = Math.max(0, cw - tw)
          var left = ((host.scrollLeft || 0) / Math.max(1, sw - cw)) * maxLeft
          thumb.style.width = tw + 'px'
          thumb.style.transform = 'translateX(' + Math.round(left) + 'px)'
        }
        function attach() {
          host = document.querySelector('.uis-pages')
          if (!host) return false
          if (!track) {
            track = document.createElement('div')
            track.className = 'uis-ptrack'
            thumb = document.createElement('div')
            thumb.className = 'uis-pthumb'
            track.appendChild(thumb)
            host.appendChild(track)
            host.addEventListener('scroll', sync, { passive: true })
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
            ro.observe(host)
            mo = new MutationObserver(sync)
            mo.observe(host, { childList: true, subtree: true })
          }
          sync()
          return true
        }
        var timer = setInterval(function () { if (!host) attach() }, 500)
        attach()
        return function () {
          clearInterval(timer)
          if (ro) ro.disconnect()
          if (mo) mo.disconnect()
          if (host) host.removeEventListener('scroll', sync)
          if (track && track.parentNode) track.parentNode.removeChild(track)
          track = null; thumb = null; host = null
        }
      }, [])

      function bindSelection() {`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'size', s.length)
