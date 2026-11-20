const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
// 1) 自定义缩放 state + 滚轮
if(!c.includes('var zoomV = React.useState(null)') ){
  c=c.replace(`      var scaleV = React.useState(0.78)`,`      var zoomV = React.useState(null)
      var zoom = zoomV[0]
      var setZoom = zoomV[1]
      var zoomRef = React.useRef(null)
      zoomRef.current = zoom
      React.useEffect(function () {
        if (zoom == null) return
        scaleRef.current = zoom
        setScaleValue(zoom)
      }, [zoom])
      React.useEffect(function () {
        var box = wrapRef.current
        if (!box) return undefined
        var onWheel = function (ev) {
          if (!ev.altKey) return
          ev.preventDefault()
          var base = scaleRef.current || 1
          var next = Math.min(3, Math.max(0.2, base * (ev.deltaY < 0 ? 1.08 : 1 / 1.08)))
          next = Math.round(next * 100) / 100
          setZoom(next)
        }
        box.addEventListener('wheel', onWheel, { passive: false })
        return function () { box.removeEventListener('wheel', onWheel) }
      }, [])
      var scaleV = React.useState(0.78)`)
}
// 2) 自适应缩放：手动缩放时不覆盖
c=c.replace(`        var ro = new ResizeObserver(function () {
          var w = box.clientWidth - 56`,`        var ro = new ResizeObserver(function () {
          if (zoomRef.current != null) return
          var w = box.clientWidth - 56`)
// 3) 缩放条改成可点按钮
c=c.replace(`                h(
                  'div',
                  { className: 'uis-zoombadge' },
                  '－ ',
                  Math.round(scale * 100) + '%',
                  ' ＋   适应窗口',
                ),`,`                h(
                  'div',
                  { className: 'uis-zoombadge' },
                  h('b', { className: 'zbtn', title: '缩小（或 Alt+滚轮）', onClick: function () { setZoom(Math.max(0.2, Math.round(((scaleRef.current || 1) - 0.1) * 100) / 100)) } }, '－'),
                  h('span', null, Math.round(scale * 100) + '%'),
                  h('b', { className: 'zbtn', title: '放大（或 Alt+滚轮）', onClick: function () { setZoom(Math.min(3, Math.round(((scaleRef.current || 1) + 0.1) * 100) / 100)) } }, '＋'),
                  h('b', { className: 'zbtn', title: '适应窗口', onClick: function () { setZoom(null) } }, '适应窗口'),
                ),`)
// 4) 样式
if(!c.includes('.uis-zoombadge .zbtn{')){
  c=c.replace(`.uis-zoombadge{`,`.uis-zoombadge .zbtn{cursor:pointer;padding:0 4px;border-radius:4px;color:#cfd6e4}
.uis-zoombadge .zbtn:hover{background:#232b3a;color:#fff}
.uis-canvaswrap{overflow:auto}
.uis-zoombadge{`)
}
fs.writeFileSync(p,c,'utf8');console.log('zoom patched')
