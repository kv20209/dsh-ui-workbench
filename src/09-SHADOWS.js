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