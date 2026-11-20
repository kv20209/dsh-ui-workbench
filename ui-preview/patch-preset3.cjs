const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const start = c.indexOf('  function applyPreset(key) {')
if (start < 0) throw new Error('applyPreset not found')
const endMark = "\n  }\n"
const end = c.indexOf(endMark, start)
const repl = `  function applyPreset(key) {
    var W = docRef.current.w
    var H = docRef.current.h
    var mk = function (kind, props, box, style, name) {
      var e = el(kind, props, box)
      if (style) e.style = Object.assign({}, e.style || {}, style)
      if (name) e.name = name
      return e
    }
    var els = []
    if (key === 'login') {
      els = [
        mk('rect', {}, { x: Math.round(W / 2) - 160, y: 80, w: 320, h: 300 }, { bg: '#ffffff', radius: 12, shadow: 'lg' }, '登录卡片'),
        mk('text', { text: '欢迎回来' }, { x: Math.round(W / 2) - 128, y: 108, w: 256, h: 30 }, { fs: 18, fw: 700 }, '标题'),
        mk('rect', {}, { x: Math.round(W / 2) - 128, y: 156, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '账号框'),
        mk('rect', {}, { x: Math.round(W / 2) - 128, y: 200, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '密码框'),
        mk('button', { text: '登 录' }, { x: Math.round(W / 2) - 128, y: 250, w: 256, h: 36 }, {}, '登录按钮'),
      ]
    } else {
      els = [
        mk('rect', {}, { x: 0, y: 0, w: W, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶部栏'),
        mk('text', { text: '页面标题' }, { x: 16, y: 14, w: 240, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '标题'),
        mk('text', { text: '这里是一段说明文字，点两下可以直接改。' }, { x: 16, y: 72, w: 400, h: 20 }, {}, '说明'),
        mk('button', { text: '主要操作' }, { x: 16, y: 104, w: 110, h: 32 }, {}, '主按钮'),
        mk('button', { text: '次要操作' }, { x: 136, y: 104, w: 110, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '次按钮'),
      ]
    }
    layerMutate(function (prev) { return prev.concat(els) }, function (gs) { return gs })
    tip('已放入预设：' + els.length + ' 个元素')
  }
`
c = c.slice(0, start) + repl + c.slice(end + endMark.length)
fs.writeFileSync(p, c, 'utf8')
console.log('patched applyPreset v3')
