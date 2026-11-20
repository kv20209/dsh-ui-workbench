    return [
      mk('rect', {}, { x: 0, y: 0, w: W, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶部栏'),
      mk('text', { text: '页面标题' }, { x: 16, y: 14, w: 240, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '标题'),
      mk('text', { text: '这里是一段说明文字，双击可直接改。' }, { x: 16, y: 72, w: 400, h: 20 }, {}, '说明'),
      mk('button', { text: '主要操作' }, { x: 16, y: 104, w: 110, h: 32 }, {}, '主按钮'),
      mk('button', { text: '次要操作' }, { x: 136, y: 104, w: 110, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '次按钮'),
    ]
  }
  function catEsc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }

  function catPanelHtml(doc) {
    var list = (doc && doc.cats) || []
    var h = []
    h.push('<div class="uis-sub" style="margin-top:14px">我的类目<i>整组复用：把一个整体存下来，别的页面一点就能放回去</i></div>')
    h.push('<div class="uis-preh"><button class="uis-pbtn sm" data-cat-act="save">＋ 存下选中的整体</button><i>先 Shift 多选 → 绑定成一个整体</i></div>')
    if (!list.length) h.push('<div class="uis-note">还没有类目。选中多个元素、点「绑定成一个整体」后，点上面的按钮就会出现在这里。</div>')
    else {
      h.push('<div class="uis-pgrid">')
      list.forEach(function (it) {
        var kids = (it.el && it.el.props && it.el.props.kids) || []
        h.push('<div class="uis-pcard" data-cat-act="put" data-cat="' + it.id + '"><b>' + catEsc(it.name) + '</b><span>' + kids.length + ' 个零件 · ' + it.w + '×' + it.h + '</span><span class="uis-catput">放入画布 →</span></div>')
      })
      h.push('</div>')
    }
    return h.join('')
  }

  

  

  function buildPreset(key) {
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
  function presetPanelHtml(doc) {
    var h = []
    var mine = (doc && doc.presets) || []
    h.push('<div class="uis-preh"><button class="uis-pbtn sm" data-preset-act="save">＋ 把当前画布存为预设</button><i>只存元素，存在本项目里；改完可再点「覆盖」</i></div>')
    PRESET_GROUPS.forEach(function (g) {
      h.push('<div class="uis-sub">' + g[0] + '<i>' + g[1] + '</i></div>')
      h.push('<div class="uis-pgrid">')
      PRESETS.forEach(function (it) {
        if (it[3] !== g[0]) return
        h.push('<button class="uis-pcard" data-add="preset:' + it[0] + '" title="' + catEsc(it[1] + ' — ' + it[2]) + '"><b>' + it[1] + '</b><small>' + it[2] + '</small><i>放入当前画布</i></button>')
      })
      h.push('</div>')
    })
    h.push('<div class="uis-sub">我的预设<i>自己存的，可改名 / 覆盖 / 删除</i></div>')
    if (!mine.length) h.push('<div class="uis-note">还没有自定义预设：点上面「把当前画布存为预设」，就会在这里多一张卡。</div>')
    else {
      h.push('<div class="uis-pgrid">')
      mine.forEach(function (it) {
        h.push('<div class="uis-pcard mine" data-add="my:' + it.id + '"><b>' + it.name + '</b><small>' + (it.els || []).length + ' 个元素 · ' + (it.w || 0) + '×' + (it.h || 0) + '</small><i>放入当前画布</i>'
          + '<span class="uis-pops"><a data-preset-act="rename" data-pid="' + it.id + '">改名</a><a data-preset-act="update" data-pid="' + it.id + '">覆盖</a><a class="del" data-preset-act="del" data-pid="' + it.id + '">删除</a></span></div>')
      })
      h.push('</div>')
    }
    h.push('<div class="uis-note">点卡片＝整套元素放到当前画布（可继续拖改）。弹窗类预设请先点顶栏「＋ 新建弹窗」再进来点。</div>')
    return h.join('')
  }

  var AI_DEF = { url: 'http://127.0.0.1:11434/v1', model: 'qwen2.5', key: '' }
var GEN_LABEL = { auto: '自动（DSH→本机→在线）', dsh: 'DSH 模型', local: '本机免费', api: '在线 API' }
var GEN_SHORT = { auto: '自动', dsh: 'DSH 模型', local: '本机免费', api: '在线 API' }
function genMode() { try { return localStorage.getItem('dsh-ui-studio:genmode:v1') || 'auto' } catch (e) { return 'auto' } }
function probeLocal() {
  var bases = ['http://127.0.0.1:11434/v1', 'http://127.0.0.1:1234/v1', 'http://127.0.0.1:8080/v1', 'http://127.0.0.1:8000/v1']
  function one(u) {
    return new Promise(function (res) {
      var t = setTimeout(function () { res('') }, 1200)
      fetch(u + '/models').then(function (r) { clearTimeout(t); res(r && r.ok ? u : '') }).catch(function () { clearTimeout(t); res('') })
    })
  }
  return bases.reduce(function (p, u) {
    return p.then(function (hit) { return hit ? hit : one(u) })
  }, Promise.resolve(''))
}
  function aiCfgTop() {
    try { return Object.assign({}, AI_DEF, JSON.parse(localStorage.getItem('dsh-ui-studio:ai:v1') || '{}')) } catch (e) { return Object.assign({}, AI_DEF) }
  }

  // 「本机探测 / 测试连接」的结果卡状态：放在模块级，左栏因文档变化重渲染也不丢。
  var AI_RES = { probe: null, test: null, busy: '' }
  // 接口设置的「未保存草稿」：左栏一旦重渲染（例如弹 tip），输入框会用草稿值还原，避免刚填的地址/模型被重置。
  var AI_DRAFT = { url: null, model: null, key: null }
  var AI_ACC_OPEN = false

  function aiVal(k) {
    return AI_DRAFT[k] != null ? AI_DRAFT[k] : (aiCfgTop()[k] || '')
  }

  function aiEsc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }

  function aiModelChips(models, base) {
    return (models || []).slice(0, 12).map(function (m) {
      return '<i class="uis-aichip" data-ai-fill="model" data-ai-val="' + aiEsc(m) + '" data-ai-base="' + aiEsc(base || '') + '" title="填入这个模型名">' + aiEsc(m) + '</i>'
    }).join('')
  }

  function aiDshLine(dsh) {
    if (!dsh) return ''
    var ok = !!(dsh.available && dsh.provider && dsh.hasParent)
    return '<div class="it">DSH 模型：' + (ok
      ? '<span class="ok">就绪（提供方 ' + aiEsc(dsh.provider) + '）</span>'
      : '<span class="bad">不可用</span> <span class="models">' + aiEsc(dsh.reason || '') + '</span>') + '</div>'
  }

  function aiProbeHtml(r) {
    if (!r) return ''
    if (r.error) return '<b>本机探测</b> <span class="bad">失败</span><div class="models">' + aiEsc(r.error) + '</div>'