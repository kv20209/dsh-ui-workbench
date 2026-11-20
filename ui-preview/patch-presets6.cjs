const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const rep1 = (from, to, label) => {
  const i = c.indexOf(from)
  if (i < 0) throw new Error('missing: ' + label)
  c = c.slice(0, i) + to + c.slice(i + from.length)
}

// 1) 预设清单扩到 12 张
const s1 = c.indexOf('  var PRESETS = [')
if (s1 < 0) throw new Error('PRESETS not found')
const e1 = c.indexOf('  ]', s1)
if (e1 < 0) throw new Error('PRESETS end not found')
const presets = `  var PRESETS = [
    ['dashboard', '数据看板', '顶栏 + 三张统计卡 + 图表 + 表格'],
    ['detail', '详情页', '大标题 + 左右两栏信息'],
    ['report', '报表页', '筛选行 + 图表 + 排行榜'],
    ['list', '列表页', '标题 + 工具栏 + 多行记录'],
    ['grid', '卡片列表', '两列卡片自选'],
    ['login', '登录页', '居中卡片 + 输入 + 主按钮'],
    ['form', '表单页', '分区 + 多行输入 + 提交'],
    ['settings', '设置页', '开关行 + 说明 + 保存'],
    ['profile', '个人中心', '头像 + 信息卡 + 操作行'],
    ['empty', '空状态页', '图标 + 一句话 + 主按钮'],
    ['pricing', '价格页', '三列套餐 + 推荐标'],
    ['mobile', '手机竖版', '390 宽的顶栏 + 列表'],
  ]`
c = c.slice(0, s1) + presets + c.slice(e1 + 3)

