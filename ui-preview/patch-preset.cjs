const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const rep1 = (from, to, label) => {
  const i = c.indexOf(from)
  if (i < 0) throw new Error('missing: ' + label)
  c = c.slice(0, i) + to + c.slice(i + from.length)
}

rep1("['comp', '组件'],", "['pre', '预设'],\n  ['comp', '组件'],", 'tab entry')
rep1("tab === 'comp'\n", "tab === 'pre'\n                ? presetPanelHtml()\n                : tab === 'comp'\n", 'body branch')

rep1("var gen = event.target.closest ? event.target.closest('[data-gen]') : null",
`var pre = event.target.closest ? event.target.closest('[data-preset]') : null
      if (pre) {
        event.stopPropagation()
        applyPreset(pre.getAttribute('data-preset'))
        return
      }
      var gen = event.target.closest ? event.target.closest('[data-gen]') : null`, 'gen handler')

const block = `  var PRESETS = [
    ['dashboard', '数据看板', '顶栏 + 三张统计卡 + 图表 + 表格'],
    ['login', '登录页', '居中卡片 + 两个输入框 + 主按钮'],
    ['list', '列表页', '标题 + 工具栏 + 数据表格'],
    ['settings', '设置页', '分组标题 + 开关行 + 保存按钮'],
    ['form', '表单页', '分区 + 多行输入 + 提交按钮'],
    ['profile', '个人中心', '头像 + 信息卡 + 操作行'],
  ]
  function presetPanelHtml() {
    var h = ['<div class="uis-pgrid">']
    PRESETS.forEach(function (it) {
      h.push('<button class="uis-pcard" data-preset="' + it[0] + '"><b>' + it[1] + '</b><small>' + it[2] + '</small><i>放入当前画布</i></button>')
    })
    h.push('</div>')
    h.push('<div class="uis-note">点一张卡片，整套元素会放到当前画布（可继续拖改）。要新开一页请用「生成」页的「生成新画布」。</div>')
    return h.join('')
  }
  function applyPreset(key) {
    var map = { dashboard: '看板', login: '登录', list: '列表', settings: '设置', form: '表单', profile: '登录' }
    var els = genLayout(map[key] || '通用', docRef.current.w, docRef.current.h)
    if (!els || !els.length) { tip('这个预设暂时没有内容'); return }
    layerMutate(function (prev) { return prev.concat(els) })
    tip('已放入预设：' + els.length + ' 个元素')
  }

`
rep1('function minePanelHtml(o) {', block + '  function minePanelHtml(o) {', 'minePanelHtml')

rep1('.uis-tabs{display:flex',
`.uis-pgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px}
  .uis-pcard{display:flex;flex-direction:column;gap:4px;align-items:flex-start;text-align:left;min-height:76px;padding:10px;border-radius:10px;border:1px solid #2a3242;background:#1a202b;color:#cfd6e4;font-family:inherit;cursor:pointer}
  .uis-pcard:hover{border-color:#4f7cff;background:#1d2534}
  .uis-pcard b{font-size:12.5px;color:#e7edf7}
  .uis-pcard small{font-size:10.5px;color:#7b8496;line-height:1.4}
  .uis-pcard i{font-style:normal;font-size:10px;color:#4f7cff;margin-top:auto}
  .uis-tabs{display:flex`, 'tabs css')

fs.writeFileSync(p, c, 'utf8')
console.log('patched preset tab')
