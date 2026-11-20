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

    function specOf(doc) {
      var theme = Object.assign({}, THEME_DEF, doc.theme || {})
      var rows = []
      ;(doc.els || []).forEach(function (e) {
        var base = {
          name: e.name,
          kind: e.kind,
          x: e.x, y: e.y, w: e.w, h: e.h,
          parent: e.parent || null,
          bg: (e.style && e.style.bg) || null,
          bgVar: (e.style && e.style.bgVar) || null,
          color: (e.style && e.style.color) || null,
          shape: (e.props && e.props.shape) || null,
          link: (e.style && e.style.link) || null,
        }
        var kids = (e.props && Array.isArray(e.props.kids)) ? e.props.kids : null
        if (kids && kids.length) {
          base.group = true
          base.children = kids.map(function (k) {
            return {
              name: k.name,
              kind: k.kind,
              x: e.x + (k.x || 0),
              y: e.y + (k.y || 0),
              w: k.w, h: k.h,
              bg: (k.style && k.style.bg) || null,
              color: (k.style && k.style.color) || null,
            }
          })
        }
        rows.push(base)
      })
      return {
        version: '1.1',
        generator: 'dsh-ui-studio v1.2.5',
        requirement: 'v1.9',
        exportedAt: new Date().toISOString(),
        canvas: { w: doc.w, h: doc.h, bg: doc.bg || '#ffffff', pages: (doc.pages || []).length || 1 },
        theme: theme,
        elements: rows,
        fx: doc.fx && doc.fx.name ? { name: doc.fx.name, count: doc.fx.count } : null,
        bgImage: doc.bgImg && doc.bgImg.src ? 'assets/bg.png' : null,
      }
    }

    function readmeMd(doc) {
      var spec = specOf(doc)
      var lines = []
      var pageNames = (doc.pages || []).map(function (p) { return p.name }).filter(Boolean)
      var title = pageNames.length ? pageNames[0] : '界面包'
      lines.push('# ' + title + ' · 界面包说明')
      lines.push('')
      lines.push('生成工具：' + spec.generator + '（需求 ' + spec.requirement + '）')
      lines.push('画布尺寸：' + doc.w + ' × ' + doc.h + ' px')
      if (pageNames.length) {
        lines.push('')
        lines.push('## 页面清单（' + pageNames.length + ' 张）')
        lines.push('')
        lines.push('| 页面 | 类型 | 尺寸 |')
        lines.push('| --- | --- | --- |')
        ;(doc.pages || []).forEach(function (p) {
          lines.push('| ' + p.name + ' | ' + (p.modal ? '弹窗' : '页面') + ' | ' + p.w + '×' + p.h + ' |')
        })
      }
      lines.push('')
      lines.push('## 怎么用')
      lines.push('')
      lines.push('双击 `index.html` 即可在浏览器里打开，不需要联网、不依赖任何库。')
      lines.push('')
      lines.push('## 包里有什么')
      lines.push('')
      lines.push('- `index.html` —— 界面本体（单文件）')
      lines.push('- `assets/` —— 背景图等素材（如果用过）')
      lines.push('- `preview.png` —— 画布截图（给同事看效果用）')
      lines.push('- `规范.json` —— 尺寸/颜色/主题色/元素清单（给开发照着写代码用）')
      lines.push('- `说明.md` —— 本文件')
      lines.push('')
      lines.push('## 主题色')
      lines.push('')
      lines.push('| 名称 | 色值 |')
      lines.push('| --- | --- |')
      lines.push('| 主色 | ' + spec.theme.main + ' |')
      lines.push('| 次色 | ' + spec.theme.sub + ' |')
      lines.push('| 背景 | ' + spec.theme.bg + ' |')
      lines.push('| 文字 | ' + spec.theme.text + ' |')
      lines.push('')
      lines.push('## 元素清单（' + spec.elements.length + ' 个）')
      lines.push('')
      lines.push('| 名称 | 类型 | 位置 | 尺寸 |')
      lines.push('| --- | --- | --- | --- |')
      spec.elements.forEach(function (e) {
        lines.push('| ' + e.name + ' | ' + e.kind + ' | ' + e.x + ',' + e.y + ' | ' + e.w + '×' + e.h + ' |')
      })
      lines.push('')
      lines.push('## 已知限制')
      lines.push('')
      lines.push('- 画布卡片的文案是示例内容，改文字请回 UI 工作台。')
      lines.push('- 背景特效（粒子）本轮不导出，只有静态界面。')
      var lks = linksOf(doc)
      lines.push('')
      lines.push('## 点击跳转（' + lks.length + ' 处）')
      lines.push('')
      if (!lks.length) {
        lines.push('本包没有设置点击跳转。')
      } else {
        lines.push('| 所在画布 | 元素 | 行为 | 目标 |')
        lines.push('| --- | --- | --- | --- |')
        lks.forEach(function (r) {
          var mode = r.mode === 'page' ? '切画布' : r.mode === 'url' ? '开网址' : '滚动到'
          lines.push('| ' + r.page + ' | ' + r.element + ' | ' + mode + ' | ' + r.to + ' |')
        })
      }
      return lines.join('\n')
    }

    async function snapPng(doc) {
      var inner = canvasMarkup(doc, doc.bgImg && doc.bgImg.src ? doc.bgImg.src : '')
      var svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + doc.w + '" height="' + doc.h + '">' +
        '<foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">' +
        '<style>' + exportCss() + '</style>' + inner + '</div></foreignObject></svg>'
      var img = new Image()
      img.decoding = 'sync'
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
      if (img.decode) { try { await img.decode() } catch (e) { /* 某些环境不支持 decode，走 onload */ } }
      if (!img.width) await new Promise(function (resolve) { img.onload = resolve; img.onerror = resolve })
      var cv = document.createElement('canvas')
      cv.width = doc.w
      cv.height = doc.h
      cv.getContext('2d').drawImage(img, 0, 0)
      return cv.toDataURL('image/png')
    }

    // —— 导出 FR-18：把特效引擎原样内联（rgba / fxBurst / draw 的源码）+ 一段启动脚本 ——