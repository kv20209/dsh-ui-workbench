const fs=require('fs')
let c=fs.readFileSync('client.js','utf8').replace(/\r\n/g,'\n')
// 1) 拖拽改为「移动超过 4px 才算拖动」，按下不再 preventDefault / 不再抢点击
c=c.replace(`      function dragPanel(side, ev) {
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
      }`,`      function dragPanel(side, ev) {
        var startX = ev.clientX
        var startW = side === 'l' ? pw.l : pw.r
        var active = false
        function mv(e2) {
          var d = e2.clientX - startX
          if (!active) {
            if (Math.abs(d) < 4) return
            active = true
            document.body.style.userSelect = 'none'
          }
          e2.preventDefault()
          var w = side === 'l' ? Math.round(startW + d) : Math.round(startW - d)
          w = side === 'l' ? Math.max(200, Math.min(340, w)) : Math.max(260, Math.min(440, w))
          setPw(function (p) { var n = Object.assign({}, p); n[side] = w; return n })
        }
        function up() {
          window.removeEventListener('pointermove', mv)
          window.removeEventListener('pointerup', up)
          document.body.style.userSelect = ''
          if (!active) return
          setPw(function (p) { try { localStorage.setItem('dsh-ui-studio:panelw:v1', JSON.stringify(p)) } catch (e) {} return p })
        }
        window.addEventListener('pointermove', mv)
        window.addEventListener('pointerup', up)
      }`)
// 2) 触发热区从 7px 加到 12px
c=c.replace(`if (ev.clientX > r.right - 7) dragPanel('l', ev)`,`if (ev.clientX > r.right - 12) dragPanel('l', ev)`)
c=c.replace(`if (ev.clientX > r.right - 7) resetPanel('l')`,`if (ev.clientX > r.right - 12) resetPanel('l')`)
c=c.replace(`if (ev.clientX < r.left + 7) dragPanel('r', ev)`,`if (ev.clientX < r.left + 12) dragPanel('r', ev)`)
c=c.replace(`if (ev.clientX < r.left + 7) resetPanel('r')`,`if (ev.clientX < r.left + 12) resetPanel('r')`)
fs.writeFileSync('client.js',c,'utf8')
const j=fs.readFileSync('package.json','utf8').replace('"version": "1.1.0"','"version": "1.1.1"');fs.writeFileSync('package.json',j,'utf8')
console.log(c.includes('if (Math.abs(d) < 4) return')?'thresh ok':'MISS-thresh', c.includes("r.right - 12")?'zone ok':'MISS-zone')
