import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b, opt) => {
  const c = s.split(a).length - 1
  if (c !== 1) {
    if (opt) { console.log('skip anchor x' + c + ': ' + a.slice(0, 60)); return }
    throw new Error('anchor x' + c + ': ' + a.slice(0, 90))
  }
  s = s.replace(a, b); n++
}

// 1) pageSnap 带 cats
rep(`        presets: doc.presets || [],
      }`, `        presets: doc.presets || [],
        cats: doc.cats || [],
      }`)

// 2) withPage 携带 cats（若存在该写法）
rep(`          presets: target.presets || synced.presets || [],`, `          presets: target.presets || synced.presets || [],
          cats: target.cats || synced.cats || [],`, true)

// 3) 类目面板 + 存取函数
rep(`  function presetPanelHtml(doc) {`, `  function catEsc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }

  function catPanelHtml(doc) {
    var list = (doc && doc.cats) || []
    var h = []
    h.push('<div class="uis-sub" style="margin-top:14px">我的类目<i>整组复用：把一个整体存下来，别的页面一点就能放回去</i></div>')
    h.push('<div class="uis-preh"><button class="uis-pbtn sm" data-cat-act="save">＋ 存下选中的整体</button><i>先 Shift 多选 → 绑定成一个整体</i></div>')
    if (!list.length) h.push('<div class="uis-note">还没有类目。选中多个元素、点「绑定成一个整体」后，点上面的按钮就会出现在这里。</div>')
    else {
      h.push('<div class="uis-pgrid">')
      list.forEach(function (it) {
        var kids = (it.el && it.el.props && it.el.props.kids) || []
        h.push('<div class="uis-pcard" data-cat-act="put" data-cat="' + it.id + '"><b>' + catEsc(it.name) + '</b><span>' + kids.length + ' 个零件 · ' + it.w + '×' + it.h + '</span><span class="uis-catput">放入画布 →</span></div>')
      })
      h.push('</div>')
    }
    return h.join('')
  }

  function saveAsCat() {
    var cur = docRef.current
    var id = selRef.current
    var g = null
    ;(cur.els || []).forEach(function (e) { if (e.id === id) g = e })
    if (!g || g.kind !== 'group') { tip('先按住 Shift 选中多个元素，点「绑定成一个整体」，再存为类目'); return }
    askText('给这个整体起个名字（如「顶部导航 + 搜索」）', '类目 ' + ((cur.cats || []).length + 1), function (name) {
      var clean = String(name || '').trim().slice(0, 20)
      if (!clean) return
      var item = {
        id: 'ct' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
        name: clean,
        w: g.w,
        h: g.h,
        el: JSON.parse(JSON.stringify(g)),
      }
      setDocSilent(Object.assign({}, cur, { cats: (cur.cats || []).concat([item]) }))
      setDirty(true)
      tip('已存为类目「' + clean + '」：' + ((g.props && g.props.kids) || []).length + ' 个零件')
    })
  }

  function putCat(id) {
    var cur = docRef.current
    var it = null
    ;(cur.cats || []).forEach(function (x) { if (x.id === id) it = x })
    if (!it) return
    var base = JSON.parse(JSON.stringify(it.el))
    base.id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4)
    base.x = 24
    base.y = 24
    ;((base.props && base.props.kids) || []).forEach(function (k) {
      k.id = 'k' + Math.random().toString(36).slice(2, 8)
      k.parent = null
    })
    setDoc(Object.assign({}, cur, { els: (cur.els || []).concat([base]) }))
    setSel(base.id)
    setDirty(true)
    tip('已放入类目「' + it.name + '」，可整体拖动')
  }

  function presetPanelHtml(doc) {`)

// 4) 组件页渲染拼接类目面板
rep(`                : tab === 'comp'
                    ? LEFT.comp`, `                : tab === 'comp'
                    ? LEFT.comp + catPanelHtml(doc)`, true)

// 5) 事件委托：类目（放在预设之前）
rep(`        var pact = event.target.closest ? event.target.closest('[data-preset-act]') : null`, `        var cact = event.target.closest ? event.target.closest('[data-cat-act]') : null
        if (cact) {
          var ca = cact.getAttribute('data-cat-act')
          if (ca === 'save') { saveAsCat(); return }
          if (ca === 'put') { putCat(cact.getAttribute('data-cat')); return }
        }
        var pact = event.target.closest ? event.target.closest('[data-preset-act]') : null`)

// 6) CSS
rep(`.uis-tin-multi{`, `.uis-catput{font-size:11px;color:#8ea6ff}
        .uis-tin-multi{`)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
