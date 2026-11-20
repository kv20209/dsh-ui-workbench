const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 1) 记录未夹紧的目标位置，并判断是否拖出整体（>24px）
c = c.replace(`          kb.x = Math.min(Math.max(0, kb.x), Math.max(0, g.kid.gw - kb.w))
          kb.y = Math.min(Math.max(0, kb.y), Math.max(0, g.kid.gh - kb.h))`,
`          g.wantX = kb.x
          g.wantY = kb.y
          var kOut = 24
          g.out = !!(kb.x < -kOut || kb.y < -kOut || (kb.x + kb.w) > (g.kid.gw + kOut) || (kb.y + kb.h) > (g.kid.gh + kOut))
          kb.x = Math.min(Math.max(0, kb.x), Math.max(0, g.kid.gw - kb.w))
          kb.y = Math.min(Math.max(0, kb.y), Math.max(0, g.kid.gh - kb.h))`)

// 2) 松手时若拖出整体 → 脱离成独立元素（落在指针处的画布坐标）
c = c.replace(`        if (g.kid) {
          setDirty(true)
          tip('已移动整体里的成员（Ctrl+Z 可退回）')
          return
        }`,
`        if (g.kid) {
          if (g.out) {
            var dc = docRef.current
            var gi = -1
            var gEl = null
            for (var di = 0; di < dc.els.length; di++) {
              if (dc.els[di].id === g.kid.gid) { gi = di; gEl = dc.els[di]; break }
            }
            if (gEl && dc.els[gi].props && dc.els[gi].props.kids) {
              var gx = gEl.x || 0, gy = gEl.y || 0
              var kidList = (dc.els[gi].props.kids || []).slice()
              var kidIndex = -1
              for (var ki = 0; ki < kidList.length; ki++) if (kidList[ki].id === g.id) { kidIndex = ki; break }
              if (kidIndex >= 0) {
                var moved = Object.assign({}, kidList[kidIndex])
                moved.x = Math.min(Math.max(0, Math.round(gx + (g.wantX || 0))), Math.max(0, dc.w - (moved.w || 40)))
                moved.y = Math.min(Math.max(0, Math.round(gy + (g.wantY || 0))), Math.max(0, dc.h - (moved.h || 40)))
                kidList.splice(kidIndex, 1)
                var nextEls = dc.els.map(function (e, ii) {
                  return ii === gi ? Object.assign({}, e, { props: Object.assign({}, e.props, { kids: kidList }) }) : e
                }).concat([moved])
                pushPast(nextEls)
                setDoc(prev => Object.assign({}, prev, { els: nextEls }))
                setSel(moved.id); setEnter(null)
                setDirty(true)
                tip('已把成员移出整体，成为独立元素（Ctrl+Z 可退回）')
                return
              }
            }
          }
          setDirty(true)
          tip('已移动整体里的成员（Ctrl+Z 可退回）')
          return
        }`)

fs.writeFileSync(p, c, 'utf8')
console.log('kid-detach patched')
