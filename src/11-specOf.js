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