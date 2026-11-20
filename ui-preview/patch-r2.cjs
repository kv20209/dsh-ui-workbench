const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// ⑪ 拖动数字框：拖动过程中只改显示，松手才提交一次（一步撤销）
const oldMove = `                moved = true
                input.blur()
                var next = startV + Math.round(dy / 2)
                onChange(next)`
const newMove = `                moved = true
                input.blur()
                var next = startV + Math.round(dy / 2)
                input.value = String(next)
                pending = next`
const oldUp = `              function onUp() {
                window.removeEventListener('pointermove', onMove)
                window.removeEventListener('pointerup', onUp)
              }`
const newUp = `              var pending = null
              function onUp() {
                window.removeEventListener('pointermove', onMove)
                window.removeEventListener('pointerup', onUp)
                if (moved && pending !== null) onChange(pending)
              }`
if (c.includes(oldMove)) c = c.replace(oldMove, newMove)
if (c.includes(oldUp)) c = c.replace(oldUp, newUp)

// ② 导出：给可点击元素加 tabindex，键盘可聚焦
const idx = c.indexOf("setAttribute('data-link-mode'")
if (idx > 0 && !c.includes("setAttribute('tabindex', '0')")) {
  const lineEnd = c.indexOf('\n', idx)
  c = c.slice(0, lineEnd) + "\n          tag.setAttribute('tabindex', '0')" + c.slice(lineEnd)
  console.log('tabindex added')
} else {
  console.log('tabindex anchor idx=', idx)
}
fs.writeFileSync(p, c, 'utf8')
console.log('done')
