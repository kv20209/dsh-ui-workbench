    var KIND = {
      group: { name: '整体', w: 200, h: 120, style: { fillMode: 'none' } },
      rect: { name: '矩形', w: 160, h: 100, style: { background: '#e8eefb', borderRadius: 8 } },
      text: { name: '文字', w: 140, h: 26, style: { color: '#243044' }, html: '文字' },
      image: { name: '图片', w: 160, h: 110, style: { background: '#eef2f8', border: '1px dashed #b9c4d6', borderRadius: 8 } },
      button: { name: '按钮', w: 96, h: 34, style: { borderRadius: 8 }, html: '按钮', kindHtml: 'btn' },
      container: { name: '容器', w: 220, h: 140, style: { border: '1px dashed #9fb0c8', background: 'transparent', borderRadius: 10 } },
      slot: { name: '插槽占位', w: 300, h: 196, style: { borderRadius: 10 }, kindHtml: 'slot' },
      shape: { name: '形状', w: 120, h: 120, style: { background: 'var(--elbg,#8fb0ff)' } },
      frame: { name: '边框框', w: 220, h: 140, style: { border: '2px solid #c9d4e6', borderRadius: 10 } },
      divider: { name: '分割线', w: 220, h: 2, style: { background: 'var(--elbg,#d8e0ee)' } },
      badge: { name: '角标', w: 26, h: 26, style: { background: '#e5533d', color: '#fff', borderRadius: 999, fontSize: 11, display: 'grid', placeItems: 'center' }, html: '19' },
      chip: { name: '徽章', w: 64, h: 24, style: { background: '#eef2ff', color: '#3a55c8', borderRadius: 999, fontSize: 11, display: 'grid', placeItems: 'center' }, html: '徽章' },
      head: { name: '标题栏', w: 900, h: 56, style: { borderRadius: 0 }, kindHtml: 'head' },
      side: { name: '侧边导航', w: 168, h: 584, style: { borderRadius: 0 }, kindHtml: 'side' },
      h2: { name: '区块标题', w: 300, h: 26, style: {}, kindHtml: 'h2' },
      stat: { name: '统计卡', w: 224, h: 92, style: {}, kindHtml: 'stat' },
      chart: { name: '柱状图', w: 384, h: 196, style: {}, kindHtml: 'chart' },
      table: { name: '记录表', w: 696, h: 140, style: {}, kindHtml: 'table' },
    }

    var SHAPE_CLIP = {
      round: null,
      oval: null,
      tri: 'polygon(50% 0,100% 100%,0 100%)',
      trap: 'polygon(20% 0,80% 0,100% 100%,0 100%)',
      hex: 'polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)',
      pent: 'polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)',
      diamond: 'polygon(50% 0,100% 50%,50% 100%,0 50%)',
      star: 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)',
      arrow: 'polygon(0 35%,60% 35%,60% 10%,100% 50%,60% 90%,60% 65%,0 65%)',
    }

    function kindOf(el) {
      return el.kind === 'shape' ? 'shape' : el.kind
    }

    function innerHTML(el) {
      var p = el.props || {}
      switch (el.kind) {
        case 'head':
          return '<div class="e-head"><div class="e-grip"><i></i><i></i><i></i></div><div class="e-logo">D</div>'
            + '<div class="e-title">' + (p.title || '数据总览') + '</div>'
            + '<div class="e-nav"><b>概览</b><span>明细</span><span>报表</span><span>设置</span></div>'
            + '<div class="e-search">搜索指标</div><div class="e-ava">管</div></div>'
        case 'side':
          return '<div class="e-side"><div class="it on"><i style="background:#2f5df0"></i>总览</div>'
            + '<div class="it"><i></i>趋势</div><div class="it"><i></i>明细表</div>'
            + '<div class="it"><i></i>导出记录</div><div class="it"><i></i>设置</div></div>'
        case 'h2':
          return '<div class="e-h2"><b>' + (p.title || '今日概览') + '</b><span>' + (p.sub || '更新于 02:40') + '</span></div>'
        case 'stat':
          return '<div class="e-stat"><u>' + (p.label || '活跃用户') + '</u><b>' + (p.value || '12,480') + '</b>'
            + '<em' + (p.warn ? ' class="warn"' : '') + '>' + (p.hint || '+ 8.2% 环比昨日') + '</em></div>'
        case 'chart': {
          var bars = [0.34, 0.52, 0.42, 0.7, 0.56, 0.86, 0.62]
          var barHtml = bars.map(function (v) {
            return '<i style="height:' + Math.round(v * 100) + '%"></i>'
          }).join('')
          return '<div class="e-chart"><div class="top"><div class="ttl">' + (p.title || '近 7 日趋势') + '</div>'
            + '<div class="lg"><i></i>订单<i class="b"></i>访客</div></div><div class="e-bars">' + barHtml + '</div></div>'
        }
        case 'slot':
          return '<div class="e-slot"><b>' + (p.ph || '插槽：报表区') + '</b><span>由使用方填内容 · 可在右栏改说明</span></div>'
        case 'container':
          if ((p.fill || 'none') === 'image' && p.img) {
            return '<img class="e-fit" src="' + p.img + '" alt="">' +
              (p.text ? '<div class="e-ctext">' + p.text + '</div>' : '')
          }
          if (p.text) {
            return '<div class="e-ctext">' + p.text + '</div>'
          }
          if ((p.fill || 'none') === 'slot') {
            return '<div class="e-slot"><b>' + (p.ph || '插槽占位') + '</b><span>由使用方填内容</span></div>'
          }
          return ''
        case 'rect':
          return '<div class="e-rect"></div>'
        case 'divider':
          return '<div class="e-div"></div>'
        case 'table':
          return '<div class="e-table"><div class="th"><span>名称</span><span>状态</span><span>时间</span><span>操作</span></div>'
            + '<div class="tr"><span>数据同步 / 订单</span><span><span class="tag">成功</span></span><span>02:31</span><span class="lnk">查看</span></div>'
            + '<div class="tr"><span>数据同步 / 用户</span><span><span class="tag run">进行中</span></span><span>02:29</span><span class="lnk">查看</span></div>'
            + '<div class="tr"><span>导出报表 / 周报</span><span><span class="tag">成功</span></span><span>02:12</span><span class="lnk">查看</span></div></div>'
        case 'button':
          return '<div class="e-btn">' + (p.text || '按钮') + ((el.style && el.style.link) || el.expand ? '<span class="jump">↗</span>' : '') + '</div>'
        default:
          return el.kind === 'text' || el.kind === 'badge' || el.kind === 'chip'
            ? '<div class="e-text" style="justify-content:center">' + (p.text || KIND[el.kind].html || '') + '</div>'
            : ''
      }
    }

    var seq = 0
    function newId() {
      seq += 1
      return 'el-' + Date.now().toString(36) + '-' + seq
    }

    function el(kind, props, box) {
      var meta = KIND[kind] || KIND.rect
      var e = {
        id: newId(),
        kind: kind,
        name: meta.name,
        x: box && box.x != null ? box.x : 40,
        y: box && box.y != null ? box.y : 40,
        w: box && box.w != null ? box.w : meta.w,
        h: box && box.h != null ? box.h : meta.h,
        style: {},
        props: props || {},
      }
      return e
    }

    function initialDoc() {
      var d = {
        pageId: 'p1',
        pageName: '插件版',
        w: WA,
        h: HA,
        els: [
          el('head', {}, { x: 0, y: 0, w: 900, h: 56 }),
          el('side', {}, { x: 0, y: 56, w: 168, h: 584 }),
          el('h2', { title: '今日概览', sub: '更新于 02:40' }, { x: 186, y: 76, w: 300, h: 26 }),
          el('stat', { label: '活跃用户', value: '12,480', hint: '+ 8.2% 环比昨日' }, { x: 186, y: 112, w: 224, h: 92 }),
          el('stat', { label: '新增订单', value: '3,206', hint: '+ 3.4% 环比昨日' }, { x: 422, y: 112, w: 224, h: 92 }),
          el('stat', { label: '失败率', value: '0.42%', hint: '+ 0.11% 需关注', warn: true }, { x: 658, y: 112, w: 224, h: 92 }),
          el('chart', { title: '近 7 日趋势' }, { x: 186, y: 216, w: 384, h: 196 }),
          el('slot', {}, { x: 582, y: 216, w: 300, h: 196 }),
          el('table', {}, { x: 186, y: 424, w: 696, h: 140 }),
          el('button', { text: '导出报表' }, { x: 796, y: 576, w: 86, h: 32 }),
        ],
      }
      d.pages = [pageSnap(d)]
      return d
    }

    // —— 多画布（FR-1）：顶层字段是「当前画布」，pages[] 存所有画布的快照 ——
    function pageSnap(doc) {
      var __lg = doc.layGroups || []
      return {
        id: doc.pageId,
        name: doc.pageName || '画布',
        w: doc.w,
        h: doc.h,
        els: doc.els || [],
        bg: doc.bg || null,
        bgImg: doc.bgImg || null,
        fx: doc.fx || null,
        auto: doc.auto || null,
        layGroups: __lg,
        modal: !!doc.modal,
        presets: doc.presets || [],
        cats: doc.cats || [],
      }
    }

    function syncPages(doc) {
      var list = Array.isArray(doc.pages) ? doc.pages : []
      var hit = false
      var pages = list.map(function (p) {
        if (p && p.id === doc.pageId) {
          hit = true
          return pageSnap(doc)
        }
        return p
      })
      if (!hit) pages = pages.concat([pageSnap(doc)])
      return Object.assign({}, doc, { pages: pages })
    }

    function withPage(doc, id) {
      var synced = syncPages(doc)
      var target = null
      synced.pages.forEach(function (p) {
        if (p && p.id === id) target = p
      })
      if (!target) return synced
      return Object.assign({}, synced, {
        pageId: target.id,
        pageName: target.name || '画布',
        w: target.w || WA,
        h: target.h || HA,
        els: target.els || [],
        bg: target.bg || null,
        bgImg: target.bgImg || null,
        fx: target.fx || null,
        auto: target.auto || null,
        layGroups: (target.layGroups && target.layGroups.length ? target.layGroups : synced.layGroups || []),
        presets: target.presets || synced.presets || [],
        modal: !!target.modal,
      })
    }

    // CR-08：旧文档里的「图片」「插槽占位」统一迁移成「容器」（fill 决定显示）
    function migrateEls(list) {
      return (list || []).map(function (e) {
        if (!e || typeof e !== 'object') return e
        if (e.kind === 'image') {
          return Object.assign({}, e, {
            kind: 'container',
            props: Object.assign({ fill: 'none', legacy: 'image' }, e.props || {}),
          })
        }
        if (e.style && e.style.animTrigger) {
          var trg = e.style.animTrigger
          var st2 = Object.assign({}, e.style)
          delete st2.animTrigger
          st2.animEnter = trg !== 'click'
          st2.animClick = trg === 'click'
          e = Object.assign({}, e, { style: st2 })
        }
        if (e.kind === 'slot') {
          return Object.assign({}, e, {
            kind: 'container',
            props: Object.assign({ fill: 'slot' }, e.props || {}),
            style: Object.assign({ border: '0' }, e.style || {}),
          })
        }
        return e
      })
    }

    function readStore() {
      try {
        var raw = localStorage.getItem(STORE_KEY)
        if (!raw) return null
        var doc = JSON.parse(raw)
        if (!doc || !Array.isArray(doc.els) || !doc.els.length) return null
        var out = {
          pageId: doc.pageId || 'p1',
          pageName: doc.pageName || '插件版',
          w: doc.w || WA,
          h: doc.h || HA,
          els: migrateEls(doc.els),
          bg: doc.bg || null,
          fx: doc.fx || null,
          bgImg: doc.bgImg || null,
          theme: doc.theme || null,
          pages: Array.isArray(doc.pages) && doc.pages.length
            ? doc.pages.map(function (p) { return Object.assign({}, p, { els: migrateEls(p.els) }) })
            : null,
        }
        return syncPages(out)
      } catch (error) {
        return null
      }
    }

    // 形状：按 props.shape / sides / topRatio / pts 计算裁剪路径
    // 折线多边形：有 props.pts（[[x%,y%],…]）就按自定义顶点连；没有就退回规则 N 边形
    function polyPoints(el) {
      var p = (el && el.props) || {}
      var src = p.pts
      if (Array.isArray(src) && src.length >= 3) {
        return src.map(function (pt) {
          var x = Math.max(0, Math.min(100, Number(pt && pt[0])))
          var y = Math.max(0, Math.min(100, Number(pt && pt[1])))
          return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
        })
      }
      var n = Math.max(3, Math.min(12, Math.round(Number(p.sides) || 6)))
      var out = []
      for (var i = 0; i < n; i++) {
        var a = (-90 + (360 / n) * i) * Math.PI / 180
        out.push([Math.round(50 + 50 * Math.cos(a)), Math.round(50 + 50 * Math.sin(a))])
      }
      return out
    }
