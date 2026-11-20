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

      // 页签溢出：只在内容超出时出现的细滚动条（挂在顶栏上，不参与页签条的滚动尺寸）
      React.useEffect(function () {
        var host = null
        var bar = null
        var track = null
        var thumb = null
        var ro = null
        var mo = null

        function pickHost() {
          var all = document.querySelectorAll('.uis-pages')
          var best = null
          for (var i = 0; i < all.length; i++) {
            var r = all[i].getBoundingClientRect()
            if (r.width > 40 && r.height > 0) best = all[i]
          }
          return best
        }

        function ensure() {
          host = pickHost()
          if (!host) return false
          bar = host.closest('.uis-top')
          if (!bar) return false
          if (!track) {
            track = document.createElement('div')
            track.className = 'uis-ptrack'
            thumb = document.createElement('div')
            thumb.className = 'uis-pthumb'
            track.appendChild(thumb)
            bar.appendChild(track)
            thumb.addEventListener('mousedown', function (e) {
              e.preventDefault()
              e.stopPropagation()
              var startX = e.clientX
              var startLeft = host.scrollLeft
              var cw = host.clientWidth
              var maxScroll = Math.max(1, host.scrollWidth - cw)
              track.classList.add('drag')
              function mv(ev2) {
                var dx = ev2.clientX - startX
                host.scrollLeft = startLeft + (dx / Math.max(1, cw - thumb.offsetWidth)) * maxScroll
              }
              function up() {
                track.classList.remove('drag')
                document.removeEventListener('mousemove', mv)
                document.removeEventListener('mouseup', up)
              }
              document.addEventListener('mousemove', mv)
              document.addEventListener('mouseup', up)
            })
            ro = new ResizeObserver(sync)
            mo = new MutationObserver(sync)
          }
          if (!track.isConnected) bar.appendChild(track)
          ro.disconnect(); ro.observe(host); ro.observe(bar)
          mo.disconnect(); mo.observe(host, { childList: true, subtree: true })
          host.addEventListener('scroll', sync, { passive: true })
          return true
        }

        function sync() {
          if (!track) return
          if (!host || !host.isConnected) { if (!ensure()) return }
          var cw = host.clientWidth
          var sw = host.scrollWidth
          var ovf = sw > cw + 1
          var adds = host.querySelectorAll('.uis-pagetab.add')
          for (var ai = 0; ai < adds.length; ai++) {
            var ab = adds[ai]
            var off = 0
            for (var aj = ai + 1; aj < adds.length; aj++) off += adds[aj].offsetWidth + 6
            ab.style.position = 'sticky'
            ab.style.zIndex = '3'
            ab.style.background = '#171b23'
            ab.style.right = off + 'px'
            ab.style.boxShadow = '-6px 0 8px -6px #171b23'
          }
          track.className = 'uis-ptrack' + (ovf ? ' on' : '') + (track.classList.contains('drag') ? ' drag' : '')
          if (!ovf) {
            thumb.style.width = '0px'
            return
          }
          var hr = host.getBoundingClientRect()
          var br = bar.getBoundingClientRect()
          track.style.left = Math.round(hr.left - br.left) + 'px'
          track.style.width = Math.round(cw) + 'px'
          var tw = Math.max(20, Math.round((cw / sw) * cw))
          var maxLeft = Math.max(0, cw - tw)
          var left = ((host.scrollLeft || 0) / Math.max(1, sw - cw)) * maxLeft
          thumb.style.width = tw + 'px'
          thumb.style.transform = 'translateX(' + Math.round(left) + 'px)'
          if (bar) bar.classList.toggle('tight', ovf)
        }

        ensure()
        var timer = setInterval(function () {
          if (!track) { ensure(); return }
          sync()
        }, 400)
        return function () {
          clearInterval(timer)
          if (ro) ro.disconnect()
          if (mo) mo.disconnect()
          if (host) host.removeEventListener('scroll', sync)
          if (track && track.parentNode) track.parentNode.removeChild(track)
          track = null; thumb = null; host = null; bar = null
        }
      }, [])

      function bindSelection() {
        var cur = docRef.current
        var ids = multi.slice()
        if (selRef.current && ids.indexOf(selRef.current) < 0) ids.push(selRef.current)
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 && e.kind !== 'group' })
        if (picked.length < 2) {
          tip('按住 Shift 点两个以上元素，再点「绑定成一个整体」')
          return
        }
        var x0 = Math.min.apply(null, picked.map(function (e) { return e.x }))
        var y0 = Math.min.apply(null, picked.map(function (e) { return e.y }))
        var x1 = Math.max.apply(null, picked.map(function (e) { return e.x + e.w }))
        var y1 = Math.max.apply(null, picked.map(function (e) { return e.y + e.h }))
        var grp = {
          id: 'g_' + Date.now().toString(36),
          kind: 'group',
          name: '整体 · ' + picked.length + ' 个',
          x: x0,
          y: y0,
          w: Math.max(8, x1 - x0),
          h: Math.max(8, y1 - y0),
          style: { fillMode: 'none' },
          props: {
            kids: picked.map(function (e) {
              return Object.assign({}, e, { x: e.x - x0, y: e.y - y0, parent: null })
            }),
          },
        }
        pushPast(cur)
        setDoc(
          Object.assign({}, cur, {
            els: cur.els.filter(function (e) { return ids.indexOf(e.id) < 0 }).concat([grp]),
          }),
        )
        setSel(grp.id)
        setMulti([])
        setDirty(true)
        tip('已绑定成一个整体（' + picked.length + ' 个元素），可整体拖动')
      }

      // 整体按数值改尺寸：成员按比例缩放（以当前尺寸为基准）
      function groupResize(g, w, h) {
        if (!g || !g.props || !g.props.kids) return
        var rx = w / (g.w || 1)
        var ry = h / (g.h || 1)
        var kids = g.props.kids.map(function (k) {
          return Object.assign({}, k, {
            x: Math.round(k.x * rx),
            y: Math.round(k.y * ry),
            w: Math.max(4, Math.round(k.w * rx)),
            h: Math.max(4, Math.round(k.h * ry)),
          })
        })
        patchEl(g.id, { w: w, h: h, props: Object.assign({}, g.props, { kids: kids }) })
      }

      function unbindGroup(id) {        var cur = docRef.current
        var g = null
        cur.els.forEach(function (e) { if (e.id === id) g = e })
        if (!g || g.kind !== 'group' || !g.props || !g.props.kids) return
        var kids = g.props.kids.map(function (k) {
          return Object.assign({}, k, { x: g.x + k.x, y: g.y + k.y })
        })
        pushPast(cur)
        setDoc(
          Object.assign({}, cur, {
            els: cur.els.filter(function (e) { return e.id !== id }).concat(kids),
          }),
        )
        setSel(kids.length ? kids[0].id : null)
        setMulti([])
        setDirty(true)
        tip('已拆回 ' + kids.length + ' 个元素')
      }

      // 选中集合（多选优先，含当前选中）
      function selIds() {
        var ids = multiRef.current.slice()
        var s = selRef.current
        if (s && ids.indexOf(s) < 0) ids.push(s)
        return ids
      }

      function removeSelected() {
        var ids = selIds()
        if (!ids.length) { tip('先选中一个元素'); return }
        // 选中的是整体里的成员：只把它从整体里拿掉
        var kidHit = ids.length === 1 ? findKid(ids[0]) : null
        if (kidHit) {
          var curK = docRef.current
          pushPast(curK)
          var left = kidHit.group.props.kids.filter(function (k) { return k.id !== ids[0] })
          if (!left.length) {
            // 成员删空了，整体也一起消失
            setDoc(Object.assign({}, curK, { els: curK.els.filter(function (e) { return e.id !== kidHit.group.id }) }))
            setEnter(null)
          } else {
            setDoc(function (prev) {
              return Object.assign({}, prev, {
                els: prev.els.map(function (e) {
                  if (e.id !== kidHit.group.id) return e
                  return Object.assign({}, e, { props: Object.assign({}, e.props, { kids: left }) })
                }),
              })
            })
          }
          setSel(kidHit.group.id)
          setMulti([])
          setDirty(true)
          tip('已从整体里移除该成员（Ctrl+Z 可撤回）')
          return
        }
        var cur = docRef.current
        var gone = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        if (!gone.length) return
        pushPast(cur)
        setDoc(Object.assign({}, cur, {
          els: cur.els.filter(function (e) { return ids.indexOf(e.id) < 0 }),
        }))
        setSel(null)
        setMulti([])
        setDirty(true)
        tip(gone.length > 1 ? '已删除 ' + gone.length + ' 个元素（Ctrl+Z 可撤回）' : '已删除（Ctrl+Z 可撤回）')
      }

      // 剪贴板：只存数据，不碰页面
      function copySelected(silent) {
        var ids = selIds()
        var cur = docRef.current
        var pick = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        if (!pick.length) { tip('先选中元素再复制'); return false }
        clipRef.current = JSON.parse(JSON.stringify(pick))
        if (!silent) tip('已复制 ' + pick.length + ' 个元素（Ctrl+V 粘贴）')
        return true
      }

      function pasteClip() {
        var src = clipRef.current
        if (!src || !src.length) { tip('剪贴板是空的（先 Ctrl+C 复制）'); return }
        var cur = docRef.current
        var fresh = src.map(function (e) {
          var c = JSON.parse(JSON.stringify(e))
          c.id = (e.kind || 'el') + '_' + Math.random().toString(36).slice(2, 8)
          c.name = (e.name || '元素') + ' 副本'
          c.x = Math.min(Math.max(0, e.x + 16), Math.max(0, cur.w - e.w))
          c.y = Math.min(Math.max(0, e.y + 16), Math.max(0, cur.h - e.h))
          if (c.props && c.props.kids) {
            c.props.kids = c.props.kids.map(function (k) {
              var kk = Object.assign({}, k)
              kk.id = 'k_' + Math.random().toString(36).slice(2, 8)
              return kk
            })
          }
          return c
        })
        pushPast(cur)
        setDoc(Object.assign({}, cur, { els: cur.els.concat(fresh) }))
        setSel(fresh[fresh.length - 1].id)
        setMulti(fresh.length > 1 ? fresh.map(function (f) { return f.id }) : [])
        setDirty(true)
        tip('已粘贴 ' + fresh.length + ' 个元素')
      }

      function cutSelected() {
        if (!copySelected(true)) return
        var ids = selIds()
        var cur = docRef.current
        pushPast(cur)
        setDoc(Object.assign({}, cur, {
          els: cur.els.filter(function (e) { return ids.indexOf(e.id) < 0 }),
        }))
        setSel(null)
        setMulti([])
        setDirty(true)
        tip('已剪切 ' + ids.length + ' 个元素（Ctrl+V 粘贴）')
      }

      // 层级：置顶 / 置底（多选保持相对顺序）
      function orderSelected(front) {
        var ids = selIds()
        if (!ids.length) { tip('先选中元素'); return }
        var cur = docRef.current
        if (cur.els.some(function (e) { return ids.indexOf(e.id) >= 0 && e.kind === 'group' })) {
          tip('整体不能调层级（先解绑）')
          return
        }
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        var rest = cur.els.filter(function (e) { return ids.indexOf(e.id) < 0 })
        pushPast(cur)
        setDoc(Object.assign({}, cur, { els: front ? rest.concat(picked) : picked.concat(rest) }))
        setDirty(true)
        tip(front ? '已置顶' : '已置底')
      }

      function boundsOf(list) {
        var x0 = Math.min.apply(null, list.map(function (e) { return e.x }))
        var y0 = Math.min.apply(null, list.map(function (e) { return e.y }))
        var x1 = Math.max.apply(null, list.map(function (e) { return e.x + e.w }))
        var y1 = Math.max.apply(null, list.map(function (e) { return e.y + e.h }))
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
      }

      // 对齐：单个对画布，多个对选区外框
      function alignSelected(mode) {
        var ids = selIds()
        if (!ids.length) { tip('先选中元素'); return }
        var cur = docRef.current
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        var box = picked.length > 1 ? boundsOf(picked) : { x: 0, y: 0, w: cur.w, h: cur.h }
        pushPast(cur)
        setDoc(Object.assign({}, cur, {
          els: cur.els.map(function (e) {
            if (ids.indexOf(e.id) < 0) return e
            var out = Object.assign({}, e)
            if (mode === 'left') out.x = box.x
            if (mode === 'hcenter') out.x = Math.round(box.x + (box.w - e.w) / 2)
            if (mode === 'right') out.x = box.x + box.w - e.w
            if (mode === 'top') out.y = box.y
            if (mode === 'vcenter') out.y = Math.round(box.y + (box.h - e.h) / 2)
            if (mode === 'bottom') out.y = box.y + box.h - e.h
            return out
          }),
        }))
        setDirty(true)
        tip('已' + ({ left: '左对齐', hcenter: '水平居中', right: '右对齐', top: '顶对齐', vcenter: '垂直居中', bottom: '底对齐' }[mode] || '对齐'))
      }

      // 等间距：首尾不动，中间的按「边到边间隙相等」重排
      function distributeSelected(axis) {
        var ids = selIds()
        if (ids.length < 3) { tip('先选 3 个以上元素再做等间距'); return }
        var cur = docRef.current
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        picked.sort(function (a, b) { return axis === 'x' ? a.x - b.x : a.y - b.y })
        var first = picked[0]
        var last = picked[picked.length - 1]
        var span = axis === 'x' ? (last.x + last.w - first.x) : (last.y + last.h - first.y)
        var sum = picked.reduce(function (a, e) { return a + (axis === 'x' ? e.w : e.h) }, 0)
        var gap = Math.round((span - sum) / (picked.length - 1))
        var pos = axis === 'x' ? first.x : first.y
        var next = {}
        picked.forEach(function (e, i) {
          var v = i === 0 ? (axis === 'x' ? first.x : first.y) : pos
          next[e.id] = v
          pos = v + (axis === 'x' ? e.w : e.h) + gap
        })
        pushPast(cur)
        setDoc(Object.assign({}, cur, {
          els: cur.els.map(function (e) {
            if (next[e.id] == null) return e
            var out = Object.assign({}, e)
            if (axis === 'x') out.x = next[e.id]
            else out.y = next[e.id]
            return out
          }),
        }))
        setDirty(true)
        tip(axis === 'x' ? '已水平等间距（间隙 ' + gap + 'px）' : '已垂直等间距（间隙 ' + gap + 'px）')
      }

      function flipSelected(axis) {
        var id = selRef.current
        if (!id) { tip('先选中一个元素'); return }
        var cur = docRef.current
        var target = null
        cur.els.forEach(function (e) { if (e.id === id) target = e })
        if (!target) return
        var st = Object.assign({}, target.style || {})
        if (axis === 'h') st.flipH = !st.flipH
        else st.flipV = !st.flipV
        patchEl(id, { style: st })
        tip(axis === 'h' ? '已水平翻转' : '已垂直翻转')
      }

      function rotateSelected() {
        var id = selRef.current
        if (!id) { tip('先选中一个元素'); return }
        var cur = docRef.current
        var target = null
        cur.els.forEach(function (e) { if (e.id === id) target = e })
        if (!target) return
        var st = Object.assign({}, target.style || {})
        st.rotate = ((Number(st.rotate) || 0) + 90) % 360
        patchEl(id, { style: st })
        tip('已旋转到 ' + st.rotate + '°')
      }

      // 右键菜单
      function openMenu(event) {
        var node = event.target.closest ? event.target.closest('.uis-el') : null
        var id = node ? node.getAttribute('data-el') : null
        event.preventDefault()
        event.stopPropagation()
        if (id) {
          if (selRef.current !== id && multiRef.current.indexOf(id) < 0) {
            setSel(id)
            setMulti([])
          }
        }
        var w = 214
        var h = 380
        var x = Math.min(event.clientX, Math.max(8, window.innerWidth - w - 10))
        var y = Math.min(event.clientY, Math.max(8, window.innerHeight - h - 10))
        setMenu({ x: x, y: y, blank: !id })
      }

      function openMenuAt(id) {
        var t = null
        docRef.current.els.forEach(function (e) { if (e.id === id) t = e })
        if (!t) return
        var node = rootRef.current ? rootRef.current.querySelector('.uis-canvas') : null
        var r = node ? node.getBoundingClientRect() : null
        var sc = scaleRef.current || 1
        var x = r ? r.left + t.x * sc + Math.min(40, t.w * sc * 0.3) : 240
        var y = r ? r.top + t.y * sc + Math.min(30, t.h * sc * 0.4) : 240
        setMenu({
          x: Math.min(Math.max(8, x), Math.max(8, window.innerWidth - 226)),
          y: Math.min(Math.max(8, y), Math.max(8, window.innerHeight - 400)),
          blank: false,
        })
      }

      function menuList() {
        if (!menu) return []
        var ids = selIds()
        var cur = docRef.current
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        var one = picked.length === 1 ? picked[0] : null
        var hasText = !!one && ['text', 'button', 'badge', 'chip', 'h2', 'stat', 'chart', 'head', 'side', 'table', 'slot', 'container'].indexOf(one.kind) >= 0
        var canExplode = !!one && (one.kind === 'head' || one.kind === 'side')
        var out = []
        if (menu.blank) {
          out.push({ act: 'paste', label: '粘贴', key: 'Ctrl+V' })
          out.push({ act: 'selectAll', label: '全选', key: 'Ctrl+A' })
          out.push({ act: 'deselect', label: '取消选择', key: 'Ctrl+D' })
          out.push({ sep: true })
          out.push({ act: 'bg', label: '画布背景…' })
          out.push({ act: 'fx', label: '背景特效…' })
          return out
        }
        out.push({ label: picked.length > 1 ? '已选 ' + picked.length + ' 个元素' : (one ? one.name || '元素' : '元素'), head: true })
        out.push({ sep: true })
        if (hasText) out.push({ act: 'editText', label: '编辑文字', key: '双击' })
        if (one) out.push({ act: 'rename', label: '重命名…' })
        if (canExplode) { out.push({ act: 'explode', label: '拆成零件' }); out.push({ sep: true }) }
        out.push({ act: 'copy', label: '复制', key: 'Ctrl+C' })
        out.push({ act: 'cut', label: '剪切', key: 'Ctrl+X' })
        out.push({ act: 'paste', label: '粘贴', key: 'Ctrl+V' })
        out.push({ act: 'dup', label: '复制一份', key: 'Ctrl+J' })
        out.push({ act: 'del', label: '删除', key: 'Del' })
        out.push({ sep: true })
        if (picked.length >= 2) out.push({ act: 'group', label: '绑定成一个整体', key: 'Ctrl+G' })
        if (one && one.kind === 'group') out.push({ act: 'ungroup', label: '解绑（拆回单个）', key: 'Ctrl+Shift+G' })
        if (picked.length >= 2 || (one && one.kind === 'group')) out.push({ sep: true })
        if (!(one && one.kind === 'group')) {
          out.push({ act: 'front', label: '置顶', key: 'Ctrl+Shift+]' })
          out.push({ act: 'up', label: '上移一层', key: 'Ctrl+]' })
          out.push({ act: 'down', label: '下移一层', key: 'Ctrl+[' })
          out.push({ act: 'back', label: '置底', key: 'Ctrl+Shift+[' })
          out.push({ sep: true })
        }
        out.push({ act: 'align:left', label: '左对齐' })
        out.push({ act: 'align:hcenter', label: '水平居中' })
        out.push({ act: 'align:right', label: '右对齐' })
        out.push({ act: 'align:top', label: '顶对齐' })
        out.push({ act: 'align:vcenter', label: '垂直居中' })
        out.push({ act: 'align:bottom', label: '底对齐' })
        if (picked.length >= 3) {
          out.push({ act: 'dist:x', label: '水平等间距' })
          out.push({ act: 'dist:y', label: '垂直等间距' })
        }
        out.push({ sep: true })
        if (one) {
          out.push({ act: 'flipH', label: '水平翻转' })
          out.push({ act: 'flipV', label: '垂直翻转' })
          out.push({ act: 'rot', label: '旋转 90°' })
          out.push({ sep: true })
          out.push({ act: 'hide', label: (one.style || {}).hidden ? '编辑时显示' : '编辑时隐藏' })
        }
        return out
      }

      function doMenu(act) {
        setMenu(null)
        if (!act) return
        if (act === 'copy') return copySelected()
        if (act === 'cut') return cutSelected()
        if (act === 'paste') return pasteClip()
        if (act === 'dup') { if (copySelected(true)) pasteClip(); return }
        if (act === 'del') return removeSelected()
        if (act === 'group') return bindSelection()
        if (act === 'ungroup') return unbindGroup(selRef.current)
        if (act === 'front') return orderSelected(true)
        if (act === 'back') return orderSelected(false)
        if (act === 'up') { stepLayer(1); return }
        if (act === 'down') { stepLayer(-1); return }
        if (act === 'rename') { renameSelected(); return }
        if (act === 'editText') {
          var e1 = null
          var sid = selRef.current
          docRef.current.els.forEach(function (e) { if (e.id === sid) e1 = e })
          if (e1) startEdit(e1)
          return
        }
        if (act === 'explode') { if (selRef.current) explodeComposite(selRef.current); return }
        if (act === 'flipH') return flipSelected('h')
        if (act === 'flipV') return flipSelected('v')
        if (act === 'rot') return rotateSelected()
        if (act === 'selectAll') { setMulti(docRef.current.els.map(function (e) { return e.id })); setSel(null); tip('已全选 ' + docRef.current.els.length + ' 个元素'); return }
        if (act === 'deselect') { setSel(null); setMulti([]); return }
        if (act === 'bg') { setTab('comp'); tip('画布背景：不选中元素时在右栏「画布背景」区'); return }
        if (act === 'fx') { setTab('comp'); tip('背景特效：不选中元素时在右栏「背景特效」区'); return }
        if (act === 'hide') {
          var hid = selRef.current
          var tgt = null
          docRef.current.els.forEach(function (e) { if (e.id === hid) tgt = e })
          if (!tgt) return
          var st2 = Object.assign({}, tgt.style || {})
          st2.hidden = !st2.hidden
          patchEl(hid, { style: st2 })
          tip(st2.hidden ? '已设为编辑时隐藏（导出照常显示）' : '已恢复显示')
          return
        }
        if (act.indexOf('align:') === 0) return alignSelected(act.slice(6))
        if (act.indexOf('dist:') === 0) return distributeSelected(act.slice(5))
      }

      function renameSelected() {
        var id = selRef.current
        if (!id) { tip('先选中一个元素'); return }
        var cur = docRef.current
        var target = null
        cur.els.forEach(function (e) { if (e.id === id) target = e })
        if (!target) return
        askText('重命名元素', target.name || '元素', function (name) {
          if (name == null) return
          var nm = String(name).trim().slice(0, 24)
          if (!nm) return
          patchEl(id, { name: nm })
          tip('已改名为「' + nm + '」')
        })
      }

      // CR-10 预设：搜索栏 / 菜单按钮（都是「整体」，拆开就是既有元素）
      function presetSearchBar() {
        var g = el('group', {}, { x: 0, y: 0, w: 262, h: 40 })
        g.name = '搜索栏'
        g.style = { fillMode: 'none' }
        var bg = el('rect', {}, { x: 0, y: 0, w: 262, h: 40 })
        bg.name = '搜索栏底'
        bg.style = { bg: '#eef3fb', radius: 20, fillMode: 'solid', borderW: 1, borderColor: '#cfdaea' }
        var ring = el('shape', { shape: 'round' }, { x: 12, y: 11, w: 12, h: 12 })
        ring.name = '放大镜圈'
        ring.style = { fillMode: 'none', borderW: 2, borderColor: '#8d99ad', radius: 50 }
        var stick = el('divider', {}, { x: 22, y: 21, w: 8, h: 2 })
        stick.name = '放大镜柄'
        stick.style = { bg: '#8d99ad', fillMode: 'solid', radius: 1, rotate: 45 }
        var ph = el('text', { text: '搜索指标' }, { x: 40, y: 11, w: 200, h: 18 })
        ph.name = '提示文字'
        ph.style = { color: '#8d99ad', fs: 13 }
        g.props = { kids: [bg, ring, stick, ph] }
        return g
      }

      function presetMenuBtn() {
        var g = el('group', {}, { x: 0, y: 0, w: 20, h: 36 })
        g.name = '菜单按钮'
        g.style = { fillMode: 'none' }
        var kids = []
        var ys = [4, 15, 26]
        ys.forEach(function (yy, i) {
          var ln = el('divider', {}, { x: 0, y: yy, w: 20, h: 2 })
          ln.name = '横线 ' + (i + 1)
          ln.style = { bg: '#243044', fillMode: 'solid', radius: 1 }
          kids.push(ln)
        })
        g.props = { kids: kids, expandable: true, expand: null }
        return g
      }

      function presetName(key) {
        var name = key
        PRESETS.forEach(function (it) { if (it[0] === key) name = it[1] })
        return name
      }

      function cloneElsFresh(list) {
        var map = {}
        var out = []
        ;(list || []).forEach(function (e) {
          var c = JSON.parse(JSON.stringify(e))
          map[c.id] = newId()
          c.id = map[c.id]
          out.push(c)
        })
        out.forEach(function (c) {
          if (c.props && Array.isArray(c.props.kids)) {
            c.props.kids = c.props.kids.map(function (k) { return map[k] || k })
          }
        })
        return out
      }

      function customPresetEls(id) {
        var hit = (docRef.current.presets || []).filter(function (p) { return p.id === id })
        if (!hit.length) return []
        var els = cloneElsFresh(hit[0].els)
        var minX = Infinity, minY = Infinity
        els.forEach(function (e) { if (e.x < minX) minX = e.x; if (e.y < minY) minY = e.y })
        if (!isFinite(minX)) minX = 0
        if (!isFinite(minY)) minY = 0
        els.forEach(function (e) { e.x = e.x - minX + 24; e.y = e.y - minY + 24 })
        return els
      }

      function saveAsPreset() {
        var cur = syncPages(docRef.current)
        var els = cur.els || []
        if (!els.length) { tip('这页还没有元素，先放点东西再存'); return }
        askText('给这套元素起个名字（如「顶部导航 + 搜索」）', '我的预设 ' + ((cur.presets || []).length + 1), function (name) {
          var clean = String(name || '').trim().slice(0, 20)
          if (!clean) return
          var item = { id: 'cp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), name: clean, w: cur.w, h: cur.h, els: JSON.parse(JSON.stringify(els)) }
          var next = Object.assign({}, cur, { presets: (cur.presets || []).concat([item]) })
          setDocSilent(syncPages(next))
          setDirty(true)
          tip('已存为预设「' + clean + '」：' + els.length + ' 个元素')
        })
      }

      function findPreset(id) {
        var hit = (docRef.current.presets || []).filter(function (p) { return p.id === id })
        return hit[0] || null
      }

      function renamePreset(id) {
        var it = findPreset(id)
        if (!it) return
        askText('预设新名字', it.name, function (name) {
          var clean = String(name || '').trim().slice(0, 20)
          if (!clean) return
          var next = Object.assign({}, syncPages(docRef.current), {
            presets: (docRef.current.presets || []).map(function (p) { return p.id === id ? Object.assign({}, p, { name: clean }) : p }),
          })
          setDocSilent(syncPages(next)); setDirty(true); tip('已改名「' + clean + '」')
        })
      }

      function updatePreset(id) {
        var it = findPreset(id)
        if (!it) return
        var cur = syncPages(docRef.current)
        var els = cur.els || []
        if (!els.length) { tip('当前画布没有元素，无法覆盖'); return }
        askText('用当前画布的 ' + els.length + ' 个元素覆盖「' + it.name + '」？', it.name, function (name) {
          var next = Object.assign({}, cur, {
            presets: (cur.presets || []).map(function (p) { return p.id === id ? Object.assign({}, p, { els: JSON.parse(JSON.stringify(els)), w: cur.w, h: cur.h, name: String(name || p.name).trim().slice(0, 20) || p.name }) : p }),
          })
          setDocSilent(syncPages(next)); setDirty(true); tip('已覆盖「' + it.name + '」')
        })
      }

      function deletePreset(id) {
        var it = findPreset(id)
        if (!it) return
        if (!confirm('删除预设「' + it.name + '」？画布上的元素不受影响。')) return
        var next = Object.assign({}, syncPages(docRef.current), { presets: (docRef.current.presets || []).filter(function (p) { return p.id !== id }) })
        setDocSilent(syncPages(next)); setDirty(true); tip('已删除预设「' + it.name + '」')
      }

      function addPreset(shape) {
        var cur = syncPages(docRef.current)
        var pname = presetName(shape)
        var isCustom = String(shape).indexOf('my:') === 0
        if (isCustom) {
          var myIt = findPreset(String(shape).slice(3))
          if (myIt) pname = myIt.name
          var builtC = customPresetEls(String(shape).slice(3))
          if (!builtC.length) throw new Error('这个自定义预设不存在')
          var nextC = Object.assign({}, cur, { els: (cur.els || []).concat(builtC) })
          setSel(builtC[0].id)
          setMulti(builtC.map(function (b) { return b.id }))
          setDocSilent(nextC)
          setDirty(true)
          tip('已放入「' + pname + '」：' + builtC.length + ' 个元素')
          return
        }
        var isModalPreset = String(shape).indexOf('m-') === 0
        var pw = isModalPreset ? cur.w : 900
        var ph = isModalPreset ? cur.h : 640
        var built = accentEls(presetEls(shape, pw, ph), shape)
        if (!built || !built.length) throw new Error('没有这个预设：' + shape)
        var next
        if (isModalPreset) {
          next = Object.assign({}, cur, { els: (cur.els || []).concat(built) })
        } else {
          var np = {
            id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
            name: pname, w: pw, h: ph, els: built,
            bg: cur.bg || null, bgImg: null, fx: null, auto: null, layGroups: [],
          }
          next = Object.assign({}, cur, {
            pageId: np.id, pageName: np.name, els: built, w: pw, h: ph,
            bg: np.bg, bgImg: null, fx: null, auto: null, layGroups: [], modal: false,
            pages: cur.pages.concat([np]),
          })
        }
        setSel(built[0].id)
        setMulti(built.map(function (b) { return b.id }))
        setDocSilent(next)
        setDirty(true)
        tip(isModalPreset
          ? '已放入「' + pname + '」：' + built.length + ' 个元素'
          : '已新建「' + pname + '」页，放入 ' + built.length + ' 个元素')
      }

      function addElement(spec) {
        if (String(spec).indexOf('my:') === 0) {
          try { addPreset(String(spec)) } catch (err) { tip('预设失败：' + (err && err.message ? err.message : err)) }
          return
        }
        var parts = String(spec).split(':')
        var kind = parts[0]
        var shape = parts[1]
        var meta = KIND[kind] || KIND.rect
        var props = {}
        if (kind === 'shape' && shape) { props.shape = shape; if (shape === 'poly') props.sides = 6 }
        var next
        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
          try {
            var built = accentEls(presetEls(shape, docRef.current.w, docRef.current.h), shape)
            snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat(built) }))
            setSel(built[0].id)
            tip('已放入预设：' + built.length + ' 个元素')
          } catch (err) {
            tip('预设失败：' + (err && err.message ? err.message : err))
          }
          return
        }
        if (kind === 'preset') {
          next = shape === 'searchbar' ? presetSearchBar() : presetMenuBtn()
        } else {
          next = el(kind, props, { x: 0, y: 0, w: meta.w, h: meta.h })
          next.name = kind === 'shape' ? SHAPE_NAME[shape || 'rect'] || '形状' : meta.name
        }
        var w = Math.min(next.w, Math.round(docRef.current.w * 0.9))
        var h = Math.min(next.h, Math.round(docRef.current.h * 0.9))
        next.w = w
        next.h = h
        var n = docRef.current.els.length
        var x = Math.round((docRef.current.w - w) / 2) + (n % 5) * 14
        var y = Math.round((docRef.current.h - h) / 2) + (n % 5) * 14
        x = Math.min(Math.max(0, x), docRef.current.w - w)
        y = Math.min(Math.max(0, y), docRef.current.h - h)
        // 自动避让：与已有元素重叠时右移、到头换行，最多试 80 次
        function hits(px, py) {
          return docRef.current.els.some(function (o) {
            return px < o.x + o.w + 8 && px + w + 8 > o.x && py < o.y + o.h + 8 && py + h + 8 > o.y
          })
        }
        for (var t = 0; t < 80 && hits(x, y); t++) {
          x = x + 24
          if (x + w > docRef.current.w) { x = 8; y = y + 24 }
          if (y + h > docRef.current.h) { y = 8 }
        }
        next.x = x
        next.y = y
        snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat([next]) }))
        setSel(next.id)
        tip('已加入「' + next.name + '」，可直接拖动')
      }

      var SHAPE_NAME = { rect: '矩形', square: '方形', round: '圆形', oval: '椭圆', tri: '三角', trap: '梯形', hex: '六边形', pent: '五边形', diamond: '菱形', star: '五角星', arrow: '箭头', poly: '折线多边形', pill: '胶囊', half: '半圆', quarter: '扇形', ring: '圆环', plus: '十字', star4: '四角星', star6: '六角星', para: '平行四边形', chevron: '折角', triDown: '倒三角', drop: '水滴' }

      function onLeftClick(event) {
var accBox = event.target.closest ? event.target.closest('details.uis-acc') : null
if (accBox) setTimeout(function () { AI_ACC_OPEN = !!accBox.open }, 0)
var aicfgBtn = event.target.closest ? event.target.closest('[data-ai-save]') : null
if (aicfgBtn) { aiSaveCfg(); return }
var gen = event.target.closest ? event.target.closest('[data-gen]') : null
if (gen) {
  event.stopPropagation()
  var gmode = gen.getAttribute('data-gen')
  runGen()
  return
}
var gmTgl = event.target.closest ? event.target.closest('[data-gm-toggle]') : null
if (gmTgl) {
  event.stopPropagation()
  var gmRoot = gmTgl.closest('.uis-gm')
  if (gmRoot) gmRoot.classList.toggle('open')
  return
}
var gmPick = event.target.closest ? event.target.closest('[data-gm]') : null
if (gmPick) {
  event.stopPropagation()
  var gmVal = gmPick.getAttribute('data-gm')
  try { localStorage.setItem('dsh-ui-studio:genmode:v1', gmVal) } catch (e) {}
  var gmBox = gmPick.closest('.uis-gm')
  if (gmBox) {
    Array.prototype.forEach.call(gmBox.querySelectorAll('.uis-gm-o'), function (n) { n.classList.toggle('on', n === gmPick) })