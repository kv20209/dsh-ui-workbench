    function shapeClip(el) {
      var p = el.props || {}
      var shape = p.shape || 'rect'
      if (shape === 'tri') return 'polygon(50% 0,100% 100%,0 100%)'
      if (shape === 'hex') return 'polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)'
      if (shape === 'pent') return 'polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)'
      if (shape === 'diamond') return 'polygon(50% 0,100% 50%,50% 100%,0 50%)'
      if (shape === 'star') return 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)'
      if (shape === 'arrow') return 'polygon(0 35%,60% 35%,60% 10%,100% 50%,60% 90%,60% 65%,0 65%)'
      if (shape === 'plus') return 'polygon(34% 0,66% 0,66% 34%,100% 34%,100% 66%,66% 66%,66% 100%,34% 100%,34% 66%,0 66%,0 34%,34% 34%)'
      if (shape === 'star4') return 'polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)'
      if (shape === 'star6') return 'polygon(50% 0,64% 25%,92% 25%,79% 50%,92% 75%,64% 75%,50% 100%,36% 75%,8% 75%,21% 50%,8% 25%,36% 25%)'
      if (shape === 'para') return 'polygon(24% 0,100% 0,76% 100%,0 100%)'
      if (shape === 'chevron') return 'polygon(0 0,68% 0,100% 50%,68% 100%,0 100%,32% 50%)'
      if (shape === 'triDown') return 'polygon(0 0,100% 0,50% 100%)'
      if (shape === 'drop') return 'polygon(50% 0,82% 30%,96% 58%,86% 82%,66% 96%,50% 100%,34% 96%,14% 82%,4% 58%,18% 30%)'
      if (shape === 'trap') {
        var t = Math.max(0, Math.min(100, p.topRatio == null ? 66 : p.topRatio))
        var d = Math.round((100 - t) / 2)
        return 'polygon(' + d + '% 0,' + (100 - d) + '% 0,100% 100%,0 100%)'
      }
      if (shape === 'poly') {
        var pp = polyPoints(el)
        return 'polygon(' + pp.map(function (pt) { return pt[0] + '% ' + pt[1] + '%' }).join(',') + ')'
      }
      return ''
    }

    var THEME_DEF = { main: '#2f5fd0', sub: '#4f7cff', bg: '#f6f8fc', text: '#243044' }

    // —— 容器排版（FR-5）：子元素挂在容器上，按 横排/纵排/网格 自动排列 ——
    function layoutIn(els, cid) {
      var c = null
      els.forEach(function (e) { if (e.id === cid) c = e })
      if (!c) return els
      var props = c.props || {}
      var dir = props.dir || 'row'
      var gap = props.gap == null ? 12 : props.gap
      var pad = props.pad == null ? 12 : props.pad
      var kids = els.filter(function (e) { return e.parent === cid })
      if (!kids.length) return els
      var order = kids.slice().sort(function (a, b) {
        if (a.order != null || b.order != null) return (a.order || 0) - (b.order || 0)
        return dir === 'col' ? a.y - b.y : a.x - b.x
      })
      var x0 = c.x + pad
      var y0 = c.y + pad
      var maxW = Math.max(20, c.w - pad * 2)
      var pos = {}
      if (dir === 'grid') {
        var cols = props.cols || Math.max(1, Math.ceil(Math.sqrt(order.length)))
        var cellW = Math.max(20, Math.floor((maxW - gap * (cols - 1)) / cols))
        order.forEach(function (k, i) {
          var r = Math.floor(i / cols)
          var col = i % cols
          pos[k.id] = { x: x0 + col * (cellW + gap), y: y0 + r * (k.h + gap) }
        })
      } else if (dir === 'row') {
        var cur = x0
        var lineY = y0
        var rowH = 0
        order.forEach(function (k) {
          if (props.wrap && cur > x0 && cur + k.w > x0 + maxW) {
            cur = x0
            lineY += rowH + gap
            rowH = 0
          }
          pos[k.id] = { x: cur, y: lineY }
          cur += k.w + gap
          rowH = Math.max(rowH, k.h)
        })
        if (props.align && props.align !== 'start') {
          var maxH = 0
          order.forEach(function (k) { maxH = Math.max(maxH, k.h) })
          order.forEach(function (k) {
            pos[k.id].y += props.align === 'center' ? Math.round((maxH - k.h) / 2) : maxH - k.h
          })
        }
      } else {
        var curY = y0
        order.forEach(function (k) {
          pos[k.id] = { x: x0, y: curY }
          curY += k.h + gap
        })
        if (props.align && props.align !== 'start') {
          var maxW2 = 0
          order.forEach(function (k) { maxW2 = Math.max(maxW2, k.w) })
          order.forEach(function (k) {
            pos[k.id].x += props.align === 'center' ? Math.round((maxW2 - k.w) / 2) : maxW2 - k.w
          })
        }
      }
      return els.map(function (e) {
        return pos[e.id] ? Object.assign({}, e, pos[e.id]) : e
      })
    }

    function buttonStateCss(doc) {
      var out = []
      ;(doc.els || []).forEach(function (e) {
        if (e.kind !== 'button') return
        var s = (e.style && e.style.states) || {}
        var sel = '.uis-el[data-el="' + e.id + '"]'
        ;[['hover', ':hover'], ['active', ':active'], ['disabled', null]].forEach(function (pair) {
          var v = s[pair[0]]
          if (!v) return
          var decl = []
          if (v.bg) decl.push('background:' + v.bg + ' !important')
          if (v.color) decl.push('color:' + v.color + ' !important')
          if (v.scale && v.scale !== 1) decl.push('transform:scale(' + v.scale + ')')
          if (v.shadow) decl.push('box-shadow:' + v.shadow + ' !important')
          if (!decl.length) return
          var targets = []
          if (pair[0] === 'disabled') targets.push(sel + '.is-preview-disabled .e-btn')
          else {
            targets.push(sel + ' .e-btn' + pair[1])
            targets.push(sel + '.is-preview-' + pair[0] + ' .e-btn')
          }
          out.push(targets.join(',') + '{' + decl.join(';') + '}')
        })
      })
      return out.join('\n')
    }
