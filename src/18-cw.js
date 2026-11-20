    return p
  })
  var upd = null
  pages.forEach(function (p) { if (p.id === cur.pageId) upd = p })
  if (!upd) return
  pastRef.current.push(JSON.stringify(docRef.current))
  setDocSilent(Object.assign({}, cur, {
    pages: pages,
    els: upd.els || [],
    pageName: upd.name || '画布',
    w: upd.w || WA,
    h: upd.h || HA,
    bg: upd.bg || null,
    bgImg: upd.bgImg || null,
    fx: upd.fx || null,
    auto: upd.auto || null,
  }))
  setDirty(true)
  tip('已把「' + moving.name + '」移到另一页')
}

function layerMutate(fnEls, fnGroups) {
  var d = docRef.current
  pastRef.current.push(JSON.stringify(d))
  if (pastRef.current.length > 50) pastRef.current.shift()
  futureRef.current.length = 0
  var els = fnEls ? fnEls(d.els.slice()) : d.els
  var gs = fnGroups ? fnGroups((d.layGroups || []).slice()) : d.layGroups || []
  var pages = (d.pages || []).map(function (p) { return p.id === d.pageId ? Object.assign({}, p, { els: els }) : p })
  setDoc(Object.assign({}, d, { els: els, layGroups: gs, pages: pages }))
  setDirty(true)
}

function genLayout(text, W, H) {
  var t = String(text || '')
  var out = []
  var mk = function (kind, x, y, w, h, style, props, name) {
    return {
      id: 'el-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      kind: kind,
      name: name || kind,
      x: Math.max(0, Math.round(x)),
      y: Math.max(0, Math.round(y)),
      w: Math.max(12, Math.round(w)),
      h: Math.max(12, Math.round(h)),
      style: style || {},
      props: props || {},
    }
  }
  var isLogin = /登录|注册|login/i.test(t)
  var isMobile = /手机|移动|app|小程序/i.test(t)
  var isDash = /看板|数据|报表|后台|dashboard/i.test(t)
  if (isLogin) {
    var cw = Math.min(360, W - 40)
    var cx = (W - cw) / 2
    out.push(mk('rect', cx - 10, 60, cw + 20, H - 120, { bg: '#ffffff', radius: 14 }, {}, '登录卡'))
    out.push(mk('text', cx, 96, cw, 30, { color: '#1f2a3a', fs: 22, fw: 700, align: 'center' }, { text: '欢迎登录' }, '标题'))
    out.push(mk('rect', cx, 150, cw, 40, { bg: '#f4f7fc', radius: 8 }, {}, '账号输入框'))
    out.push(mk('text', cx + 12, 158, cw - 24, 24, { color: '#9aa7bb', fs: 13 }, { text: '请输入账号' }, '账号占位'))
    out.push(mk('rect', cx, 204, cw, 40, { bg: '#f4f7fc', radius: 8 }, {}, '密码输入框'))
    out.push(mk('text', cx + 12, 212, cw - 24, 24, { color: '#9aa7bb', fs: 13 }, { text: '请输入密码' }, '密码占位'))
    out.push(mk('button', cx, 264, cw, 42, { bg: '#2f5df0', color: '#fff', fs: 15, radius: 8 }, { text: '登录' }, '登录按钮'))
    return out
  }
  if (isMobile) {
    var mw = Math.min(W, 390)
    out.push(mk('rect', 0, 0, mw, 56, { bg: '#2f5df0', radius: 0 }, {}, '顶部栏'))
    out.push(mk('text', 16, 18, mw - 80, 22, { color: '#ffffff', fs: 16, fw: 600 }, { text: '首页' }, '页面标题'))
    for (var i = 0; i < 3; i++) {
      out.push(mk('rect', 16, 76 + i * 84, mw - 32, 72, { bg: '#ffffff', radius: 12 }, {}, '卡片 ' + (i + 1)))
      out.push(mk('text', 30, 88 + i * 84, mw - 60, 22, { color: '#1f2a3a', fs: 15, fw: 600 }, { text: '列表项 ' + (i + 1) }, '标题 ' + (i + 1)))
      out.push(mk('text', 30, 112 + i * 84, mw - 60, 20, { color: '#8b97aa', fs: 12 }, { text: '这里是一条说明文字' }, '说明 ' + (i + 1)))
    }
    return out
  }
  if (isDash) {
    out.push(mk('rect', 0, 0, W, 52, { bg: '#2f5df0', radius: 0 }, {}, '顶栏'))
    out.push(mk('text', 20, 16, 200, 24, { color: '#ffffff', fs: 17, fw: 600 }, { text: '数据看板' }, '标题'))
    out.push(mk('text', W - 300, 18, 260, 20, { color: '#dbe6ff', fs: 13 }, { text: '概览  明细  报表  设置' }, '导航'))
    var n = 3
    var gap = 16
    var cw2 = (W - 40 - gap * (n - 1)) / n
    for (var k = 0; k < n; k++) {
      var x0 = 20 + k * (cw2 + gap)
      out.push(mk('rect', x0, 72, cw2, 92, { bg: '#ffffff', radius: 12 }, {}, '统计卡 ' + (k + 1)))
      out.push(mk('text', x0 + 16, 86, cw2 - 32, 20, { color: '#8b97aa', fs: 12 }, { text: ['活跃用户', '新增订单', '转化率'][k] }, '标签 ' + (k + 1)))
      out.push(mk('text', x0 + 16, 110, cw2 - 32, 30, { color: '#1f2a3a', fs: 24, fw: 700 }, { text: ['12,480', '3,206', '4.2%'][k] }, '数值 ' + (k + 1)))
    }
    out.push(mk('rect', 20, 180, W - 40, Math.max(80, H - 260), { bg: '#ffffff', radius: 12 }, {}, '表格区'))
    out.push(mk('text', 36, 196, 300, 22, { color: '#1f2a3a', fs: 14, fw: 600 }, { text: '最近记录' }, '表格标题'))
    out.push(mk('button', W - 152, H - 60, 120, 36, { bg: '#2f5df0', color: '#fff', fs: 13, radius: 8 }, { text: '导出报表' }, '导出按钮'))
    return out
  }
  out.push(mk('text', 32, 32, Math.min(560, W - 64), 32, { color: '#1f2a3a', fs: 22, fw: 700 }, { text: '页面标题' }, '标题'))
  out.push(mk('text', 32, 68, Math.min(720, W - 64), 22, { color: '#7b8496', fs: 13 }, { text: '这里是一句副标题，说明这个页面的用途。' }, '副标题'))
  for (var m = 0; m < 3; m++) {
    var cw3 = Math.min(300, (W - 96) / 3)
    var cx3 = 32 + m * (cw3 + 16)
    out.push(mk('rect', cx3, 110, cw3, 140, { bg: '#ffffff', radius: 12 }, {}, '卡片 ' + (m + 1)))
    out.push(mk('text', cx3 + 16, 126, cw3 - 32, 22, { color: '#1f2a3a', fs: 15, fw: 600 }, { text: '功能 ' + (m + 1) }, '卡片标题 ' + (m + 1)))
    out.push(mk('text', cx3 + 16, 152, cw3 - 32, 60, { color: '#8b97aa', fs: 12 }, { text: '在这里写一句说明，讲清这个卡片代表什么。' }, '卡片说明 ' + (m + 1)))
  }
  out.push(mk('button', 32, 274, 132, 40, { bg: '#2f5df0', color: '#fff', fs: 14, radius: 8 }, { text: '开始使用' }, '主按钮'))
  return out
}

