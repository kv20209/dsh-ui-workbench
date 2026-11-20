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
    var items = r.items || []
    var good = items.filter(function (x) { return x.ok })
    var out = '<b>本机探测</b> <span class="' + (good.length ? 'ok' : 'bad') + '">' + (good.length ? '找到 ' + good.length + ' 个可用服务' : '没找到本机免费服务') + '</span>'
    items.slice().sort(function (a, b) { return (b.ok ? 1 : 0) - (a.ok ? 1 : 0) }).forEach(function (x) {
      out += '<div class="it">' + (x.ok ? '<span class="ok">●</span>' : '<span class="bad">○</span>') + ' <b>' + aiEsc(x.name) + '</b> <span class="models">' + aiEsc(x.base) + (x.ms ? ' · ' + x.ms + 'ms' : '') + '</span>'
      if (x.ok) {
        out += '<div><i class="uis-aichip" data-ai-fill="url" data-ai-val="' + aiEsc(x.base) + '" title="把接口地址填进设置">用这个地址</i><span class="models">' + (x.count || 0) + ' 个模型</span></div>'
        if (x.models && x.models.length) out += '<div class="models">' + aiModelChips(x.models, x.base) + '</div>'
      } else if (x.error) {
        out += '<span class="models"> ' + aiEsc(x.error) + '</span>'
      }
      out += '</div>'
    })
    return out + aiDshLine(r.dsh)
  }

  function aiTestHtml(r) {
    if (!r) return ''
    if (r.error) return '<b>测试连接</b> <span class="bad">失败</span><div class="models">' + aiEsc(r.error) + '</div>'
    var out = '<b>测试连接</b> <span class="' + (r.ok ? 'ok' : 'bad') + '">' + (r.ok ? '通' : '不通') + '</span>' + (r.ms ? ' <span class="models">' + r.ms + 'ms</span>' : '')
    if (r.message) out += '<div>' + aiEsc(r.message) + '</div>'
    if (r.target) out += '<div class="models">目标：' + aiEsc(r.target) + '</div>'
    if (r.models && r.models.length) out += '<div class="models">模型（' + r.models.length + '）：' + aiEsc(r.models.slice(0, 8).join('、')) + (r.models.length > 8 ? ' …' : '') + '</div>'
    return out
  }

  function aiResultHtml() {
    var out = ''
    if (AI_RES.busy) out += '<div class="wait">' + aiEsc(AI_RES.busy) + '</div>'
    if (AI_RES.probe) out += '<div class="it">' + aiProbeHtml(AI_RES.probe) + '</div>'
    if (AI_RES.test) out += '<div class="it">' + aiTestHtml(AI_RES.test) + '</div>'
    if (!out) out = '<span class="models">点「本机探测」看这台机器有没有 ollama / LM Studio；点「测试连接」验证当前选中的通道是否真能用。结果会显示在这里。</span>'
    return out
  }

  function minePanelHtml(o) {
      return [
        '<div class="uis-card">',
        '<div class="uis-card-h"><b>描述你要的界面</b><small>AI 生成</small></div>',
        '<textarea class="uis-gen" data-gen-prompt rows="5" placeholder="例如：后台数据看板，顶部搜索栏和三张统计卡，中间一个表格，右下导出按钮"></textarea>',
        '<div class="uis-gm" data-gm-root="1">' +
'<div class="uis-gm-h" data-gm-toggle="1">生成方式：<b>' + (GEN_SHORT[genMode()] || genMode()) + '</b><span class="ar">▾</span></div>' +
'<div class="uis-gm-b">' +
'<div class="uis-gm-o' + (genMode() === 'auto' ? ' on' : '') + '" data-gm="auto">自动<span>DSH 额度不可用时自动换免费</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'dsh' ? ' on' : '') + '" data-gm="dsh">DSH 模型<span>用这台机器的 DSH 账号与模型</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'local' ? ' on' : '') + '" data-gm="local">本机免费<span>自动探测 ollama / LM Studio</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'api' ? ' on' : '') + '" data-gm="api">在线 API<span>用下面接口设置里的地址与 Key</span></div>' +
'</div></div>' +
'<button class="uis-pbtn" data-gen="go">生成新画布</button>',
        '<div class="uis-aitools">' +
'<button type="button" data-ai-probe="1" title="探测本机 11434 / 1234 / 8080 / 8000 有没有免费模型服务">本机探测</button>' +
'<button type="button" data-ai-test="1" title="按当前生成方式实际测一次连接">测试连接</button>' +
'</div>',
        '<div class="uis-ares" data-ai-result="1">' + aiResultHtml() + '</div>',
        '<div class="uis-note">点「生成」会新建一块画布并放入结果；生成出来的是可继续拖改的普通元素。会自动用上形状、入场动效和背景特效（DSH 与本机通道都支持）。</div>',
        '</div>',
        '<details class="uis-acc"' + (AI_ACC_OPEN ? ' open' : '') + '><summary><b>接口设置</b><small>只存本机</small></summary>',
        '<div class="uis-acc-b">',
        '<div class="uis-note">OpenAI 兼容接口。本地 ollama 填 http://127.0.0.1:11434/v1，模型如 qwen2.5，Key 可留空。</div>',
        '<div class="uis-note" data-ai-help="1"><b>怎么填</b><br>' +
        '本地（免费）：先运行 ollama serve，地址填 http://127.0.0.1:11434/v1，模型填 qwen2.5，Key 留空。<br>' +
        '在线：地址填服务商的 https://…/v1，模型填对应名字，Key 填你的。<br>' +
        '两份配置都只存在本机浏览器，不会上传；没填时点「生成新画布」会提示缺哪一项。</div>',
        '<input class="uis-gen-in" data-ai="url" value="' + aiEsc(aiVal('url')) + '" placeholder="接口地址（含 /v1）" />',
        '<input class="uis-gen-in" data-ai="model" value="' + aiEsc(aiVal('model')) + '" placeholder="模型名" />',
        '<input class="uis-gen-in" data-ai="key" type="password" value="' + aiEsc(AI_DRAFT.key || '') + '" placeholder="API Key（本地模型可留空；已存过则留空沿用）" />',
        '<button class="uis-sbtn" data-ai-save="1">保存接口设置</button>',
        '</div></details>',
      ]
    }
      function layerPanelHtml(o) {
        var doc = o.doc
        var selId = o.sel
        var multi = o.multi || []
        var esc = function (v) {
          return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
          })
        }
        var badge = function (e) {
          var st = e.style || {}
          var lk = st.link || {}
          var out = ''
          if (lk.mode === 'page') out += '<i class="uis-lbdg p" title="点击跳页">↗</i>'
          if (lk.mode === 'url') out += '<i class="uis-lbdg u" title="打开网址">⌁</i>'
          if (lk.mode === 'scroll') out += '<i class="uis-lbdg s" title="滚动到元素">⇣</i>'
          if (lk.on === 'clicks') out += '<i class="uis-lbdg n" title="点满次数才生效">' + (lk.n || 3) + '×</i>'
          return out
        }
        var cur = null
        ;(doc.pages || []).forEach(function (p) { if (p.id === doc.pageId) cur = p })
        var rowEl = function (e, pageId, isKid, dep) {
          var st = e.style || {}
          var lk = st.link || {}
          var to = ''
          if (lk.mode === 'page' && lk.page) {
            var nm = lk.page
            ;(doc.pages || []).forEach(function (p) { if (p.id === lk.page) nm = p.name })
            to = ' → ' + nm
          }
          return (
            '<div class="uis-lrow el' +
              (e.id === selId ? ' on' : '') +
              (multi.indexOf(e.id) >= 0 ? ' msel' : '') +
              (isKid ? ' kid' : '') +
              (st.hidden ? ' hide' : '') +
              '" style="padding-left:' + (8 + (dep || 0) * 12) + 'px" data-lay-el="' + e.id + '" data-lay-ren="' + e.id + '" data-lay-page="' + pageId + '" draggable="true" title="' + esc((e.name || '元素') + to) + '">' +
              '<i class="uis-lyi' + (st.hidden ? ' off' : '') + '" data-lay-act="eye" data-lay-id="' + e.id + '" title="编辑时隐藏（导出照常显示）">' + (st.hidden ? '◌' : '◉') + '</i>' +
              '<i class="uis-ltype">' + ({ text: 'T', button: '▭', image: '▣', container: '▢', shape: '◆', divider: '─', frame: '▧', badge: '◷', chip: '⬚', group: '▤', head: '▬', side: '▮', h2: 'H', stat: '▦', chart: '▥', table: '▤', slot: '▯' }[e.kind] || '•') + '</i>' + '<b class="uis-lico"></b>' +
              '<span class="uis-lname">' + esc(e.name || '元素') + '</span>' +
              badge(e) +
              (isKid ? '<i class="uis-lgx txt" data-lay-act="ugroup" data-lay-id="' + e.id + '" title="把这个元素移出整体">移出</i>' : '') +
            '</div>'
          )
        }
        // 当前页以顶层 doc.els 为准（页面快照 pages[cur].els 只在切页时同步，直接读会拿到旧名字/旧顺序）
        var curEls = doc.els || []
      var DROPZONE_HTML = '<div class="uis-dropzone" data-lay-drop="1">↩ 拖到这里 = 移出整体（组里的成员）</div>'
        var html = '<div class="uis-lhead">画布 ' + (doc.w || 0) + ' × ' + (doc.h || 0) + '<span>' + curEls.length + ' 个元素</span></div>'
        html += '<details class="uis-lhelp"><summary title="操作说明">?</summary><div class="uis-lhelp-c">点行＝选中；Shift 点行＝多选；双击＝改名；拖到别的行上方/下方＝调层级；拖到组上＝放进组；拖到元素中间＝绑定成整体；点组行＝全选组内元素；点组右边三角＝展开/收缩；× 删组（元素释放回列表，不删元素）。</div></details>'
        html += '<div class="uis-lpage" data-lay-page="' + (doc.pageId || '') + '">' +
          '<span class="uis-lpname">' + esc(doc.pageName || '画布') + '</span><i class="uis-lcnt">' + curEls.length + '</i></div>' + DROPZONE_HTML
        var grps = doc.layGroups || []
        var gMap = {}
        grps.forEach(function (g) { gMap[g.id] = g })
        var gKids = {}
        curEls.forEach(function (e) {
          var p = e.layParent && gMap[e.layParent] ? e.layParent : ''
          if (!gKids[p]) gKids[p] = []
          gKids[p].push(e)
        })
        var gz = {}
        grps.forEach(function (g) {
          var best = 999
          curEls.forEach(function (e, i) { if (e.layParent === g.id && i < best) best = i })
          gz[g.id] = best
        })
        var rowsOf = function (pid, dep) {
          var out = ''
          var items = []
          ;(gKids[pid] || []).forEach(function (e) { items.push({ z: curEls.indexOf(e), el: e }) })
          grps.forEach(function (g) {
            var gp = g.parent || null
            var want = pid === '' ? null : pid
            if (gp === want) items.push({ z: gz[g.id], grp: g })
          })
          items.sort(function (a, b) { return b.z - a.z })
          items.forEach(function (it) {
            if (it.grp) {
              var g = it.grp
              var n = (gKids[g.id] || []).length
              out +=
                '<div class="uis-lrow grp' + (((o && o.grpSel) === g.id) ? ' on' : '') + '" data-lay-grp="' + g.id + '" data-lay-ren="' + g.id + '" data-lay-page="' + (doc.pageId || '') + '" draggable="true" title="组：点行＝全选组内元素；点右边三角＝展开/收缩；双击＝改名；拖到组上＝放进去">' +
                '<b class="uis-lico fold"></b>' +
                '<span class="uis-lname">' + esc(g.name || '组') + '</span>' +
                '<i class="uis-lcnt">' + n + '</i>' +
                '<i class="uis-ltri" data-lay-act="tgl" data-lay-id="' + g.id + '" title="展开 / 收缩">' + (g.open === false ? '▶' : '▼') + '</i>' +
                '<i class="uis-lgx" data-lay-act="gdel" data-lay-id="' + g.id + '" title="删除组（元素释放回列表）">×</i>' +
                '</div>'
              if (g.open !== false) out += rowsOf(g.id, dep + 1)
            } else {
              var e2 = it.el
              out += rowEl(e2, doc.pageId, dep > 0, dep)
              if (e2.kind === 'group' && e2.props && e2.props.kids) {
                e2.props.kids.slice().reverse().forEach(function (k) { out += rowEl(k, doc.pageId, true, dep + 1) })
              }
            }
          })
          return out
        }
        html += rowsOf('', 0)
        if (!curEls.length) html += '<div class="uis-lempty">这页还没有元素</div>'
        var others = (doc.pages || []).filter(function (p) { return p.id !== doc.pageId && !p.modal })
        if (others.length) {
          html += '<div class="uis-lsub">其他页面（把元素拖上去＝移到那页）</div>'
          others.forEach(function (p) {
            html += '<div class="uis-lpage other" data-lay-page="' + p.id + '"><span class="uis-lpname">' + esc(p.name || '画布') + '</span><i class="uis-lcnt">' + ((p.els || []).length) + '</i></div>'
          })
        }
        var selEl = null
        curEls.forEach(function (e) { if (e.id === selId) selEl = e })
        var canBind = multi.length >= 2
        var canUnbind = !!(selEl && selEl.kind === 'group')
        html += '<div class="uis-laybar">' +
          '<button data-lay-act="mkgrp">新建组</button>' +
          '<button data-lay-act="bind"' + (canBind ? '' : ' disabled') + '>绑定</button>' +
          '<button data-lay-act="unbind"' + (canUnbind ? '' : ' disabled') + '>解绑</button>' +
          '<button data-lay-act="del"' + (selEl || multi.length ? '' : ' disabled') + '>删除</button>' +
          '</div>'
        return html
      }

