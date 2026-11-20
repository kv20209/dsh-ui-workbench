const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const start = c.indexOf('  function applyPreset(key) {')
if (start < 0) throw new Error('applyPreset not found')
const endMark = "\n  }\n"
const end = c.indexOf(endMark, start)
if (end < 0) throw new Error('applyPreset end not found')
const repl = `  function applyPreset(key) {
    var map = { dashboard: '看板', login: '登录', list: '列表', settings: '设置', form: '表单', profile: '登录' }
    var els = []
    try {
      els = genLayout(map[key] || '通用', docRef.current.w, docRef.current.h) || []
    } catch (err) {
      window.__presetErr = String(err && err.message ? err.message : err)
      els = []
    }
    window.__presetN = els.length
    if (!els.length) {
      var W = docRef.current.w
      var H = docRef.current.h
      els = [
        Object.assign({}, el('rect', {}, { x: 0, y: 0, w: W, h: 120 }), { style: { bg: '#2f5fd0', fillMode: 'solid' }, name: '预设标题条' }),
        Object.assign({}, el('text', { text: '示例标题' }, { x: 24, y: 28, w: 320, h: 34 }), { style: { color: '#ffffff', fs: 20, fw: 700 } }),
        el('text', { text: '这一段是预设放进来的内容，可以直接拖动修改。' }, { x: 24, y: 78, w: 420, h: 20 }),
        el('button', { text: '主要操作' }, { x: 24, y: 160, w: 120, h: 34 }),
      ]
    }
    layerMutate(function (prev) { return prev.concat(els) })
    tip('已放入预设：' + els.length + ' 个元素')
  }
`
c = c.slice(0, start) + repl + c.slice(end + endMark.length)
fs.writeFileSync(p, c, 'utf8')
console.log('patched applyPreset with fallback')
