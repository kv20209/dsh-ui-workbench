const fs=require('fs')
let c=fs.readFileSync('client.js','utf8').replace(/\r\n/g,'\n')
const state=`      var pvS = React.useState(false)`
const addState=`      var pwS = React.useState(function () { try { var o = JSON.parse(localStorage.getItem('dsh-ui-studio:panelw:v1') || '{}'); return { l: o.l || 240, r: o.r || 300 } } catch (e) { return { l: 240, r: 300 } } })
      var pw = pwS[0]
      var setPw = pwS[1]
      function dragPanel(side, ev) {
        ev.preventDefault()
        var startX = ev.clientX
        var startW = side === 'l' ? pw.l : pw.r
        function mv(e2) {
          var d = side === 'l' ? (e2.clientX - startX) : (startX - e2.clientX)
          var w = Math.round(startW + d)
          w = side === 'l' ? Math.max(200, Math.min(340, w)) : Math.max(260, Math.min(440, w))
          setPw(function (p) { var n = Object.assign({}, p); n[side] = w; return n })
        }
        function up() {
          window.removeEventListener('pointermove', mv)
          window.removeEventListener('pointerup', up)
          setPw(function (p) { try { localStorage.setItem('dsh-ui-studio:panelw:v1', JSON.stringify(p)) } catch (e) {} return p })
        }
        window.addEventListener('pointermove', mv)
        window.addEventListener('pointerup', up)
      }
      function resetPanel(side) {
        setPw(function (p) { var n = Object.assign({}, p); n[side] = side === 'l' ? 240 : 300; try { localStorage.setItem('dsh-ui-studio:panelw:v1', JSON.stringify(n)) } catch (e) {} return n })
      }
      var pvS = React.useState(false)`
if(!c.includes('function dragPanel')) c=c.replace(state,addState)
c=c.replace(`        {
          className: 'uis-left',
        },`,`        {
          className: 'uis-left',
          style: { width: pw.l + 'px' },
          title: '左右拖动右边缘可调宽，双击边缘复位',
          onPointerDown: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX > r.right - 7) dragPanel('l', ev) },
          onDoubleClick: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX > r.right - 7) resetPanel('l') },
        },`)
c=c.replace(`      h('div', { className: 'uis-right' }, (function () {`,`      h('div', { className: 'uis-right', style: { width: pw.r + 'px' }, title: '左右拖动左边缘可调宽，双击边缘复位', onPointerDown: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX < r.left + 7) dragPanel('r', ev) }, onDoubleClick: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX < r.left + 7) resetPanel('r') } }, (function () {`)
fs.writeFileSync('client.js',c,'utf8')
const j=fs.readFileSync('package.json','utf8').replace('"version": "1.0.10"','"version": "1.1.0"');fs.writeFileSync('package.json',j,'utf8')
console.log(c.includes('function dragPanel')?'state ok':'MISS-state', c.includes("width: pw.l + 'px'")?'left ok':'MISS-left', c.includes("width: pw.r + 'px'")?'right ok':'MISS-right')