// 2) 插入 buildPreset（各卡片不同版式）
rep1('  function presetPanelHtml(doc) {', `  function buildPreset(key) {
    var W = docRef.current.w
    var H = docRef.current.h
    var out = []
    var mk = function (kind, props, box, style, name) {
      var e = el(kind, props, box)
      if (style) e.style = Object.assign({}, e.style || {}, style)
      if (name) e.name = name
      out.push(e)
      return e
    }
    var bar = function (h) { mk('rect', {}, { x: 0, y: 0, w: W, h: h }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶部栏') }
    var title = function (t, y) { mk('text', { text: t }, { x: 16, y: y, w: Math.min(W - 32, 420), h: 28 }, { fs: 16, fw: 600 }, '标题') }
    var card = function (x, y, w, h, name) { mk('rect', {}, { x: x, y: y, w: w, h: h }, { bg: '#ffffff', radius: 10 }, name || '卡片') }
    if (key === 'login') {
      card(Math.round(W / 2) - 160, 70, 320, 300, '登录卡片')
      mk('text', { text: '欢迎回来' }, { x: Math.round(W / 2) - 128, y: 96, w: 256, h: 30 }, { fs: 18, fw: 700 }, '标题')
      mk('rect', {}, { x: Math.round(W / 2) - 128, y: 144, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '账号框')
      mk('rect', {}, { x: Math.round(W / 2) - 128, y: 188, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '密码框')
      mk('button', { text: '登 录' }, { x: Math.round(W / 2) - 128, y: 238, w: 256, h: 36 }, {}, '登录按钮')
      mk('text', { text: '忘记密码？' }, { x: Math.round(W / 2) - 128, y: 286, w: 120, h: 18 }, { fs: 11, color: '#2f5fd0' }, '辅助链接')
      return out
    }
    if (key === 'mobile') {
      mk('rect', {}, { x: 0, y: 0, w: 390, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '手机顶栏')
      mk('text', { text: '首页' }, { x: 16, y: 14, w: 120, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '标题')
      for (var i = 0; i < 5; i++) mk('rect', {}, { x: 12, y: 72 + i * 56, w: 366, h: 48 }, { bg: '#f5f8ff', radius: 8 }, '列表项 ' + (i + 1))
      return out
    }
    if (key === 'empty') {
      mk('shape', { shape: 'round' }, { x: Math.round(W / 2) - 36, y: 120, w: 72, h: 72 }, { bg: '#e8eefc', fillMode: 'solid' }, '空状态图标')
      mk('text', { text: '这里还没有内容' }, { x: Math.round(W / 2) - 110, y: 210, w: 220, h: 24 }, { fs: 14, fw: 600, align: 'center' }, '主文案')
      mk('text', { text: '点下面按钮新建一条' }, { x: Math.round(W / 2) - 110, y: 240, w: 220, h: 20 }, { fs: 11, color: '#8d99ad', align: 'center' }, '副文案')
      mk('button', { text: '新建' }, { x: Math.round(W / 2) - 50, y: 274, w: 100, h: 32 }, {}, '主按钮')
      return out
    }
    if (key === 'pricing') {
      title('选择套餐', 24)
      var xs = [16, Math.round(W / 2) - 110, W - 236]
      xs.forEach(function (x, i) {
        card(x, 80, 220, 300, '套餐 ' + (i + 1))
        mk('text', { text: ['基础', '标准', '专业'][i] }, { x: x + 20, y: 100, w: 180, h: 24 }, { fs: 14, fw: 600 }, '套餐名')
        mk('text', { text: ['¥9', '¥29', '¥59'][i] + ' / 月' }, { x: x + 20, y: 132, w: 180, h: 30 }, { fs: 22, fw: 700, color: '#2f5fd0' }, '价格')
        mk('text', { text: '包含基础功能与在线支持', w: 0 }, { x: x + 20, y: 176, w: 180, h: 36 }, { fs: 11, color: '#7b8496' }, '说明')
        mk('button', { text: i === 1 ? '立即升级' : '选择' }, { x: x + 20, y: 330, w: 180, h: 32 }, {}, '购买按钮')
      })
      return out
    }
    if (key === 'settings') {
      title('设置', 20)
      for (var j = 0; j < 4; j++) {
        var y = 64 + j * 64
        mk('text', { text: ['消息通知', '自动保存', '夜间模式', '声音提示'][j] }, { x: 16, y: y + 12, w: 240, h: 22 }, { fs: 13 }, '设置项')
        mk('text', { text: '打开后将在后台生效' }, { x: 16, y: y + 34, w: 240, h: 18 }, { fs: 10.5, color: '#8d99ad' }, '说明')
        mk('rect', {}, { x: W - 76, y: y + 14, w: 44, h: 24 }, { bg: j % 2 === 0 ? '#2f5fd0' : '#d8e0ee', radius: 12 }, '开关')
      }
      mk('button', { text: '保存设置' }, { x: 16, y: 64 + 4 * 64 + 8, w: 120, h: 32 }, {}, '保存按钮')
      return out
    }
    if (key === 'form') {
      title('新建记录', 20)
      var labels = ['名称', '类型', '负责人', '备注']
      labels.forEach(function (lb, k) {
        var y = 64 + k * 62
        mk('text', { text: lb }, { x: 16, y: y, w: 80, h: 18 }, { fs: 11, color: '#7b8496' }, '字段名')
        mk('rect', {}, { x: 16, y: y + 20, w: Math.min(W - 32, 480), h: k === 3 ? 56 : 30 }, { bg: '#f2f5fb', radius: 7 }, '输入框')
      })
      mk('button', { text: '提交' }, { x: 16, y: 64 + 4 * 62 + 40, w: 100, h: 32 }, {}, '提交按钮')
      mk('button', { text: '取消' }, { x: 128, y: 64 + 4 * 62 + 40, w: 100, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '取消按钮')
      return out
    }
    if (key === 'profile') {
      mk('shape', { shape: 'round' }, { x: Math.round(W / 2) - 36, y: 32, w: 72, h: 72 }, { bg: '#c9d6f5', fillMode: 'solid' }, '头像')
      mk('text', { text: '用户昵称' }, { x: Math.round(W / 2) - 80, y: 118, w: 160, h: 26 }, { fs: 16, fw: 600, align: 'center' }, '昵称')
      mk('text', { text: '产品设计 · 上海' }, { x: Math.round(W / 2) - 80, y: 146, w: 160, h: 18 }, { fs: 11, color: '#8d99ad', align: 'center' }, '简介')
      card(16, 186, W - 32, 120, '信息卡')
      mk('text', { text: '邮箱　user@example.com' }, { x: 36, y: 206, w: 380, h: 20 }, { fs: 12 }, '信息 1')
      mk('text', { text: '加入时间　2026-01-08' }, { x: 36, y: 234, w: 380, h: 20 }, { fs: 12 }, '信息 2')
      mk('button', { text: '编辑资料' }, { x: 16, y: 322, w: 110, h: 32 }, {}, '主按钮')
      mk('button', { text: '退出登录' }, { x: 138, y: 322, w: 110, h: 32 }, { bg: '#fdeaea', color: '#e0533d' }, '危险按钮')
      return out
    }
    if (key === 'detail') {
      bar(56)
      mk('text', { text: '订单 #2026-0081' }, { x: 16, y: 14, w: 320, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '页面标题')
      card(16, 76, Math.round(W / 2) - 28, 220, '基本信息')
      card(Math.round(W / 2) + 12, 76, Math.round(W / 2) - 28, 220, '金额与状态')
      ;['下单时间', '付款方式', '收货地址', '备注'].forEach(function (lb, k) {
        mk('text', { text: lb + '　—' }, { x: 32, y: 96 + k * 44, w: 300, h: 20 }, { fs: 12 }, lb)
      })
      mk('text', { text: '合计  ¥ 1,280.00' }, { x: Math.round(W / 2) + 28, y: 100, w: 260, h: 26 }, { fs: 16, fw: 700 }, '合计')
      mk('button', { text: '确认收货' }, { x: Math.round(W / 2) + 12, y: 320, w: 120, h: 32 }, {}, '主操作')
      return out
    }
    if (key === 'report') {
      title('经营报表', 20)
      mk('rect', {}, { x: 16, y: 56, w: 96, h: 26 }, { bg: '#f2f5fb', radius: 7 }, '筛选：近 7 天')
      mk('rect', {}, { x: 122, y: 56, w: 96, h: 26 }, { bg: '#f2f5fb', radius: 7 }, '筛选：全部渠道')
      card(16, 96, W - 32, 200, '趋势图')
      mk('text', { text: '近 7 日趋势' }, { x: 32, y: 110, w: 200, h: 20 }, { fs: 12, fw: 600 }, '图表标题')
      for (var b = 0; b < 7; b++) mk('rect', {}, { x: 44 + b * 64, y: 230 - (30 + (b % 4) * 26), w: 34, h: 30 + (b % 4) * 26 }, { bg: '#4f7cff', radius: 4 }, '柱 ' + (b + 1))
      card(16, 308, W - 32, 140, '排行榜')
      for (var r = 0; r < 3; r++) mk('text', { text: (r + 1) + '　商品名称 ' + (r + 1) }, { x: 32, y: 324 + r * 32, w: 320, h: 20 }, { fs: 12 }, '排行 ' + (r + 1))
      return out
    }
    if (key === 'list') {
      title('记录列表', 20)
      mk('rect', {}, { x: 16, y: 56, w: 150, h: 26 }, { bg: '#f2f5fb', radius: 7 }, '搜索框')
      mk('button', { text: '新建' }, { x: W - 96, y: 56, w: 80, h: 26 }, {}, '新建按钮')
      mk('rect', {}, { x: 16, y: 96, w: W - 32, h: 34 }, { bg: '#f7f9fd', radius: 6 }, '表头')
      ;['名称', '状态', '时间', '操作'].forEach(function (t, k) {
        mk('text', { text: t }, { x: 28 + k * Math.round((W - 60) / 4), y: 104, w: 80, h: 18 }, { fs: 10.5, color: '#8d99ad' }, '表头 ' + t)
      })
      for (var row = 0; row < 5; row++) {
        var ry = 136 + row * 40
        mk('rect', {}, { x: 16, y: ry, w: W - 32, h: 36 }, { bg: row % 2 ? '#fbfcfe' : '#ffffff', radius: 5 }, '行 ' + (row + 1))
        mk('text', { text: '数据同步 / 记录 ' + (row + 1) }, { x: 28, y: ry + 9, w: 240, h: 18 }, { fs: 12 }, '名称 ' + (row + 1))
        mk('text', { text: row % 3 === 0 ? '进行中' : '成功' }, { x: 28 + Math.round((W - 60) / 4), y: ry + 9, w: 80, h: 18 }, { fs: 11, color: row % 3 === 0 ? '#3f6bff' : '#1aa06a' }, '状态 ' + (row + 1))
        mk('text', { text: '02:' + (10 + row) }, { x: 28 + 2 * Math.round((W - 60) / 4), y: ry + 9, w: 80, h: 18 }, { fs: 11, color: '#7b8496' }, '时间 ' + (row + 1))
      }
      return out
    }
    if (key === 'grid') {
      title('素材库', 20)
      var cols = 3
      var cw = Math.round((W - 32 - (cols - 1) * 12) / cols)
      for (var g = 0; g < 6; g++) {
        var gx = 16 + (g % cols) * (cw + 12)
        var gy = 60 + Math.floor(g / cols) * (cw * 0.72 + 40)
        card(gx, gy, cw, Math.round(cw * 0.72) + 26, '卡片 ' + (g + 1))
        mk('text', { text: '卡片标题 ' + (g + 1) }, { x: gx + 12, y: gy + Math.round(cw * 0.72) - 18, w: cw - 24, h: 20 }, { fs: 12, fw: 600 }, '卡片标题')
      }
      return out
    }
    // dashboard 默认
    bar(56)
    mk('text', { text: '数据总览' }, { x: 16, y: 14, w: 240, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '页面标题')
    for (var s = 0; s < 3; s++) {
      var sx = 16 + s * Math.round((W - 32 - 24) / 3 + 12)
      card(sx, 76, Math.round((W - 32 - 24) / 3), 92, '统计卡 ' + (s + 1))
      mk('text', { text: ['活跃用户', '新增订单', '失败率'][s] }, { x: sx + 14, y: 90, w: 120, h: 18 }, { fs: 11, color: '#7b8496' }, '标签')
      mk('text', { text: ['12,480', '3,206', '0.42%'][s] }, { x: sx + 14, y: 112, w: 160, h: 30 }, { fs: 20, fw: 700 }, '数值')
    }
    card(16, 184, W - 32, 200, '趋势图')
    mk('text', { text: '近 7 日趋势' }, { x: 32, y: 198, w: 200, h: 20 }, { fs: 12, fw: 600 }, '图表标题')
    for (var q = 0; q < 7; q++) mk('rect', {}, { x: 60 + q * Math.round((W - 140) / 7), y: 340 - (24 + (q % 4) * 22), w: 34, h: 24 + (q % 4) * 22 }, { bg: '#4f7cff', radius: 4 }, '柱 ' + (q + 1))
    return out
  }
  function presetPanelHtml() {`, 'buildPreset')

// 3) addElement 的 preset 分支改用 buildPreset
const a1 = c.indexOf("        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {")
if (a1 < 0) throw new Error('preset branch not found')
const a2 = c.indexOf("        if (kind === 'preset') {\n          next = shape", a1)
if (a2 < 0) throw new Error('preset branch end not found')
const branch = `        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
          try {
            var built = buildPreset(shape)
            snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat(built) }))
            setSel(built[0].id)
            tip('已放入预设：' + built.length + ' 个元素')
          } catch (err) {
            tip('预设失败：' + (err && err.message ? err.message : err))
          }
          return
        }
`
c = c.slice(0, a1) + branch + c.slice(a2)
fs.writeFileSync(p, c, 'utf8')
console.log('presets expanded to 12')
