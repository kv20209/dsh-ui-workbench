    var TABS = [
      ['pre', '预设'],
  ['comp', '组件'],
      ['anim', '动效库'],
      ['mine', '生成'],
['layer', '图层'],
    ]

    // —— 动效库（FR-8）：61 种内置，全部是 CSS keyframes，导出时原样内联 —— //
    var ANIMS = [
      ['fadeIn', '淡入', 'in', 400, '{from{opacity:0}to{opacity:1}}'],
      ['fadeUp', '上浮淡入', 'in', 420, '{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}'],
      ['fadeDown', '下潜淡入', 'in', 420, '{from{opacity:0;transform:translateY(-18px)}to{opacity:1;transform:none}}'],
      ['fadeLeft', '左滑淡入', 'in', 420, '{from{opacity:0;transform:translateX(22px)}to{opacity:1;transform:none}}'],
      ['fadeRight', '右滑淡入', 'in', 420, '{from{opacity:0;transform:translateX(-22px)}to{opacity:1;transform:none}}'],
      ['zoomIn', '放大进入', 'in', 380, '{from{opacity:0;transform:scale(.86)}to{opacity:1;transform:scale(1)}}'],
      ['zoomOutIn', '缩小进入', 'in', 380, '{from{opacity:0;transform:scale(1.14)}to{opacity:1;transform:scale(1)}}'],
      ['flipX', '水平翻转', 'in', 520, '{from{opacity:0;transform:perspective(600px) rotateY(90deg)}to{opacity:1;transform:perspective(600px) rotateY(0)}}'],
      ['flipY', '垂直翻转', 'in', 520, '{from{opacity:0;transform:perspective(600px) rotateX(90deg)}to{opacity:1;transform:perspective(600px) rotateX(0)}}'],
      ['rotateIn', '旋转进入', 'in', 520, '{from{opacity:0;transform:rotate(-70deg) scale(.9)}to{opacity:1;transform:none}}'],
      ['blurIn', '模糊聚焦', 'in', 560, '{from{opacity:0;filter:blur(10px)}to{opacity:1;filter:blur(0)}}'],
      ['dropIn', '落下进入', 'in', 600, '{from{opacity:0;transform:translateY(-60px)}60%{transform:translateY(6px)}to{opacity:1;transform:none}}'],
      ['rollIn', '滚入', 'in', 620, '{from{opacity:0;transform:translateX(-60px) rotate(-120deg)}to{opacity:1;transform:none}}'],
      ['lightSpeed', '光速进入', 'in', 560, '{from{opacity:0;transform:translateX(120px) skewX(-30deg)}70%{transform:skewX(10deg)}to{opacity:1;transform:none}}'],
      ['jackIn', '弹入', 'in', 640, '{from{opacity:0;transform:scale(.4) rotate(30deg)}to{opacity:1;transform:none}}'],
      ['pulse', '脉冲', 'em', 900, '{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}'],
      ['bounceIn', '弹跳', 'em', 900, '{0%,100%{transform:translateY(0)}30%{transform:translateY(-12px)}55%{transform:translateY(0)}75%{transform:translateY(-5px)}}'],
      ['shake', '抖动', 'em', 600, '{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}'],
      ['swing', '摇摆', 'em', 900, '{0%,100%{transform:rotate(0)}25%{transform:rotate(6deg)}75%{transform:rotate(-6deg)}}'],
      ['wobble', '摇晃', 'em', 900, '{0%,100%{transform:translateX(0) rotate(0)}25%{transform:translateX(-6px) rotate(-3deg)}75%{transform:translateX(6px) rotate(3deg)}}'],
      ['tada', '惊喜', 'em', 900, '{0%,100%{transform:scale(1) rotate(0)}20%{transform:scale(.94) rotate(-4deg)}50%{transform:scale(1.08) rotate(4deg)}80%{transform:scale(.98) rotate(-2deg)}}'],
      ['heartbeat', '心跳', 'em', 1100, '{0%,100%{transform:scale(1)}14%{transform:scale(1.09)}28%{transform:scale(1)}42%{transform:scale(1.07)}}'],
      ['jello', '果冻', 'em', 900, '{0%,100%{transform:skewX(0)}25%{transform:skewX(-8deg)}50%{transform:skewX(6deg)}75%{transform:skewX(-3deg)}}'],
      ['rubber', '橡皮', 'em', 900, '{0%,100%{transform:scale(1,1)}30%{transform:scale(1.14,.86)}60%{transform:scale(.9,1.1)}}'],
      ['flash', '闪烁', 'em', 900, '{0%,100%{opacity:1}50%{opacity:.25}}'],
      ['pop', '弹一下', 'em', 500, '{0%{transform:scale(1)}40%{transform:scale(1.12)}100%{transform:scale(1)}}'],
      ['glowPulse', '光晕', 'em', 1600, '{0%,100%{box-shadow:0 0 0 rgba(79,124,255,0)}50%{box-shadow:0 0 26px rgba(79,124,255,.55)}}'],
      ['float', '漂浮', 'loop', 3200, '{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}'],
      ['drift', '漂移', 'loop', 5200, '{0%,100%{transform:translate(0,0)}33%{transform:translate(6px,-5px)}66%{transform:translate(-5px,4px)}}'],
      ['spinSlow', '慢旋转', 'loop', 6000, '{from{transform:rotate(0)}to{transform:rotate(360deg)}}'],
      ['breathe', '呼吸', 'loop', 2800, '{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.04);opacity:1}}'],
      ['marquee', '跑马灯', 'loop', 4000, '{0%{transform:translateX(0)}100%{transform:translateX(-24px)}}'],
      ['gradientShift', '渐变流动', 'loop', 6000, '{0%{background-position:0% 50%}100%{background-position:200% 50%}}'],
      ['scanline', '扫描线', 'loop', 3000, '{0%{background-position:0 -100%}100%{background-position:0 200%}}'],
      ['blink', '闪烁标', 'loop', 1400, '{0%,100%{opacity:1}50%{opacity:.35}}'],
      ['orbit', '环绕', 'loop', 4200, '{0%{transform:translate(10px,0)}25%{transform:translate(0,10px)}50%{transform:translate(-10px,0)}75%{transform:translate(0,-10px)}100%{transform:translate(10px,0)}}'],
      ['riseIn', '升起入场', 'in', 480, '{from{opacity:0;transform:translateY(44px) scale(.96)}70%{opacity:1}to{opacity:1;transform:none}}'],
      ['zoomBlurIn', '模糊放大入场', 'in', 560, '{from{opacity:0;transform:scale(1.18);filter:blur(8px)}to{opacity:1;transform:scale(1);filter:blur(0)}}'],
      ['skewIn', '斜切入场', 'in', 520, '{from{opacity:0;transform:translateX(-40px) skewX(14deg)}to{opacity:1;transform:none}}'],
      ['swingIn', '摇摆入场', 'in', 620, '{from{opacity:0;transform:rotate(-14deg) translateY(-18px)}60%{transform:rotate(4deg)}to{opacity:1;transform:none}}'],
      ['spiralIn', '螺旋入场', 'in', 640, '{from{opacity:0;transform:rotate(-160deg) scale(.4)}to{opacity:1;transform:rotate(0) scale(1)}}'],
      ['dropBounceIn', '弹跳落下', 'in', 700, '{0%{opacity:0;transform:translateY(-80px)}55%{opacity:1;transform:translateY(8px)}75%{transform:translateY(-4px)}100%{transform:none}}'],
      ['flipIn3D', '3D 翻页', 'in', 640, '{from{opacity:0;transform:perspective(800px) rotateX(72deg) translateY(-20px)}to{opacity:1;transform:none}}'],
      ['stretchIn', '横向展开', 'in', 520, '{from{opacity:.2;transform:scaleX(.2);transform-origin:left center}to{opacity:1;transform:scaleX(1)}}'],
      ['popIn', '弹性弹入', 'in', 600, '{0%{opacity:0;transform:scale(.5)}55%{opacity:1;transform:scale(1.06)}75%{transform:scale(.98)}100%{transform:scale(1)}}'],
      ['pulseRing', '波纹脉冲', 'em', 1400, '{0%{box-shadow:0 0 0 0 rgba(79,124,255,.45)}70%{box-shadow:0 0 0 16px rgba(79,124,255,0)}100%{box-shadow:0 0 0 0 rgba(79,124,255,0)}}'],
      ['shakeY', '纵向抖动', 'em', 700, '{0%,100%{transform:translateY(0)}20%{transform:translateY(-5px)}40%{transform:translateY(5px)}60%{transform:translateY(-3px)}80%{transform:translateY(3px)}}'],
      ['swingSoft', '轻摆', 'em', 1200, '{0%,100%{transform:rotate(0)}30%{transform:rotate(3deg)}70%{transform:rotate(-3deg)}}'],
      ['jellySoft', '软果冻', 'em', 1000, '{0%,100%{transform:scale(1,1)}25%{transform:scale(1.06,.94)}55%{transform:scale(.95,1.05)}80%{transform:scale(1.02,.98)}}'],
      ['flipXEm', '横向翻转', 'em', 900, '{0%,100%{transform:perspective(600px) rotateY(0)}50%{transform:perspective(600px) rotateY(180deg)}}'],
      ['buzz', '蜂鸣颤动', 'em', 360, '{0%,100%{transform:translate(0,0)}25%{transform:translate(1.6px,-1.2px)}50%{transform:translate(-1.4px,1.2px)}75%{transform:translate(1.2px,1.4px)}}'],
      ['flashFast', '快闪', 'em', 600, '{0%,100%{opacity:1}25%{opacity:.15}50%{opacity:1}75%{opacity:.15}}'],
      ['glowSoft', '柔光呼吸', 'em', 2200, '{0%,100%{text-shadow:0 0 0 rgba(122,162,255,0)}50%{text-shadow:0 0 14px rgba(122,162,255,.65)}}'],
      ['spinRev', '反向旋转', 'loop', 7000, '{from{transform:rotate(0)}to{transform:rotate(-360deg)}}'],
      ['floatDiag', '斜向漂浮', 'loop', 4200, '{0%,100%{transform:translate(0,0)}50%{transform:translate(8px,-10px)}}'],
      ['pendulum', '钟摆', 'loop', 2600, '{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}'],
      ['zoomLoop', '呼吸缩放', 'loop', 3000, '{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}'],
      ['shimmer', '微光扫过', 'loop', 2600, '{0%{filter:brightness(1)}50%{filter:brightness(1.35)}100%{filter:brightness(1)}}'],
      ['borderRun', '边框流光', 'loop', 3400, '{0%{box-shadow:0 0 0 1px rgba(122,162,255,.15)}50%{box-shadow:0 0 0 2px rgba(122,162,255,.55)}100%{box-shadow:0 0 0 1px rgba(122,162,255,.15)}}'],
      ['scanY', '竖向扫描', 'loop', 3200, '{0%{background-position:0 -100%}100%{background-position:0 200%}}'],
      ['bobSlow', '缓慢起伏', 'loop', 4800, '{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}'],
    ]

    var ANIM_CSS = ANIMS.map(function (a) {
      return '@keyframes uis-' + a[0] + a[4]
    }).join('\n') + '\n.uis-anim-demo{animation-duration:1s;animation-iteration-count:infinite;animation-timing-function:ease-in-out}'

    var ANIM_MAP = {}
    ANIMS.forEach(function (a) { ANIM_MAP[a[0]] = { id: a[0], name: a[1], cat: a[2], dur: a[3] } })
    var ANIM_CATS = [
      ['in', '进入类'],
      ['em', '强调类'],
      ['loop', '循环类'],
    ]
    CSS += '\n' + ANIM_CSS

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
      })
    }

    function animCardHtml(id, name, dur, cat, favs) {
      var star = favs.indexOf(id) >= 0 ? '★' : '☆'
      return (
        '<div class="uis-anim" data-anim="' + esc(id) + '">' +
        '<em class="star' + (star === '★' ? ' on' : '') + '" data-fav="' + esc(id) + '">' + star + '</em>' +
        '<div class="sq uis-anim-demo" style="animation-name:uis-' + esc(id) + '"></div>' +
        '<b>' + esc(name) + '</b><i>' + dur + 'ms</i></div>'
      )
    }

    function animPanelHtml(o) {
      var q = String(o.q || '').trim()
      var favs = o.favs || []
      var recent = o.recent || []
      var expanded = o.expanded || {}
      var h = []
      if (favs.length) {
        h.push('<div class="uis-h">收藏<small>' + favs.length + '</small></div><div class="uis-chips">')
        favs.forEach(function (id) {
          var an = ANIM_MAP[id]
          if (an) h.push('<span class="uis-chip star on" data-anim="' + esc(id) + '">★ ' + esc(an.name) + '</span>')
        })
        h.push('</div>')
      }
      if (recent.length) {
        h.push('<div class="uis-h">最近使用</div><div class="uis-chips">')
        recent.slice(0, 8).forEach(function (id) {
          var an = ANIM_MAP[id]
          if (an) h.push('<span class="uis-chip" data-anim="' + esc(id) + '">' + esc(an.name) + '</span>')
        })
        h.push('</div>')
      }
      h.push('<div class="uis-dash" data-newanim="1">+ 新建动效（从模板改参数）</div>')
      ANIM_CATS.forEach(function (c) {
        var list = ANIMS.filter(function (a) {
          return a[2] === c[0] && (!q || a[1].indexOf(q) >= 0 || a[0].toLowerCase().indexOf(q.toLowerCase()) >= 0)
        })
        if (!list.length) return
        var open = !!expanded[c[0]] || !!q
        var show = open ? list : list.slice(0, 8)
        h.push('<div class="uis-h">' + c[1] + '<small>' + list.length + ' 个</small></div><div class="uis-card2">')
        show.forEach(function (a) { h.push(animCardHtml(a[0], a[1], a[3], a[2], favs)) })
        h.push('</div>')
        if (list.length > 8) {
          h.push('<div class="uis-dash" data-cat="' + c[0] + '">' + (open ? '收起 ▲' : '展开全部 ' + list.length + ' 个 ▾') + '</div>')
        }
      })
      if (!ANIMS.some(function (a) { return !q || a[1].indexOf(q) >= 0 })) {
        h.push('<div class="uis-note" style="margin-top:12px">没找到「' + esc(q) + '」，换个词试试，或到「我的」新建一个。</div>')
      }
      h.push('<div class="uis-note" style="margin-top:14px">点卡片即应用到选中元素；点 ☆ 收藏。循环类动效会自动一直播放。</div>')
      return h.join('\n')
    }

  var PRESET_GROUPS = [
    ['页面', '整页骨架，放进当前画布后可直接拖改'],
    ['弹窗', '画布上的小确认窗'],
  ]
  var PRESETS = [
    ['dashboard', '数据看板', '顶栏 + 三张统计卡 + 图表 + 表格', '页面'],
    ['detail', '详情页', '大标题 + 左右两栏信息', '页面'],
    ['report', '报表页', '筛选行 + 图表 + 排行榜', '页面'],
    ['list', '列表页', '标题 + 工具栏 + 多行记录', '页面'],
    ['grid', '卡片列表', '两列卡片自选', '页面'],
    ['login', '登录页', '居中卡片 + 输入 + 主按钮', '页面'],
    ['form', '表单页', '分区 + 多行输入 + 提交', '页面'],
    ['settings', '设置页', '开关行 + 说明 + 保存', '页面'],
    ['profile', '个人中心', '头像 + 信息卡 + 操作行', '页面'],
    ['empty', '空状态页', '图标 + 一句话 + 主按钮', '页面'],
    ['pricing', '价格页', '三列套餐 + 推荐标', '页面'],
    ['mobile', '手机竖版', '390 宽的顶栏 + 列表', '页面',
['m-confirm', '确认弹窗', '标题 + 一句话 + 两个按钮', '弹窗'],
['m-form', '表单弹窗', '三个输入 + 提交', '弹窗'],
['m-toast', '轻提示', '一句话提示条', '弹窗']],
  ]
  var PRESET_ACCENT = {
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
  var hasChart = list.some(function (e) { return e.kind === 'chart' })
  if (!hasChart) {