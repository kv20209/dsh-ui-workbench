const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const rep1 = (from, to, label) => {
  const i = c.indexOf(from)
  if (i < 0) throw new Error('missing: ' + label)
  c = c.slice(0, i) + to + c.slice(i + from.length)
}

// 卡片改成走已验证的 data-add 通道
rep1("<button class=\"uis-pcard\" data-preset=\"' + it[0] + '\">", "<button class=\"uis-pcard\" data-add=\"preset:' + it[0] + '\">", 'card markup')

// addElement 里支持多元素预设
rep1("next = shape === 'searchbar' ? presetSearchBar() : presetMenuBtn()",
`    if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
      var built = presetEls(shape)
      snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat(built) }))
      setSel(built[0].id)
      tip('已放入预设：' + built.length + ' 个元素')
      return
    }
    if (kind === 'preset') {
      next = shape === 'searchbar' ? presetSearchBar() : presetMenuBtn()`, 'addElement preset branch')

// 预设内容构造器（放在 presetPanelHtml 之前）
rep1('  function presetPanelHtml() {', `  function presetEls(key) {
    var W = docRef.current.w
    var mk = function (kind, props, box, style, name) {
      var e = el(kind, props, box)
      if (style) e.style = Object.assign({}, e.style || {}, style)
      if (name) e.name = name
      return e
    }
    if (key === 'login') {
      return [
        mk('rect', {}, { x: Math.round(W / 2) - 160, y: 80, w: 320, h: 300 }, { bg: '#ffffff', radius: 12 }, '登录卡片'),
        mk('text', { text: '欢迎回来' }, { x: Math.round(W / 2) - 128, y: 108, w: 256, h: 30 }, { fs: 18, fw: 700 }, '标题'),
        mk('rect', {}, { x: Math.round(W / 2) - 128, y: 156, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '账号框'),
        mk('rect', {}, { x: Math.round(W / 2) - 128, y: 200, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '密码框'),
        mk('button', { text: '登 录' }, { x: Math.round(W / 2) - 128, y: 250, w: 256, h: 36 }, {}, '登录按钮'),
      ]
    }
    return [
      mk('rect', {}, { x: 0, y: 0, w: W, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶部栏'),
      mk('text', { text: '页面标题' }, { x: 16, y: 14, w: 240, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '标题'),
      mk('text', { text: '这里是一段说明文字，双击可直接改。' }, { x: 16, y: 72, w: 400, h: 20 }, {}, '说明'),
      mk('button', { text: '主要操作' }, { x: 16, y: 104, w: 110, h: 32 }, {}, '主按钮'),
      mk('button', { text: '次要操作' }, { x: 136, y: 104, w: 110, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '次按钮'),
    ]
  }
  function presetPanelHtml() {`, 'presetEls')

// 删掉旧的 applyPreset 与其点击分支
const s2 = c.indexOf('  function applyPreset(key) {')
if (s2 > 0) {
  const e2 = c.indexOf("\n  }\n", s2)
  c = c.slice(0, s2) + c.slice(e2 + "\n  }\n".length)
}
const h1 = c.indexOf("      var pre = event.target.closest ? event.target.closest('[data-preset]') : null")
if (h1 > 0) {
  const hEnd = c.indexOf('      var gen = event.target.closest', h1)
  c = c.slice(0, h1) + c.slice(hEnd)
}

fs.writeFileSync(p, c, 'utf8')
console.log('preset via data-add path')
