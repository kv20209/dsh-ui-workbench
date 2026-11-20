const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 1) 回退「滚动触发不播」：改用原生 scroll-driven animation（animation-timeline: view()）
c = c.replace(`                    var scrollAnim = hasAnim && !!animS.animScroll
                    var playN = playKey[e.id] || 0
                    var showAnimNow = scrollAnim ? false : (enterAnim || playN > 0)`,
`                    var playN = playKey[e.id] || 0
                    var showAnimNow = enterAnim || playN > 0`)

// 2) elStyle：滚动触发的动画挂 view() 时间轴
c = c.replace(`        var loopIt = (an && an.cat === 'loop') || st.animLoop
        s.animationIterationCount = (st.animClick || st.animScroll) ? '1' : (loopIt ? 'infinite' : '1')`,
`        var loopIt = (an && an.cat === 'loop') || st.animLoop
        if (st.animScroll) {
          s.animationTimeline = 'view()'
          s.animationRange = 'entry 0% entry 60%'
          s.animationIterationCount = '1'
        } else {
          s.animationIterationCount = st.animClick ? '1' : (loopIt ? 'infinite' : '1')
        }`)

// 3) 导出：滚动触发元素写完整动画属性 + 时间轴（不再只写 data-*）
c = c.replace(`            if (scrollOn) {
              ael.setAttribute('data-anim-scroll', '1')
              ael.setAttribute('data-anim', 'uis-' + abase)
              ael.setAttribute('data-anim-dur', String(e.style.animDur || (an2 && an2.dur) || 600))
              ael.style.animationName = 'none'
            }`,
`            if (scrollOn) {
              ael.setAttribute('data-anim-scroll', '1')
              ael.setAttribute('data-anim', 'uis-' + abase)
              ael.setAttribute('data-anim-dur', String(e.style.animDur || (an2 && an2.dur) || 600))
              ael.style.animationName = 'uis-' + abase
              ael.style.animationDuration = String(e.style.animDur || (an2 && an2.dur) || 600) + 'ms'
              ael.style.animationFillMode = 'both'
              ael.style.animationTimingFunction = 'ease'
              ael.style.animationTimeline = 'view()'
              ael.style.animationRange = 'entry 0% entry 60%'
              ael.style.animationIterationCount = '1'
            }`)

// 4) 右栏：两个开关后面加第三个「滚动到才播」
c = c.replace(`                className: 'uis-tgl' + (selected.style.animClick ? ' on' : ''),
                onClick: function () {
                  var ck = !!selected.style.animClick`,
`                className: 'uis-tgl' + (selected.style.animClick ? ' on' : ''),
                onClick: function () {
                  var ck = !!selected.style.animClick`)
if (!c.includes("滚动到才播")) {
  const marker = "stylePatch({ animClick: !ck }, 'aclk')"
  const idx = c.indexOf(marker)
  if (idx < 0) throw new Error('click toggle marker missing')
  const close = c.indexOf('},', idx)
  const insert = `,
              h('div', {
                className: 'uis-tgl' + (selected.style.animScroll ? ' on' : ''),
                onClick: function () {
                  var sk = !!selected.style.animScroll
                  stylePatch({ animScroll: !sk }, 'ascl')
                }
              }, '滚动到才播')`
  c = c.slice(0, close + 2) + insert + c.slice(close + 2)
}
fs.writeFileSync(p, c, 'utf8')
console.log('scroll trigger patched (timeline + toggle)')
