const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const a1 = "colorField('色标 1', st.grad1 || '#4f7cff', function (c) { stylePatch({ grad1: c, fillMode: 'grad' }, 'g1') }),"
const a2 = "colorField('色标 2', st.grad2 || '#8f6bff', function (c) { stylePatch({ grad2: c, fillMode: 'grad' }, 'g2') }),"
if (!c.includes(a1) || !c.includes(a2)) throw new Error('grad rows missing')
if (!c.includes('eyeBtn(function (hex) { stylePatch({ grad1')) {
  const n1 = `h('div', { className: 'uis-drow' },\n              ` + a1 + `\n              eyeBtn(function (hex) { stylePatch({ grad1: hex, fillMode: 'grad' }, 'g1') }),\n            ),`
  const n2 = `h('div', { className: 'uis-drow' },\n              ` + a2 + `\n              eyeBtn(function (hex) { stylePatch({ grad2: hex, fillMode: 'grad' }, 'g2') }),\n            ),`
  c = c.replace(a1, n1).replace(a2, n2)
}
// ③ 5 项选项改 3+2 两行，避免“打开弹窗”折行
c = c.replace('.uis-mini5{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}',
  '.uis-mini5{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}')
c = c.replace('.uis-mini5 div{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px}',
  '.uis-mini5 div{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px}')
c = c.replace('.uis-seg:has(> div:nth-child(5)):not(:has(> div:nth-child(6))){grid-template-columns:repeat(5,1fr)}',
  '.uis-seg:has(> div:nth-child(5)):not(:has(> div:nth-child(6))){grid-template-columns:repeat(3,1fr)}')
fs.writeFileSync(p, c, 'utf8')
console.log('grad droppers + 3+2 done')
