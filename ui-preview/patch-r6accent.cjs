const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 每套预设一个点缀色：统一给“主按钮 + 图表标题色”上色（不动版式，安全）
if (!c.includes('var PRESET_ACCENT')) {
  c = c.replace('function presetEls(key, canvasW, canvasH) {',
`var PRESET_ACCENT = {
  dashboard: '#2f5fd0', report: '#1aa06a', detail: '#7a5cf0', list: '#2f7fd0',
  grid: '#d97a1a', login: '#2f5fd0', form: '#3f8fd0', settings: '#5b6b86',
  profile: '#c2557a', empty: '#8d99ad', pricing: '#d9a441', mobile: '#2f9fd0',
}
function presetAccent(key) { return PRESET_ACCENT[key] || '#2f5fd0' }
function accentEls(list, key) {
  var acc = presetAccent(key)
  list.forEach(function (e) {
    if (e.kind === 'button') {
      e.style = Object.assign({}, e.style || {}, { bg: acc, color: '#ffffff', fillMode: 'solid' })
    }
    if (e.kind === 'chart' && e.style) e.style.accent = acc
    if (e.kind === 'h2' && e.style) e.style.accent = acc
  })
  return list
}
function presetEls(key, canvasW, canvasH) {`)
  c = c.replace("var built = presetEls(shape, pw, ph)", "var built = accentEls(presetEls(shape, pw, ph), shape)")
  c = c.replace("var built = presetEls(shape, docRef.current.w, docRef.current.h)", "var built = accentEls(presetEls(shape, docRef.current.w, docRef.current.h), shape)")
}
fs.writeFileSync(p, c, 'utf8')
console.log('preset accent patched')
