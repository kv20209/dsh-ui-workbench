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

    var SHADOWS = [
      ['none', '无'],
      ['0 4px 10px rgba(0,0,0,.18)', '轻'],
      ['0 10px 24px rgba(0,0,0,.28)', '重'],
    ]

    function elStyle(el, theme) {
      var th = Object.assign({}, THEME_DEF, theme || {})
      var meta = KIND[el.kind] || KIND.rect
      var s = Object.assign({}, meta.style || {})
      var st = el.style || {}
      s.left = el.x + 'px'
      s.top = el.y + 'px'
      s.width = el.w + 'px'
      s.height = el.h + 'px'
      if (st.fillMode === 'grad') {
        s['--elbg'] = 'linear-gradient(' + (st.gradAngle == null ? 135 : st.gradAngle) + 'deg,' + (st.grad1 || th.sub) + ',' + (st.grad2 || '#8f6bff') + ')'
      } else if (st.fillMode === 'none') {
        s['--elbg'] = 'transparent'
      } else if (st.bgVar && th[st.bgVar]) {
        s['--elbg'] = th[st.bgVar]
      } else if (st.bg) {
        s['--elbg'] = st.bg
      }
      if (st.tcolorVar && th[st.tcolorVar]) s['--elcolor'] = th[st.tcolorVar]
      else if (st.color) s['--elcolor'] = st.color
      if (st.fs) s['--elfs'] = st.fs + 'px'
      if (st.fw) s['--elfw'] = String(st.fw)
      if (st.lh) s['--ellh'] = String(st.lh)
      if (st.align) s['--elalign'] = st.align
      if (st.radius != null) { s['--elr'] = st.radius + 'px'; s.borderRadius = st.radius + 'px' }
      if (st.op != null) s.opacity = String(st.op)
      if (st.borderW > 0) {
        s.outline = st.borderW + 'px ' + (st.borderStyle || 'solid') + ' ' + (st.borderColor || '#4f7cff')
        s.outlineOffset = '-1px'
      }
      if (st.shadow) s.boxShadow = st.shadow
      var tf = []
      if (st.rotate) tf.push('rotate(' + st.rotate + 'deg)')
      if (st.flipX) tf.push('scaleX(-1)')
      if (st.flipY) tf.push('scaleY(-1)')
      if (tf.length) s.transform = tf.join(' ')
      if (st.anim && !st._noAnim) {
        var an = ANIM_MAP[st.anim] || (el._animDef || null)
        var base = an ? an.id : st.animBase || st.anim
        s.animationName = 'uis-' + base
        s.animationDuration = (st.animDur || (an && an.dur) || 600) + 'ms'
        s.animationDelay = (st.animDelay || 0) + 'ms'
        s.animationTimingFunction = st.animEase || 'ease'
        s.animationFillMode = 'both'
        var loopIt = (an && an.cat === 'loop') || st.animLoop
        if (st.animScroll) {
          s.animationTimeline = 'view()'
          s.animationRange = 'entry 0% entry 60%'
          s.animationIterationCount = '1'
        } else {
          s.animationIterationCount = st.animClick ? '1' : (loopIt ? 'infinite' : '1')
        }
      }
      if (el.kind === 'container') s.zIndex = '0'
      if (el.kind === 'shape') {
        var shape = (el.props && el.props.shape) || 'rect'
        if (shape === 'square') { s.borderRadius = '0px'; delete s['--elr'] }
        if (shape === 'round' || shape === 'oval') {
          s.borderRadius = '50%'
          s.clipPath = shape === 'round' ? 'circle(50% at 50% 50%)' : 'ellipse(50% 50% at 50% 50%)'
        }
        else if (shape === 'pill') { s.borderRadius = '999px'; delete s['--elr'] }
        else if (shape === 'half') { s.borderRadius = '999px 999px 0 0'; delete s['--elr'] }
        else if (shape === 'quarter') { s.borderRadius = '999px 0 0 0'; delete s['--elr'] }
        else if (shape === 'ring') {
          s.background = 'transparent'
          s.borderRadius = '50%'
          var ringW = Math.max(4, Math.round(Math.min(el.w || 100, el.h || 100) * 0.14))
          s.boxShadow = (st.shadow ? st.shadow + ',' : '') + 'inset 0 0 0 ' + ringW + 'px var(--elbg)'
        }
        else {
          var cp = shapeClip(el)
          if (cp) s.clipPath = cp
          if (st.radius != null) s.borderRadius = st.radius + 'px'
        }
      }
      return s
    }

    // ===== FR-18 背景特效 =====
    var FX_NAMES = [
      ['particle', '粒子漂浮'], ['net', '连线星网'], ['stars', '星空闪烁'], ['meteor', '流星雨'],
      ['snow', '雪花'], ['rain', '雨滴'], ['bubble', '泡泡上浮'], ['firefly', '萤火虫'],
      ['aurora', '极光带'], ['glow', '光斑呼吸'], ['grid', '网格流光'], ['gather', '粒子聚散'],
      ['burst', '点击爆发'], ['matrix', '数字雨'], ['ripple', '波纹涟漪'], ['gradflow', '渐变流动'],
      ['confetti', '彩带纸屑'], ['sakura', '樱花飘落'], ['leaves', '落叶'], ['comet', '彗星划过'],
      ['lightning', '闪电'], ['pulseWave', '脉冲波纹'], ['hexgrid', '六边形网格'], ['vortex', '漩涡'],
      ['dna', '螺旋光带'], ['fire', '火焰'], ['waves', '波浪线'], ['twinkle', '星芒闪烁'],
    ]

    function fxDefault(name) {
      return { name: name || 'particle', count: 72, speed: 60, size: 3, color: '#7aa2ff', op: 60, follow: true, burst: false }
    }

    // CR-22：元素内的背景特效参数（比整页默认更淡一点，避免小元素里挤成一团）
    function elFxDefault(name) {
      var f = fxDefault(name)
      f.count = 48
      f.size = 4
      f.op = 85
      f.color = '#4263eb'
      return f
    }

    function rgba(hex, a) {
      var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '#7aa2ff'))
      var h = m ? m[1] : '7aa2ff'
      var r = parseInt(h.slice(0, 2), 16)
      var g = parseInt(h.slice(2, 4), 16)
      var b = parseInt(h.slice(4, 6), 16)
      return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'
    }

    // ===== 取色器：HSV ↔ HEX（PS 式拖动取色） =====
    function hsv2rgb(h, s, v) {
      h = ((h % 360) + 360) % 360
      var c = v * s
      var x = c * (1 - Math.abs(((h / 60) % 2) - 1))
      var m = v - c
      var r = 0, g = 0, b = 0
      if (h < 60) { r = c; g = x } else if (h < 120) { r = x; g = c }
      else if (h < 180) { g = c; b = x } else if (h < 240) { g = x; b = c }
      else if (h < 300) { r = x; b = c } else { r = c; b = x }
      return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
    }

    function rgb2hex(rgb) {
      return '#' + rgb.map(function (n) {
        var s = Math.max(0, Math.min(255, Math.round(n))).toString(16)
        return s.length < 2 ? '0' + s : s
      }).join('')
    }
