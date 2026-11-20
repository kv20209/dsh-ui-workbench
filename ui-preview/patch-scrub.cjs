const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const anchor = "            onClick: function (event) { event.stopPropagation() },\n"
if (!c.includes(anchor)) throw new Error('numField anchor missing')
if (!c.includes('scrub-num')) {
  const ins = `            title: '上下拖动可调数值（左右键微调）',\n` +
`            'data-scrub': 'scrub-num',\n` +
`            onPointerDown: function (event) {\n` +
`              if (event.button !== 0) return\n` +
`              var input = event.currentTarget\n` +
`              var startY = event.clientY\n` +
`              var startV = Math.round(value)\n` +
`              var moved = false\n` +
`              function onMove(e2) {\n` +
`                var dy = startY - e2.clientY\n` +
`                if (!moved && Math.abs(dy) < 3) return\n` +
`                moved = true\n` +
`                input.blur()\n` +
`                var next = startV + Math.round(dy / 2)\n` +
`                onChange(next)\n` +
`              }\n` +
`              function onUp() {\n` +
`                window.removeEventListener('pointermove', onMove)\n` +
`                window.removeEventListener('pointerup', onUp)\n` +
`              }\n` +
`              window.addEventListener('pointermove', onMove)\n` +
`              window.addEventListener('pointerup', onUp)\n` +
`            },\n`
  c = c.replace(anchor, ins + anchor)
}
// 光标提示
if (!c.includes('.uis-num{cursor:ns-resize')) {
  c = c.replace('var CSS = `', 'var CSS = `\n.uis-num{cursor:ns-resize}')
}
fs.writeFileSync(p, c, 'utf8')
console.log('numField scrubbed ok, size', c.length)
