const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
// state
if(!c.includes('var panV = React.useState(')){
  c=c.replace(`      var zoomV = React.useState(null)`,`      var panV = React.useState({ x: 0, y: 0 })
      var pan = panV[0]
      var setPan = panV[1]
      var panRef = React.useRef({ x: 0, y: 0 })
      panRef.current = pan
      var zoomV = React.useState(null)`)
}
// drag -> translate
c=c.replace(`          pan = { x: ev.clientX, y: ev.clientY, l: box.scrollLeft, t: box.scrollTop }`,`          drag = { x: ev.clientX, y: ev.clientY, ox: panRef.current.x, oy: panRef.current.y }`)
c=c.replace(`        var onMove = function (ev) {
          if (!pan) return
          box.scrollLeft = pan.l - (ev.clientX - pan.x)
          box.scrollTop = pan.t - (ev.clientY - pan.y)
        }
        var onUp = function () {
          if (!pan) return
          pan = null
          if (!spaceDown) box.classList.remove('space-pan')
        }`,`        var onMove = function (ev) {
          if (!drag) return
          setPan({ x: drag.ox + (ev.clientX - drag.x), y: drag.oy + (ev.clientY - drag.y) })
        }
        var onUp = function () {
          if (!drag) return
          drag = null
          if (!spaceDown) box.classList.remove('space-pan')
        }`)
c=c.replace(`        var spaceDown = false
        var pan = null`,`        var spaceDown = false
        var drag = null`)
c=c.replace(`          if (!pan) box.classList.remove('space-pan')`,`          if (!drag) box.classList.remove('space-pan')`)
// 应用平移
c=c.replace(`                { className: 'uis-canvasbox', style: { width: Math.round(doc.w * scale) + 'px', height: Math.round(doc.h * scale) + 'px' } },`,
`                { className: 'uis-canvasbox', style: { width: Math.round(doc.w * scale) + 'px', height: Math.round(doc.h * scale) + 'px', transform: 'translate(' + pan.x + 'px,' + pan.y + 'px)' } },`)
// 适应窗口复位
c=c.replace(`h('b', { className: 'zbtn', title: '适应窗口', onClick: function () { setZoom(null) } }, '适应窗口'),`,
`h('b', { className: 'zbtn', title: '适应窗口（并居中）', onClick: function () { setZoom(null); setPan({ x: 0, y: 0 }) } }, '适应窗口'),`)
fs.writeFileSync(p,c,'utf8');console.log('pan translate patched')
