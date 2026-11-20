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
