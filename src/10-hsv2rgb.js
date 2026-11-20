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

    function hex2hsv(hex) {
      var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '#ffffff'))
      var h = m ? m[1] : 'ffffff'
      var r = parseInt(h.slice(0, 2), 16) / 255
      var g = parseInt(h.slice(2, 4), 16) / 255
      var b = parseInt(h.slice(4, 6), 16) / 255
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b)
      var d = mx - mn
      var hh = 0
      if (d) {
        if (mx === r) hh = 60 * (((g - b) / d) % 6)
        else if (mx === g) hh = 60 * ((b - r) / d + 2)
        else hh = 60 * ((r - g) / d + 4)
      }
      if (hh < 0) hh += 360
      return { h: hh, s: mx ? d / mx : 0, v: mx }
    }

    function hsv2hex(h, s, v) { return rgb2hex(hsv2rgb(h, s, v)) }

    function fxSpawn(fx, w, h, init) {      var fall = fx.name === 'rain' || fx.name === 'snow' || fx.name === 'matrix'
      return {
        x: Math.random() * w,
        y: init ? Math.random() * h : (fall ? -14 : h + 14),
        vx: 0,
        vy: 0,
        r: 0.5 + Math.random() * 1.3,
        v: Math.random(),
        ph: Math.random() * 6.28,
        life: 1,
        ch: '01{}[]<>+=*/#'[Math.floor(Math.random() * 13)],
      }
    }

    // —— 导出（FR-11）：把当前画布序列化成 单页 index.html + 素材 + 截图 + 清单 ——
    function exportCss() {
      return CSS
    }

    // CR-10：把一页元素渲染成静态 HTML（预览/导出的展开面板用）
    function cssText(o) {
      var out = ''
      Object.keys(o || {}).forEach(function (k) {
        var v = o[k]
        if (v == null || v === '') return
        var key = k.indexOf('--') === 0 ? k : k.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase() })
        out += key + ':' + v + ';'
      })
      return out
    }

    // CR-22：元素内背景特效的静态标记（导出/预览用；导出时由 fxScript 接管动画）
    function fxCanvasHtml(fx, w, h) {
      if (!fx || !fx.name) return ''
      var json = JSON.stringify(fx).replace(/</g, '\\u003c')
      var cv = '<canvas class="uis-fx-canvas" width="' + Math.max(1, Math.round(w)) + '" height="' + Math.max(1, Math.round(h)) +
        '" data-fx=\'' + json + '\' style="position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none"></canvas>'
      return '<div class="uis-efx" style="position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;border-radius:inherit">' + cv + '</div>'
    }

    function elHtml(e, theme) {
      if (e.kind === 'group') {
        var kids = (e.props && e.props.kids) || []
        return (
          '<div class="uis-el' + (e.fx && e.fx.name ? ' has-efx' : '') + '" style="' + cssText(elStyle(e, theme)) + '">' +
          fxCanvasHtml(e.fx, e.w, e.h) +
          kids.map(function (k) {
            return '<div class="uis-el' + (k.fx && k.fx.name ? ' has-efx' : '') + '" style="' + cssText(elStyle(k, theme)) + '">' + fxCanvasHtml(k.fx, k.w, k.h) + innerHTML(k) + '</div>'
          }).join('') +
          '</div>'
        )
      }
      return '<div class="uis-el' + (e.fx && e.fx.name ? ' has-efx' : '') + '" style="' + cssText(elStyle(e, theme)) + '">' + fxCanvasHtml(e.fx, e.w, e.h) + innerHTML(e) + '</div>'
    }

    function pageHtmlOf(page, theme) {
      return ((page && page.els) || []).map(function (e) { return elHtml(e, theme) }).join('')
    }

    function canvasMarkup(doc, imgSrc) {
      var src = document.querySelector('.uis-canvas')
      var clone = src ? src.cloneNode(true) : document.createElement('div')
      clone.querySelectorAll('.uis-selbox,.uis-ctag,.uis-fx,.uis-guide').forEach(function (n) { n.remove() })
      clone.querySelectorAll('.uis-el').forEach(function (n) {
        var hasEfx = !!n.querySelector('.uis-efx')
        n.className = 'uis-el' + (hasEfx ? ' has-efx' : '')
        if (n.getAttribute('data-kind') === 'container') { n.style.border = '0'; n.style.background = 'transparent' }
      })
      // 元素内特效画布按元素 CSS 尺寸重设分辨率（实时画布带 dpr，导出脚本按 canvas 像素当坐标）
      clone.querySelectorAll('.uis-efx canvas').forEach(function (cv) {
        var host = cv.closest ? cv.closest('.uis-el') : null
        var cw = host ? parseFloat(host.style.width) : 0
        var ch = host ? parseFloat(host.style.height) : 0
        if (cw > 0 && ch > 0) {
          cv.setAttribute('width', String(Math.round(cw)))
          cv.setAttribute('height', String(Math.round(ch)))
        }
      })
      var bi = clone.querySelector('.uis-bgimg')
      if (bi) {
        if (!imgSrc) bi.remove()
        else bi.style.backgroundImage = 'url(' + imgSrc + ')'
      }
      clone.style.position = 'relative'
      clone.style.transform = 'none'
      clone.style.width = doc.w + 'px'
      clone.style.height = doc.h + 'px'
      clone.style.background = doc.bg || '#ffffff'
      var fx = doc.fx
      if (fx && fx.name) {
        var cv = document.createElement('canvas')
        cv.className = 'uis-fx-canvas'
        cv.setAttribute('width', String(doc.w))
        cv.setAttribute('height', String(doc.h))
        cv.setAttribute('data-fx', JSON.stringify(fx))
        clone.insertBefore(cv, clone.firstChild)
      }
      ;(doc.els || []).forEach(function (e) {
        var animN = e.style && e.style.anim
        if (animN) {
          var an2 = ANIM_MAP[animN]
          var abase = an2 ? an2.id : e.style.animBase || animN
          var ael = clone.querySelector('[data-el="' + e.id + '"]')
          if (ael) {
            var enterOn = e.style.animEnter !== false
            var clickOn = !!e.style.animClick
            var scrollOn = !!e.style.animScroll
            ael.setAttribute('data-anim-enter', (enterOn && !scrollOn) ? '1' : '0')
            if (scrollOn) {
              ael.setAttribute('data-anim-scroll', '1')
              ael.setAttribute('data-anim', 'uis-' + abase)
              ael.setAttribute('data-anim-dur', String(e.style.animDur || (an2 && an2.dur) || 600))
              ael.style.animationName = 'uis-' + abase
              ael.style.animationDuration = String(e.style.animDur || (an2 && an2.dur) || 600) + 'ms'
              ael.style.animationFillMode = 'both'
              ael.style.animationTimingFunction = 'ease'
              ael.style.animationTimeline = 'view()'
              ael.style.animationRange = 'entry 0% entry 60%'
              ael.style.animationIterationCount = '1'
            }
            if (clickOn) {
              ael.setAttribute('data-anim-click', '1')
              ael.setAttribute('data-anim', 'uis-' + abase)
              ael.setAttribute('data-anim-dur', String(e.style.animDur || (an2 && an2.dur) || 600))
              ael.style.cursor = 'pointer'
            }
            if (!enterOn) {
              ael.style.animationName = 'none'
              ael.style.animationIterationCount = '1'
            }
          }
        }
        if (e.expand && e.expand.page) {
          var xn = clone.querySelector('[data-el="' + e.id + '"]')
          if (xn) {
            xn.setAttribute('data-expand-page', e.expand.page)
            xn.setAttribute('data-expand-mode', e.expand.mode || 'dropdown')
            xn.setAttribute('data-expand-mask', e.expand.mask === false ? '0' : '1')
            xn.setAttribute('data-expand-in', e.expand.animIn || '')
            xn.setAttribute('data-expand-out', e.expand.animOut || '')
            xn.style.cursor = 'pointer'
          }
        }
        var lk = e.style && e.style.link
        if (!lk || !lk.mode || lk.mode === 'none') return
        var node = clone.querySelector('[data-el="' + e.id + '"]')
        if (!node) return
        node.setAttribute('data-link-mode', lk.mode)
          node.setAttribute('tabindex', '0')
        node.setAttribute(
          'data-link-target',
          lk.mode === 'page' ? lk.page || '' : lk.mode === 'modal' ? lk.modal || '' : lk.mode === 'url' ? lk.url || '' : lk.el || '',
        )
        if (lk.blank) node.setAttribute('data-link-blank', '1')
        if (lk.on === 'clicks') {
          node.setAttribute('data-link-on', 'clicks')
          node.setAttribute('data-link-n', String(lk.n || 3))
        }
        node.style.cursor = 'pointer'
      })
      return clone.outerHTML
    }