var LEFT = {
      comp: `
<div class="uis-h">添加元素<small>点击即加入画布</small></div>
<div class="uis-grid">
  <div class="uis-comp" data-add="rect"><div class="uis-glyph"></div>矩形</div>
  <div class="uis-comp" data-add="text"><div class="uis-glyph text">文</div>文字</div>
  <div class="uis-comp" data-add="button"><div class="uis-glyph" style="background:#4f7cff"></div>按钮</div>
  <div class="uis-comp" data-add="container"><div class="uis-glyph" style="border:1px dashed #4a5364;background:#222834"></div>容器<i class="uis-csub">可放图片 / 文字</i></div>
  <div class="uis-comp" data-add="preset:searchbar"><div class="uis-glyph" style="width:34px;height:16px;border-radius:9px;background:#eef3fb;border:1px solid #cfdaea"></div>搜索栏<i class="uis-csub">可拆成 4 个零件</i></div>
  <div class="uis-comp" data-add="preset:menubtn"><div class="uis-glyph" style="width:26px;height:22px;border-radius:6px;background:#2f5df0;display:grid;place-items:center;color:#fff;font-size:11px;letter-spacing:1px">☰</div>菜单按钮<i class="uis-csub">可绑展开面板</i></div>
</div>
<div class="uis-h">形状<small>共 22 种 · 参数在右栏</small></div>
<div class="uis-grid s3">
  <div class="uis-comp sm" data-add="shape:round"><div class="uis-glyph round"></div>圆形</div>
  <div class="uis-comp sm" data-add="shape:oval"><div class="uis-glyph oval"></div>椭圆</div>
  <div class="uis-comp sm" data-add="shape:tri"><div class="uis-glyph" style="clip-path:polygon(50% 0,100% 100%,0 100%)"></div>三角</div>
  <div class="uis-comp sm" data-add="shape:trap"><div class="uis-glyph" style="clip-path:polygon(20% 0,80% 0,100% 100%,0 100%)"></div>梯形</div>
  <div class="uis-comp sm" data-add="shape:hex"><div class="uis-glyph" style="clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)"></div>六边形</div>
  <div class="uis-comp sm" data-add="shape:pent"><div class="uis-glyph" style="clip-path:polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)"></div>五边形</div>
  <div class="uis-comp sm" data-add="shape:diamond"><div class="uis-glyph" style="clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"></div>菱形</div>
  <div class="uis-comp sm" data-add="shape:star"><div class="uis-glyph" style="clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)"></div>五角星</div>
  <div class="uis-comp sm" data-add="shape:arrow"><div class="uis-glyph" style="clip-path:polygon(0 35%,60% 35%,60% 10%,100% 50%,60% 90%,60% 65%,0 65%)"></div>箭头</div>
          <div class="uis-comp sm" data-add="shape:square"><div class="uis-glyph" style="border-radius:0"></div>方形</div>
          <div class="uis-comp sm" data-add="shape:pill"><div class="uis-glyph" style="border-radius:999px"></div>胶囊</div>
          <div class="uis-comp sm" data-add="shape:half"><div class="uis-glyph" style="border-radius:999px 999px 0 0"></div>半圆</div>
          <div class="uis-comp sm" data-add="shape:quarter"><div class="uis-glyph" style="border-radius:999px 0 0 0"></div>扇形</div>
          <div class="uis-comp sm" data-add="shape:ring"><div class="uis-glyph" style="background:transparent;border-radius:50%;box-shadow:inset 0 0 0 4px #8fb0ff"></div>圆环</div>
          <div class="uis-comp sm" data-add="shape:plus"><div class="uis-glyph" style="clip-path:polygon(34% 0,66% 0,66% 34%,100% 34%,100% 66%,66% 66%,66% 100%,34% 100%,34% 66%,0 66%,0 34%,34% 34%)"></div>十字</div>
          <div class="uis-comp sm" data-add="shape:star4"><div class="uis-glyph" style="clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)"></div>四角星</div>
          <div class="uis-comp sm" data-add="shape:star6"><div class="uis-glyph" style="clip-path:polygon(50% 0,64% 25%,92% 25%,79% 50%,92% 75%,64% 75%,50% 100%,36% 75%,8% 75%,21% 50%,8% 25%,36% 25%)"></div>六角星</div>
          <div class="uis-comp sm" data-add="shape:para"><div class="uis-glyph" style="clip-path:polygon(24% 0,100% 0,76% 100%,0 100%)"></div>平行四边形</div>
          <div class="uis-comp sm" data-add="shape:chevron"><div class="uis-glyph" style="clip-path:polygon(0 0,68% 0,100% 50%,68% 100%,0 100%,32% 50%)"></div>折角</div>
          <div class="uis-comp sm" data-add="shape:triDown"><div class="uis-glyph" style="clip-path:polygon(0 0,100% 0,50% 100%)"></div>倒三角</div>
          <div class="uis-comp sm" data-add="shape:drop"><div class="uis-glyph" style="clip-path:polygon(50% 0,82% 30%,96% 58%,86% 82%,66% 96%,50% 100%,34% 96%,14% 82%,4% 58%,18% 30%)"></div>水滴</div>
          <div class="uis-comp sm" data-add="shape:poly"><div class="uis-glyph" style="clip-path:polygon(12% 26%,48% 0,100% 14%,90% 62%,52% 100%,0 78%)"></div>折线多边形</div>
</div>
<div class="uis-h">装饰<small>点击即加入画布</small></div>
<span class="uis-chip" data-add="frame">边框框</span><span class="uis-chip" data-add="divider">分割线</span><span class="uis-chip" data-add="badge">角标</span><span class="uis-chip" data-add="chip">徽章</span>
<div class="uis-h">排版容器预设<small>选中容器后用</small></div>
<span class="uis-chip" data-align="row">横向排列</span><span class="uis-chip" data-align="col">纵向排列</span><span class="uis-chip" data-align="grid">等分网格</span>
`,
      anim: `
<div class="uis-search">搜索动效，如「淡入」「视差」</div>
<div class="uis-h">收藏</div>
<span class="uis-chip star">★ 慢淡入（自定义）</span><span class="uis-chip star">★ 悬浮浮起</span>
<div class="uis-h">最近使用</div>
<span class="uis-chip">淡入</span><span class="uis-chip">呼吸</span><span class="uis-chip">随滚动淡入</span>
<div class="uis-h">进入类<small>14 / 15</small></div>
<div class="uis-card2">
  <div class="uis-anim"><div class="sq"></div><b>淡入</b><i>400ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>上滑进入</b><i>420ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>放大进入</b><i>380ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>遮罩揭开</b><i>500ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>弹跳进入</b><i>600ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>3D 翻转</b><i>550ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>打字机</b><i>1.2s</i></div>
  <div class="uis-anim"><div class="sq"></div><b>逐字浮现</b><i>800ms</i></div>
</div>
<div class="uis-dash">展开全部 15 个 ▾</div>
<div class="uis-h">强调 / 循环类<small>9</small></div>
<div class="uis-row"><span>呼吸</span><b>2.4s 循环</b></div>
<div class="uis-row"><span>摇摆</span><b>1.8s 循环</b></div>
<div class="uis-h">数据 / 背景类<small>4</small></div>
<div class="uis-h">滚动联动类<small>4</small></div>
<div class="uis-h">交互状态类<small>2</small></div>
`,
      mine: `
<div class="uis-h">我的动效<small>3 个</small></div>
<div class="uis-mine"><div><b>慢淡入</b><span>基准：淡入 · 800ms · 弹性</span></div><em>★</em></div>
<div class="uis-mine"><div><b>卡片浮起</b><span>组合：悬浮浮起 + 阴影</span></div><em>☆</em></div>
<div class="uis-mine"><div><b>渐亮逐 12s</b><span>基准：渐变流动 · 循环</span></div><em>☆</em></div>
<div class="uis-dash">+ 新建动效（从模板改参数）</div>
<div class="uis-h">导入 / 导出</div>
<div class="uis-fld">动效包 .json<b>导入</b></div>
<div class="uis-fld" style="margin-top:8px">当前库 36 + 3<b>导出</b></div>
`,
    }

    // 元素种类：默认尺寸、默认样式、显示名