var AI_DEF = { url: 'http://127.0.0.1:11434/v1', model: 'qwen2.5', key: '' }
function aiCfg() {
  try { return Object.assign({}, AI_DEF, JSON.parse(localStorage.getItem('dsh-ui-studio:ai:v1') || '{}')) } catch (e) { return Object.assign({}, AI_DEF) }
}

function aiSaveCfg() {
  var saved = aiCfg()
  var cfg = {}
  ;['url', 'model', 'key'].forEach(function (k) {
    var n = document.querySelector('[data-ai="' + k + '"]')
    var v = n ? n.value.trim() : ''
    // Key 输入框从不回显已存的值；留空表示沿用旧的，不能拿空值把已存 Key 抹掉。
    cfg[k] = k === 'key' && !v ? (saved.key || '') : v
  })
  cfg.url = String(cfg.url || '').replace(/\/+$/, '')
  localStorage.setItem('dsh-ui-studio:ai:v1', JSON.stringify(cfg))
  AI_DRAFT.url = cfg.url
  AI_DRAFT.model = cfg.model
  AI_DRAFT.key = null
  tip(cfg.url && cfg.model ? '接口设置已保存（只存在本机）' : '已保存，但还缺接口地址或模型名')
}

function aiReadCfg() {
  var saved = aiCfg()
  var out = {}
  ;['url', 'model', 'key'].forEach(function (k) {