const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// A. 滚动触发：只播一轮
c = c.replace(`        s.animationIterationCount = st.animClick ? '1' : (loopIt ? 'infinite' : '1')`,
`        s.animationIterationCount = (st.animClick || st.animScroll) ? '1' : (loopIt ? 'infinite' : '1')`)

// B. 编辑器/预览：滚动触发默认不播（等进入视口再播）
c = c.replace(`                    var playN = playKey[e.id] || 0
                    var showAnimNow = enterAnim || playN > 0`,
`                    var scrollAnim = hasAnim && !!animS.animScroll
                    var playN = playKey[e.id] || 0
                    var showAnimNow = scrollAnim ? false : (enterAnim || playN > 0)`)

// C. 导出：写 data-anim-scroll（带上动画名与时长），并让内联 animationName 为 none
c = c.replace(`            var clickOn = !!e.style.animClick
            ael.setAttribute('data-anim-enter', enterOn ? '1' : '0')`,
`            var clickOn = !!e.style.animClick
            var scrollOn = !!e.style.animScroll
            ael.setAttribute('data-anim-enter', (enterOn && !scrollOn) ? '1' : '0')
            if (scrollOn) {
              ael.setAttribute('data-anim-scroll', '1')
              ael.setAttribute('data-anim', 'uis-' + abase)
              ael.setAttribute('data-anim-dur', String(e.style.animDur || (an2 && an2.dur) || 600))
              ael.style.animationName = 'none'
            }`)

fs.writeFileSync(p, c, 'utf8')
console.log('scroll trigger core patched')
