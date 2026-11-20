    function ColorPicker(props) {
      var pick = props.pick
      var st = React.useState(hex2hsv(pick.value))
      var hsv = st[0]
      var setHsv = st[1]
      var hueRef = React.useRef(null)
      function apply(next) {
        setHsv(next)
        pick.onChange(hsv2hex(next.h, next.s, next.v))
      }
      function dragSV(ev) {
        var el = ev.currentTarget
        try { el.setPointerCapture(ev.pointerId) } catch (e) {}
        function move(e2) {
          var r = el.getBoundingClientRect()
          var s = Math.max(0, Math.min(1, (e2.clientX - r.left) / r.width))
          var v = 1 - Math.max(0, Math.min(1, (e2.clientY - r.top) / r.height))
          apply({ h: hsv.h, s: s, v: v })
        }
        function up() { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up) }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerup', up)
        move(ev)
      }
      function dragHue(ev) {
        var el = hueRef.current
        if (!el) return
        try { el.setPointerCapture(ev.pointerId) } catch (e) {}
        function move(e2) {
          var r = el.getBoundingClientRect()
          var hh = Math.max(0, Math.min(1, (e2.clientX - r.left) / r.width)) * 360
          apply({ h: hh, s: hsv.s, v: hsv.v })
        }
        function up() { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up) }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerup', up)
        move(ev)
      }
      var hue = 'hsl(' + Math.round(hsv.h) + ',100%,50%)'
      var hex = hsv2hex(hsv.h, hsv.s, hsv.v)
      return h(
        'div',
        {
          className: 'uis-cpop',
          style: { left: pick.x + 'px', top: pick.y + 'px' },
          onPointerDown: function (ev) { ev.stopPropagation() },
          onClick: function (ev) { ev.stopPropagation() },
        },
        h('div', {
          className: 'sv',
          onPointerDown: dragSV,
          style: { background: 'linear-gradient(to top,#000,rgba(0,0,0,0)),linear-gradient(to right,#fff,' + hue + ')' },
        }, h('i', { style: { left: hsv.s * 100 + '%', top: (1 - hsv.v) * 100 + '%' } })),
        h('div', { className: 'hue', ref: hueRef, onPointerDown: dragHue },
          h('i', { style: { left: hsv.h / 360 * 100 + '%', background: hex } })),
        h('div', { className: 'row' },
          h('div', { className: 'prev', style: { background: hex } }),
          h('input', {
            className: 'uis-hex',
            key: 'hx' + hex,
            defaultValue: hex,
            onBlur: function (ev) {
              var t = ev.target.value.trim().toLowerCase()
              if (!/^#[0-9a-f]{6}$/.test(t)) { ev.target.value = hex; return }
              var n = hex2hsv(t)
              setHsv(n)
              pick.onChange(t)
              if (props.onCommit) props.onCommit(t)
            },
            onKeyDown: function (ev) { if (ev.key === 'Enter') ev.target.blur() },
          }),
        ),
        h('div', { className: 'recent' },
          (props.recent || []).map(function (c, i) {
            return h('i', {
              key: 'r' + i,
              style: { background: c },
              onClick: function (ev) { ev.stopPropagation(); var n = hex2hsv(c); setHsv(n); pick.onChange(c) },
            })
          }),
        ),
      )
    }

    function UiStudioPanel() {
      var tabS = React.useState('comp')
      var tab = tabS[0]
      var setTab = tabS[1]
      var noticeS = React.useState('')
      var notice = noticeS[0]
      var setNotice = noticeS[1]
      var pillS = React.useState(0)
      var pill = pillS[0]
      var setPill = pillS[1]
      var docS = React.useState(function () { return readStore() || initialDoc() })
      var doc = docS[0]
      var setDoc = docS[1]
      var selS = React.useState(null)
      var multiS = React.useState([])
      var marqS = React.useState(null)
      // 进入整体（组）内部编辑：存 group 的 id；null = 没进入
      // 预览模式：只给用户看成品，不显示编辑器装饰、不响应选中/拖动
      var pwS = React.useState(function () { try { var o = JSON.parse(localStorage.getItem('dsh-ui-studio:panelw:v1') || '{}'); return { l: o.l || 240, r: o.r || 300 } } catch (e) { return { l: 240, r: 300 } } })
      var pw = pwS[0]
      var setPw = pwS[1]
      function dragPanel(side, ev) {
        var startX = ev.clientX
        var startW = side === 'l' ? pw.l : pw.r
        var active = false
        function mv(e2) {
          var d = e2.clientX - startX
          if (!active) {
            if (Math.abs(d) < 4) return
            active = true
            document.body.style.userSelect = 'none'
          }
          e2.preventDefault()
          var w = side === 'l' ? Math.round(startW + d) : Math.round(startW - d)
          w = side === 'l' ? Math.max(200, Math.min(340, w)) : Math.max(260, Math.min(440, w))
          setPw(function (p) { var n = Object.assign({}, p); n[side] = w; return n })
        }
        function up() {
          window.removeEventListener('pointermove', mv)
          window.removeEventListener('pointerup', up)
          document.body.style.userSelect = ''
          if (!active) return
          setPw(function (p) { try { localStorage.setItem('dsh-ui-studio:panelw:v1', JSON.stringify(p)) } catch (e) {} return p })
        }
        window.addEventListener('pointermove', mv)
        window.addEventListener('pointerup', up)
      }
      function resetPanel(side) {
        setPw(function (p) { var n = Object.assign({}, p); n[side] = side === 'l' ? 240 : 300; try { localStorage.setItem('dsh-ui-studio:panelw:v1', JSON.stringify(n)) } catch (e) {} return n })
      }
      var pvS = React.useState(false)
      var pvPopS = React.useState(null)
      // 点击触发动效：记录每个元素被点了几次，用来重启动画
      var playS = React.useState({})
      var playKey = playS[0]
      var setPlayKey = playS[1]
      var pv = pvS[0]
      var setPv = pvS[1]
      var pvPop = pvPopS[0]
      var setPvPop = pvPopS[1]
      var grpSelS = React.useState(null)
  var grpSel = grpSelS[0]
  var setGrpSel = grpSelS[1]
  var enterS = React.useState(null)
      var enter = enterS[0]
      var setEnter = enterS[1]
      var sel = selS[0]
      var setSel = selS[1]
      var multi = multiS[0]
      var setMulti = multiS[1]
      var marq = marqS[0]
      var setMarq = marqS[1]
      var marqRef = React.useRef(null)
      var guideS = React.useState(null)
      var guide = guideS[0]
      var setGuide = guideS[1]
      var savedS = React.useState('')
      var saved = savedS[0]
      var setSaved = savedS[1]
      var dirtyS = React.useState(false)
      var dirty = dirtyS[0]
      var setDirty = dirtyS[1]
      var playS = React.useState(true)
      var playing = playS[0]
      var setPlaying = playS[1]
      var prevS = React.useState('base')
      var preview = prevS[0]
      var setPreview = prevS[1]
      var editS = React.useState(null)
      var edit = editS[0]
      var setEdit = editS[1]
      var qS = React.useState('')
      var animQ = qS[0]
      var setAnimQ = qS[1]
      var exS = React.useState({})
      var expanded = exS[0]
      var setExpanded = exS[1]
      var expS = React.useState({ open: false, dir: '', busy: false, msg: '', done: '', total: 0, opts: { preview: true, spec: true, readme: true } })

      var rootRef = React.useRef(null)
      var wrapRef = React.useRef(null)
      var scaleRef = React.useRef(1)
      var docRef = React.useRef(doc)
      var selRef = React.useRef(sel)
      var enterRef = React.useRef(enter)
      enterRef.current = enter
      var multiRef = React.useRef(multi)
      var clipRef = React.useRef(null)
      var menuS = React.useState(null)
      var menu = menuS[0]
      var setMenu = menuS[1]
      var pickS = React.useState(null)
      var pick = pickS[0]
      var setPick = pickS[1]
      var recentS = React.useState(['#2f5fd0', '#7aa2ff', '#00aa66', '#e5533d'])
      var recent = recentS[0]
      var setRecent = recentS[1]
      var dragRef = React.useRef(null)
      var pastRef = React.useRef([])
      var futureRef = React.useRef([])
      var timer = React.useRef(null)
      var softRef = React.useRef(null)

      docRef.current = doc
      selRef.current = sel
      multiRef.current = multi

      function tip(text) {
        setNotice(text)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(function () { setNotice('') }, 2400)
      }

      function snapshot(nextDoc) {
        pastRef.current.push(JSON.stringify(docRef.current))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        setDoc(nextDoc)
        setDirty(true)
      }

      // 切画布 / 新建画布：不进撤销栈（撤销是“元素级”的，跨画布撤销会莫名其妙）
      function setDocSilent(nextDoc) {
        setDoc(nextDoc)
        setDirty(true)
      }

      function revealPageTab() {
        setTimeout(function () {
          var el = document.querySelector('.uis-pagetab.on')
          if (el && el.scrollIntoView) el.scrollIntoView({ inline: 'center', block: 'nearest' })
        }, 60)
      }

      function switchPage(id) {
        if (id === docRef.current.pageId) return
        setSel(null)
        pastRef.current.length = 0
        futureRef.current.length = 0
        setDocSilent(withPage(docRef.current, id))
        revealPageTab()
      }

      function addPage() {
        var cur = syncPages(docRef.current)
        var n = cur.pages.length + 1
        var id = 'p' + n + '-' + Math.random().toString(36).slice(2, 6)
        var page = { id: id, name: '画布 ' + n, w: WA, h: HA, els: [], bg: null, bgImg: null, fx: null }
        var next = Object.assign({}, cur, { pages: cur.pages.concat([page]) })
        setSel(null)
        setDocSilent(withPage(next, id))
        revealPageTab()
        tip('已新建「' + page.name + '」，尺寸 ' + WA + ' × ' + HA)
      }

      // AI 生成专用：把结果直接放进一块新画布。
      // 旧写法是「addPage() + 等 260ms 再追加元素」，用户在这 260ms 里切页就会把元素写进别的画布；
      // 这里一次性组好「新页 + 元素」再切页，不再有竞态。
      function genIntoNewPage(els, W, H, label, fx, bg) {
        var cur = syncPages(docRef.current)
        var list = els || []
        var n = cur.pages.length + 1
        var made = (cur.pages || []).filter(function (p) { return String((p && p.name) || '').indexOf('生成') === 0 }).length + 1
        var id = 'p' + n + '-' + Math.random().toString(36).slice(2, 6)
        var pw = cur.modal ? 900 : (Number(W) || cur.w || WA)
        var ph = cur.modal ? 640 : (Number(H) || cur.h || HA)
        var fxOk = normPageFx(fx)
        var page = { id: id, name: '生成 ' + made, w: pw, h: ph, els: list, bg: normBg(bg), bgImg: null, fx: fxOk }
        var next = Object.assign({}, cur, { pages: cur.pages.concat([page]) })
        setSel(null)
        setEnter(null)
        setMulti([])
        pastRef.current.length = 0
        futureRef.current.length = 0
        setDocSilent(withPage(next, id))
        revealPageTab()
        tip('已新建「' + page.name + '」（' + pw + ' × ' + ph + '）' + (label ? '，' + label : ''))
        return page
      }

      function addModal() {
        var cur = syncPages(docRef.current)
        var n = (cur.pages || []).filter(function (p) { return p.modal }).length + 1
        var id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4)
        var page = { id: id, name: '弹窗 ' + n, w: 360, h: 220, els: [], bg: '#ffffff', bgImg: null, fx: null, modal: true, layGroups: [] }
        var next = Object.assign({}, cur, {
          pageId: id, pageName: page.name, w: page.w, h: page.h, els: [], bg: page.bg,
          bgImg: null, fx: null, auto: null, layGroups: [], modal: true,
          pages: cur.pages.concat([page]),
        })
        setSel(null); setEnter(null); setMulti([])
        setDocSilent(next)
        setDirty(true)
        tip('已新建「' + page.name + '」，放标题 / 说明 / 按钮做一个确认框')
      }

      function backToPage() {
        var list = (syncPages(docRef.current).pages || []).filter(function (p) { return !p.modal })
        if (!list.length) return
        setSel(null); setEnter(null); setMulti([])
        setDocSilent(withPage(docRef.current, list[0].id))
      }

      function renamePage() {
        var cur = docRef.current
        askText('这块画布叫什么？', cur.pageName || '画布', function (name) {
          if (name == null) return
          var clean = String(name).trim().slice(0, 16)
          if (!clean) return
          setDocSilent(syncPages(Object.assign({}, docRef.current, { pageName: clean })))
        })
      }

      function removePage(id) {
        var cur = syncPages(docRef.current)
        if (cur.pages.length <= 1) { tip('至少留一块画布'); return }
        var left = cur.pages.filter(function (p) { return p.id !== id })
        var nextId = cur.pageId === id ? left[0].id : cur.pageId
        // 先把当前页内容写回、再切到留下的那页（withPage 内部会再 sync 一次，所以最后再剔除被删页）
        var switched = withPage(cur, nextId)
        pastRef.current.push(JSON.stringify(docRef.current))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        setSel(null); setEnter(null); setMulti([])
        setDocSilent(Object.assign({}, switched, {
          pages: (switched.pages || []).filter(function (p) { return p.id !== id }),
        }))
        tip('已删除这块画布（Ctrl+Z 可退回）')
      }

      function rawPatch(id, patch) {
        setDoc(function (prev) {
          return Object.assign({}, prev, {
            els: prev.els.map(function (e) { return e.id === id ? Object.assign({}, e, patch) : e }),
          })
        })
        setDirty(true)
      }

      function patchEl(id, patch) {
        pastRef.current.push(JSON.stringify(docRef.current))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        rawPatch(id, patch)
      }

      // —— 折线多边形：顶点增删/重置（拖动在 beginVertex / onMove 里） ——
      function elById(id) {
        var hit = null
        docRef.current.els.forEach(function (e) { if (e.id === id) hit = e })
        return hit
      }

      function setPolyPts(id, pts, note) {
        var el = elById(id)
        if (!el) return
        patchEl(id, { props: Object.assign({}, el.props || {}, { shape: 'poly', pts: pts }) })
        if (note) tip(note)
      }

      function addPolyPoint(id) {
        var el = elById(id || selRef.current)
        if (!el) return
        var pts = polyPoints(el).map(function (pt) { return [pt[0], pt[1]] })
        // 插在最长边的中点，避免新点和已有顶点挤在一起
        var bi = 0
        var bl = -1
        for (var i = 0; i < pts.length; i++) {
          var a = pts[i]
          var b = pts[(i + 1) % pts.length]
          var len = Math.hypot(b[0] - a[0], b[1] - a[1])
          if (len > bl) { bl = len; bi = i }
        }
        var p1 = pts[bi]
        var p2 = pts[(bi + 1) % pts.length]
        pts.splice(bi + 1, 0, [
          Math.round((p1[0] + p2[0]) / 2 * 10) / 10,
          Math.round((p1[1] + p2[1]) / 2 * 10) / 10,
        ])
        setPolyPts(el.id, pts, '已加 1 个顶点（共 ' + pts.length + ' 个），拖圆点可继续调整')
      }

      function resetPolyPoints(id) {
        var el = elById(id || selRef.current)
        if (!el) return
        var props = Object.assign({}, el.props || {}, { shape: 'poly' })
        delete props.pts
        patchEl(el.id, { props: props })
        tip('已变回规则多边形（' + (props.sides || 6) + ' 边）')
      }

      function delPolyPoint(id, index) {
        var el = elById(id)
        if (!el) return
        var pts = polyPoints(el).map(function (pt) { return [pt[0], pt[1]] })
        if (pts.length <= 3) { tip('折线多边形至少保留 3 个顶点'); return }
        pts.splice(index, 1)
        setPolyPts(el.id, pts, '已删除 1 个顶点（共 ' + pts.length + ' 个）')
      }

      function beginVertex(event, index) {
        if (event.button != null && event.button !== 0) return
        event.preventDefault()
        event.stopPropagation()
        var el = elById(selRef.current)
        if (!el) return
        var cv = event.currentTarget.closest ? event.currentTarget.closest('.uis-canvas') : null
        if (!cv) return
        var r = cv.getBoundingClientRect()
        var docNow = docRef.current || {}
        var sc = (docNow.w ? r.width / docNow.w : 1) || 1
        dragRef.current = {
          mode: 'vertex',
          id: el.id,
          index: index,
          origin: JSON.stringify(docNow),
          pushed: false,
          rect: { left: r.left + (el.x || 0) * sc, top: r.top + (el.y || 0) * sc, w: Math.max(1, (el.w || 1) * sc), h: Math.max(1, (el.h || 1) * sc) },
          pts: polyPoints(el).map(function (pt) { return [pt[0], pt[1]] }),
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
      }

      // 自动保存（防抖 600ms）
      React.useEffect(function () {
        if (!dirty) return undefined
        var t = setTimeout(function () {
          try {
            localStorage.setItem(STORE_KEY, JSON.stringify(docRef.current))
            var d = new Date()
            setSaved(('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2))
            setDirty(false)
          } catch (error) {
            tip('保存失败：浏览器存储不可用')
          }
        }, 600)
        return function () { clearTimeout(t) }
      }, [doc, dirty])

      // 缩放自适应
      React.useEffect(function () {
        var box = wrapRef.current
        if (!box || typeof ResizeObserver !== 'function') return undefined
        var ro = new ResizeObserver(function () {
          if (zoomRef.current != null) return
          var w = box.clientWidth - 56
          var hh = box.clientHeight - 56
          var next = Math.min(w / WA, hh / HA, 1)
          if (next > 0.2) {
            var rounded = Math.round(next * 100) / 100
            scaleRef.current = rounded
            box.parentElement && box.parentElement.setAttribute('data-scale', String(rounded))
            setScaleValue(rounded)
          }
        })
        ro.observe(box)
        return function () { ro.disconnect() }
      }, [])
      var panV = React.useState({ x: 0, y: 0 })
      var pan = panV[0]
      var setPan = panV[1]
      var panRef = React.useRef({ x: 0, y: 0 })
      panRef.current = pan
      var zoomV = React.useState(null)
      var zoom = zoomV[0]
      var setZoom = zoomV[1]
      var zoomRef = React.useRef(null)
      zoomRef.current = zoom
      React.useEffect(function () {
        if (zoom == null) {
          var b = wrapRef.current
          if (b) {
            var w = b.clientWidth - 56
            var hh = b.clientHeight - 56
            var n = Math.min(w / WA, hh / HA, 1)
            if (n > 0.2) { scaleRef.current = Math.round(n * 100) / 100; setScaleValue(scaleRef.current) }
          }
          return
        }
        scaleRef.current = zoom
        setScaleValue(zoom)
      }, [zoom])
      React.useEffect(function () {
        var box = wrapRef.current
        if (!box) return undefined
        var onWheel = function (ev) {
          if (!ev.altKey) return
          ev.preventDefault()
          var base = scaleRef.current || 1
          var next = Math.min(3, Math.max(0.2, base * (ev.deltaY < 0 ? 1.08 : 1 / 1.08)))
          next = Math.round(next * 100) / 100
          if (next === base) return
          var boxEl = box.querySelector('.uis-canvasbox')
          if (boxEl) {
            var r = boxEl.getBoundingClientRect()
            var k = 1 - next / base
            setPan({
              x: panRef.current.x + (ev.clientX - r.left) * k,
              y: panRef.current.y + (ev.clientY - r.top) * k,
            })
          }
          setZoom(next)
        }
        box.addEventListener('wheel', onWheel, { passive: false })
        var spaceDown = false
        var drag = null
        var isField = function (t) {
          var n = t && t.tagName ? String(t.tagName).toLowerCase() : ''
          return n === 'input' || n === 'textarea' || (t && t.isContentEditable)
        }
        var onKeyDown = function (ev) {
          if (ev.code === 'Space' && !isField(ev.target)) { spaceDown = true; box.classList.add('space-pan') }
        }
        var onKeyUp = function (ev) {
          if (ev.code === 'Space') { spaceDown = false; if (!pan) box.classList.remove('space-pan') }
        }
        var onDown = function (ev) {
          var mid = ev.button === 1
          if (!(spaceDown || mid)) return
          if (!spaceDown && ev.target && ev.target.closest && ev.target.closest('.uis-el')) return
          ev.preventDefault()
          drag = { x: ev.clientX, y: ev.clientY, ox: panRef.current.x, oy: panRef.current.y }
          box.classList.add('space-pan')
        }
        var onMove = function (ev) {
          if (!drag) return
          setPan({ x: drag.ox + (ev.clientX - drag.x), y: drag.oy + (ev.clientY - drag.y) })
        }
        var onUp = function () {
          if (!drag) return
          drag = null
          if (!spaceDown) box.classList.remove('space-pan')
        }
        var onDbl = function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest('.uis-el')) return
          setZoom(null)
          setPan({ x: 0, y: 0 })
        }
        box.addEventListener('dblclick', onDbl)
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)
        box.addEventListener('pointerdown', onDown)
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        return function () {
          box.removeEventListener('wheel', onWheel)
          window.removeEventListener('keydown', onKeyDown)
          window.removeEventListener('keyup', onKeyUp)
          box.removeEventListener('pointerdown', onDown)
          box.removeEventListener('dblclick', onDbl)
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
        }
      }, [])
      var scaleV = React.useState(0.78)
      var scale = scaleV[0]
      var setScaleValue = scaleV[1]

      function selEl() {
        if (!sel) return null
        for (var i = 0; i < doc.els.length; i++) if (doc.els[i].id === sel) return doc.els[i]
        // 选中的是整体里的成员：合成一个绝对坐标的临时元素，供选箱/右栏/手势统一使用
        var hit = findKid(sel)
        if (hit) {
          var k = hit.kid
          return Object.assign({}, k, {
            x: hit.group.x + k.x,
            y: hit.group.y + k.y,
            isKid: true,
            groupId: hit.group.id,
          })
        }
        return null
      }

      // 在整体的 kids 里找成员，返回 { group, kid, index }
      function findKid(id) {
        if (!id) return null
        var els = (docRef.current && docRef.current.els) || []
        for (var i = 0; i < els.length; i++) {
          var e = els[i]
          if (e.kind === 'group' && e.props && e.props.kids) {
            for (var j = 0; j < e.props.kids.length; j++) {
              if (e.props.kids[j].id === id) return { group: e, kid: e.props.kids[j], index: j }
            }
          }
        }
        return null
      }

      // 改整体里的成员（坐标是相对整体左上角的）
      function rawPatchKid(groupId, kidId, patch) {
        setDoc(function (prev) {
          return Object.assign({}, prev, {
            els: prev.els.map(function (e) {
              if (e.id !== groupId || e.kind !== 'group' || !e.props || !e.props.kids) return e
              return Object.assign({}, e, {
                props: Object.assign({}, e.props, {
                  kids: e.props.kids.map(function (k) { return k.id === kidId ? Object.assign({}, k, patch) : k }),
                }),
              })
            }),
          })
        })
        setDirty(true)
      }

      // 框选：在空白处按下拖出矩形，选中与矩形相交的元素（Shift 追加）
      function onMarqMove(event) {
        var m = marqRef.current
        if (!m) return
        var sc = scaleRef.current || 1
        var x = (event.clientX - m.rect.left) / sc
        var y = (event.clientY - m.rect.top) / sc
        var box = {
          x: Math.round(Math.min(m.x, x)),
          y: Math.round(Math.min(m.y, y)),
          w: Math.round(Math.abs(x - m.x)),
          h: Math.round(Math.abs(y - m.y)),
        }
        m.box = box
        if (box.w > 2 || box.h > 2) m.moved = true
        setMarq(box)
        // 拖动过程中实时高亮命中的元素，松手前就能看出会选中谁
        var hits = []
        docRef.current.els.forEach(function (e) {
          if (e.x < box.x + box.w && e.x + e.w > box.x && e.y < box.y + box.h && e.y + e.h > box.y) hits.push(e.id)
        })
        setMulti(m.shift ? m.baseMulti.concat(hits).filter(function (v, i, a) { return a.indexOf(v) === i }) : hits)
      }

      function onMarqUp() {
        var m = marqRef.current
        marqRef.current = null
        setMarq(null)
        window.removeEventListener('pointermove', onMarqMove)
        window.removeEventListener('pointerup', onMarqUp)
        if (!m || !m.moved || !m.box) return
        var b = m.box
        var hits = []
        docRef.current.els.forEach(function (e) {
          if (e.x < b.x + b.w && e.x + e.w > b.x && e.y < b.y + b.h && e.y + e.h > b.y) hits.push(e.id)
        })
        if (!hits.length) return
        var next = m.shift ? (m.baseMulti || []).concat(hits) : hits
        var seen = {}
        next = next.filter(function (x) {
          if (seen[x]) return false
          seen[x] = 1
          return true
        })
        setMulti(next)
        setSel(next[next.length - 1])
        tip('框选了 ' + next.length + ' 个元素' + (next.length > 1 ? '，可绑定成一个整体' : ''))
      }

      function startMarquee(event) {
        if (pv) return
        var wrap = event.currentTarget
        var cvEl = wrap && wrap.querySelector ? wrap.querySelector('.uis-canvas') : null
        if (!cvEl) return
        var t = event.target
        if (t && t.closest && (t.closest('.uis-el') || t.closest('.uis-edit') || t.closest('.uis-ctag') || t.closest('.uis-marq'))) return
        if (event.button != null && event.button !== 0) return
        var r = cvEl.getBoundingClientRect()
        var sc = scaleRef.current || 1
        marqRef.current = {
          x: (event.clientX - r.left) / sc,
          y: (event.clientY - r.top) / sc,
          rect: r,
          shift: !!event.shiftKey,
          baseMulti: multi.slice(),
          moved: false,
          box: null,
        }
        if (!event.shiftKey) {
          setSel(null)
          setMulti([])
        }
        window.addEventListener('pointermove', onMarqMove)
        window.addEventListener('pointerup', onMarqUp)
      }

      function beginGesture(event, mode, dir) {
        if (event.button != null && event.button !== 0) return
        var target = event.currentTarget
        var id = target.getAttribute('data-el') || (selRef.current || '')
        if (!id) return
        var current = null
        for (var i = 0; i < docRef.current.els.length; i++) {
          if (docRef.current.els[i].id === id) current = docRef.current.els[i]
        }
        // 整体内部成员：允许单独选中、单独拖动/缩放（坐标相对整体）
        if (!current) {
          var kh = findKid(id)
          if (!kh) return
          setSel(id)
          setMulti([])
          dragRef.current = {
            mode: mode || 'move',
            dir: dir || '',
            id: id,
            sx: event.clientX,
            sy: event.clientY,
            box: { x: kh.kid.x, y: kh.kid.y, w: kh.kid.w, h: kh.kid.h },
            origin: JSON.stringify(docRef.current),
            pushed: false,
            kid: { gid: kh.group.id, gw: kh.group.w, gh: kh.group.h },
          }
          event.preventDefault()
          event.stopPropagation()
          try { if (event.currentTarget && event.pointerId != null) event.currentTarget.setPointerCapture(event.pointerId) } catch (errCap) {}
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
          return
        }
        if (!current) return
        setSel(id)
        if ((multiRef.current || []).indexOf(id) < 0) setMulti([])
        // 多选整体拖动：抓的是选中集合里的任意一个 → 整组一起动
        var mIds = null
        var mUnion = null
        var mBoxes = null
        var ml = multiRef.current || []
        if (mode !== 'resize' && ml.length > 1 && ml.indexOf(id) >= 0) {
          mIds = ml.slice()
          var mem = docRef.current.els.filter(function (e) { return mIds.indexOf(e.id) >= 0 })
          if (mem.length > 1) {
            mUnion = boundsOf(mem)
            mBoxes = mem.map(function (e) { return { id: e.id, x: e.x, y: e.y } })
          } else {
            mIds = null
          }
        }
        dragRef.current = {
          mode: mode || 'move',
          dir: dir || '',
          id: id,
          sx: event.clientX,
          sy: event.clientY,
          box: { x: current.x, y: current.y, w: current.w, h: current.h },
          origin: JSON.stringify(docRef.current),
          pushed: false,
          multiIds: mIds,
          union: mUnion,
          multiBoxes: mBoxes,
          kids: current.kind === 'group' && current.props && current.props.kids ? JSON.parse(JSON.stringify(current.props.kids)) : null,
        }
        event.preventDefault()
        event.stopPropagation()
        try { if (event.currentTarget && event.pointerId != null) event.currentTarget.setPointerCapture(event.pointerId) } catch (errCap) {}
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
      }

      function onMove(event) {
        var g = dragRef.current
        if (!g) return
        if (g.mode === 'vertex') {
          if (!g.pushed) {
            pastRef.current.push(g.origin)
            if (pastRef.current.length > 50) pastRef.current.shift()
            futureRef.current.length = 0
            g.pushed = true
          }
          var vx = ((event.clientX - g.rect.left) / (g.rect.w || 1)) * 100
          var vy = ((event.clientY - g.rect.top) / (g.rect.h || 1)) * 100
          vx = Math.round(Math.max(0, Math.min(100, vx)) * 10) / 10
          vy = Math.round(Math.max(0, Math.min(100, vy)) * 10) / 10
          var vArr = g.pts.map(function (pt, i) { return i === g.index ? [vx, vy] : [pt[0], pt[1]] })
          setDoc(function (prev) {
            return Object.assign({}, prev, {
              els: prev.els.map(function (e) {
                return e.id === g.id
                  ? Object.assign({}, e, { props: Object.assign({}, e.props || {}, { shape: 'poly', pts: vArr }) })
                  : e
              }),
            })
          })
          setDirty(true)
          return
        }
        if (!g.pushed) {
          pastRef.current.push(g.origin)
          if (pastRef.current.length > 50) pastRef.current.shift()
          futureRef.current.length = 0
          g.pushed = true
        }
        var sc = scaleRef.current || 1
        var dx = (event.clientX - g.sx) / sc
        var dy = (event.clientY - g.sy) / sc
        var d = docRef.current
        // 整体内部成员：只在整体框内移动/缩放
        if (g.kid) {
          var kb = Object.assign({}, g.box)
          if (g.mode === 'move') {
            kb.x = Math.round(g.box.x + dx)
            kb.y = Math.round(g.box.y + dy)
          } else {
            var kdir = g.dir
            if (kdir.indexOf('e') >= 0) kb.w = Math.max(8, Math.round(g.box.w + dx))
            if (kdir.indexOf('s') >= 0) kb.h = Math.max(8, Math.round(g.box.h + dy))
            if (kdir.indexOf('w') >= 0) {
              var knw = Math.max(8, Math.round(g.box.w - dx))
              kb.x = g.box.x + (g.box.w - knw)
              kb.w = knw
            }
            if (kdir.indexOf('n') >= 0) {
              var knh = Math.max(8, Math.round(g.box.h - dy))
              kb.y = g.box.y + (g.box.h - knh)
              kb.h = knh
            }
          }
          g.wantX = kb.x
          g.wantY = kb.y
          var kOut = 24
          g.out = !!(kb.x < -kOut || kb.y < -kOut || (kb.x + kb.w) > (g.kid.gw + kOut) || (kb.y + kb.h) > (g.kid.gh + kOut))
          kb.x = Math.min(Math.max(0, kb.x), Math.max(0, g.kid.gw - kb.w))
          kb.y = Math.min(Math.max(0, kb.y), Math.max(0, g.kid.gh - kb.h))
          kb.w = Math.min(kb.w, g.kid.gw)
          kb.h = Math.min(kb.h, g.kid.gh)
          rawPatchKid(g.kid.gid, g.id, { x: kb.x, y: kb.y, w: kb.w, h: kb.h })
          setGuide({ v: null, hz: null })
          return
        }
        // 多选整体拖动：以选中集合的外框移动，成员各自按同一 delta 平移
        if (g.multiIds && g.union) {
          var u = g.union
          var nx = Math.round(u.x + dx)
          var ny = Math.round(u.y + dy)
          nx = Math.min(Math.max(0, nx), Math.max(0, d.w - u.w))
          ny = Math.min(Math.max(0, ny), Math.max(0, d.h - u.h))
          var mdx = nx - u.x
          var mdy = ny - u.y
          var mapBox = {}
          g.multiBoxes.forEach(function (b) { mapBox[b.id] = b })
          setDoc(function (prev) {
            return Object.assign({}, prev, {
              els: prev.els.map(function (e) {
                var b = mapBox[e.id]
                if (!b) return e
                return Object.assign({}, e, { x: b.x + mdx, y: b.y + mdy })
              }),
            })
          })
          setDirty(true)
          return
        }
        var others = d.els.filter(function (e) { return e.id !== g.id })
        var box = Object.assign({}, g.box)
        if (g.mode === 'move') {
          box.x = Math.round(g.box.x + dx)
          box.y = Math.round(g.box.y + dy)
          if (event.altKey) {
            setGuide(null) // 按住 Alt 拖动 = 临时关闭吸附，避免元素被拉走
          } else {
            var snapX = snapValues(box.x, box.w, d.w, others, 'x')
            var snapY = snapValues(box.y, box.h, d.h, others, 'y')
            if (snapX.value != null) box.x = snapX.value
            if (snapY.value != null) box.y = snapY.value
            setGuide({ v: snapX.line, hz: snapY.line })
          }
        } else {
          var dir = g.dir
          if (dir.indexOf('e') >= 0) box.w = Math.max(8, Math.round(g.box.w + dx))
          if (dir.indexOf('s') >= 0) box.h = Math.max(8, Math.round(g.box.h + dy))
          if (dir.indexOf('w') >= 0) {
            var nw = Math.max(8, Math.round(g.box.w - dx))
            box.x = g.box.x + (g.box.w - nw)
            box.w = nw
          }
          if (dir.indexOf('n') >= 0) {
            var nh = Math.max(8, Math.round(g.box.h - dy))
            box.y = g.box.y + (g.box.h - nh)
            box.h = nh
          }
          if (event.altKey) {
            setGuide(null)
          } else {
            var sx2 = snapValues(box.x, box.w, d.w, others, 'x')
            var sy2 = snapValues(box.y, box.h, d.h, others, 'y')
            if (g.dir.indexOf('e') < 0 && sx2.value != null) box.x = sx2.value
            if (g.dir.indexOf('s') < 0 && sy2.value != null) box.y = sy2.value
            setGuide({ v: sx2.line, hz: sy2.line })
          }
        }
        if (g.mode === 'move') {
          box.x = Math.min(Math.max(0, box.x), Math.max(0, d.w - box.w))
          box.y = Math.min(Math.max(0, box.y), Math.max(0, d.h - box.h))
        } else {
          box.x = Math.max(0, Math.min(box.x, d.w - 8))
          box.y = Math.max(0, Math.min(box.y, d.h - 8))
          box.w = Math.max(8, Math.min(box.w, d.w - box.x))
          box.h = Math.max(8, Math.min(box.h, d.h - box.y))
        }
        setDoc(function (prev) {
          var cur = null
          prev.els.forEach(function (e) { if (e.id === g.id) cur = e })
          var dxm = cur ? box.x - cur.x : 0
          var dym = cur ? box.y - cur.y : 0
          var isBox = !!(cur && cur.kind === 'container')
          return Object.assign({}, prev, {
            els: prev.els.map(function (e) {
              if (e.id === g.id) {
                var out = Object.assign({}, e, { x: box.x, y: box.y, w: box.w, h: box.h })
                // 整体缩放：成员按比例跟着变（始终以按下时的成员尺寸为基准，避免逐帧累积误差）
                if (e.kind === 'group' && g.mode !== 'move' && g.kids && g.box.w && g.box.h) {
                  var rx = box.w / g.box.w
                  var ry = box.h / g.box.h
                  out.props = Object.assign({}, e.props, {
                    kids: g.kids.map(function (k) {
                      return Object.assign({}, k, {
                        x: Math.round(k.x * rx),
                        y: Math.round(k.y * ry),
                        w: Math.max(4, Math.round(k.w * rx)),
                        h: Math.max(4, Math.round(k.h * ry)),
                      })
                    }),
                  })
                }
                return out
              }
              if (isBox && e.parent === g.id) return Object.assign({}, e, { x: e.x + dxm, y: e.y + dym })
              return e
            }),
          })
        })
        setDirty(true)
      }

      function onUp() {
        var g = dragRef.current
        dragRef.current = null
        setGuide(null)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        if (!g || !g.pushed) return
        if (g.mode === 'vertex') {
          setDirty(true)
          tip('已调整折线多边形的顶点（Ctrl+Z 可退回）')
          return
        }
        if (g.kid) {
          if (g.out) {
            var dc = docRef.current
            var gi = -1
            var gEl = null
            for (var di = 0; di < dc.els.length; di++) {
              if (dc.els[di].id === g.kid.gid) { gi = di; gEl = dc.els[di]; break }
            }
            if (gEl && dc.els[gi].props && dc.els[gi].props.kids) {
              var gx = gEl.x || 0, gy = gEl.y || 0
              var kidList = (dc.els[gi].props.kids || []).slice()
              var kidIndex = -1
              for (var ki = 0; ki < kidList.length; ki++) if (kidList[ki].id === g.id) { kidIndex = ki; break }
              if (kidIndex >= 0) {
                var moved = Object.assign({}, kidList[kidIndex])
                moved.x = Math.min(Math.max(0, Math.round(gx + (g.wantX || 0))), Math.max(0, dc.w - (moved.w || 40)))
                moved.y = Math.min(Math.max(0, Math.round(gy + (g.wantY || 0))), Math.max(0, dc.h - (moved.h || 40)))
                kidList.splice(kidIndex, 1)
                var nextEls = dc.els.map(function (e, ii) {
                  return ii === gi ? Object.assign({}, e, { props: Object.assign({}, e.props, { kids: kidList }) }) : e
                }).concat([moved])
                pushPast(dc)
                setDoc(prev => Object.assign({}, prev, { els: nextEls }))
                setSel(moved.id); setEnter(null)
                setDirty(true)
                tip('已把成员移出整体，成为独立元素（Ctrl+Z 可退回）')
                return
              }
            }
          }
          setDirty(true)
          tip('已移动整体里的成员（Ctrl+Z 可退回）')
          return
        }
        if (g.multiIds) {
          setDirty(true)
          tip('一起移动了 ' + g.multiIds.length + ' 个元素（一次撤销可回原位）')
          return
        }
        var d = docRef.current
        var moved = null
        d.els.forEach(function (e) { if (e.id === g.id) moved = e })
        if (!moved) return
        if (moved.kind === 'group') {
          setDirty(true)
          return
        }
        if (moved.kind === 'container') {
          var laid = layoutIn(d.els, moved.id)
          setDoc(Object.assign({}, d, { els: laid }))
          return
        }
        if (g.mode !== 'move') return
        // 拖到容器上方不再自动「收养」：避免元素被容器排版规则拉走（用户反馈的形状乱跑）。
        // 想放进容器请在「图层」里把元素拖到容器行上，或用容器自己的排版按钮。
        var wasIn = moved.parent || null
        if (wasIn) {
          var nextL = d.els.map(function (e) {
            return e.id === moved.id ? Object.assign({}, e, { parent: null }) : e
          })
          nextL = layoutIn(nextL, wasIn)
          setDoc(Object.assign({}, d, { els: nextL }))
        } else {
          setDoc(Object.assign({}, d, {}))
        }
        setDirty(true)
        if (host && wasIn !== host.id) tip('已收入容器「' + (host.name || '容器') + '」，按容器排版排列')
        else if (!host && wasIn) tip('已移出容器，恢复自由摆放')
      }

      // 吸附：元素边/中心、画布边/中线；阈值 6px（画布坐标）
      function snapValues(pos, size, total, others, axis) {
        var TH = 6
        var candidates = []
        function add(target, kind) { candidates.push({ at: Math.round(target), kind: kind }) }
        add(0, 'start')
        add(Math.round(total / 2), 'center')
        add(Math.round(total - size), 'end')
        others.forEach(function (o) {
          var p = axis === 'x' ? o.x : o.y
          var s = axis === 'x' ? o.w : o.h
          add(p, 'elem')
          add(p + s, 'elem')
        })
        var best = null
        candidates.forEach(function (c) {
          if (Math.abs(c.at - pos) <= TH && (!best || Math.abs(c.at - pos) < Math.abs(best.at - pos))) best = c
        })
        if (!best) return { value: null, line: null }
        var line
        if (best.kind === 'center') line = best.at
        else if (best.at === 0) line = 0
        else if (best.at === Math.round(total - size)) line = total
        else line = best.at
        return { value: best.at, line: line }
      }

      // 删除 / 方向键 / 撤销
      React.useEffect(function () {
        function onKey(event) {
          var root = rootRef.current
          if (!root || root.offsetParent === null) return
          var t = event.target
          if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
          var meta = event.ctrlKey || event.metaKey
          if (meta && event.key.toLowerCase() === 'z') {
            event.preventDefault()
            if (event.shiftKey) redo()
            else undo()
            return
          }
          if (meta && event.key.toLowerCase() === 'y') {
            event.preventDefault()
            redo()
            return
          }
          if (meta && (event.key === ']' || event.key === '[')) {
            event.preventDefault()
            if (event.shiftKey) orderSelected(event.key === ']')
            else stepLayer(event.key === ']' ? 1 : -1)
            return
          }
          if (meta && event.key.toLowerCase() === 'c') { event.preventDefault(); copySelected(); return }
          if (meta && event.key.toLowerCase() === 'x') { event.preventDefault(); cutSelected(); return }
          if (meta && event.key.toLowerCase() === 'v') { event.preventDefault(); pasteClip(); return }
          if (meta && event.key.toLowerCase() === 'j') { event.preventDefault(); if (copySelected(true)) pasteClip(); return }
          if (meta && event.key.toLowerCase() === 'a') {
            event.preventDefault()
            setMulti(docRef.current.els.map(function (e) { return e.id }))
            setSel(null)
            tip('已全选 ' + docRef.current.els.length + ' 个元素')
            return
          }
          if (meta && event.key.toLowerCase() === 'd') { event.preventDefault(); setSel(null); setMulti([]); return }
          if (meta && event.key.toLowerCase() === 'g') {
            event.preventDefault()
            if (event.shiftKey) { if (selRef.current) unbindGroup(selRef.current) }
            else bindSelection()
            return
          }
          if (event.key === 'Escape') {
            if (pick) { setPick(null); return }
          if (exp && exp.open) { setExp(function (p) { return Object.assign({}, p, { open: false }) }); return }
          if (pvPop) { closeExpand(); return }
            if (pv) { togglePv(); return }
            setMenu(null)
            setMulti([])
            // 在整体内部时，Esc 先退出内部编辑，回到选中整体
            if (enterRef.current) {
              var gid0 = enterRef.current
              setEnter(null)
              setSel(gid0)
            }
            return
          }
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault()
            var sid0 = selRef.current
            if (sid0) openMenuAt(sid0)
            return
          }
          if (!selRef.current) return
          if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            removeSelected()
            return
          }
          var step = event.shiftKey ? 10 : 1
          var map = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
          var delta = map[event.key]
          if (delta) {
            event.preventDefault()
            var id = selRef.current
            var current = null
            docRef.current.els.forEach(function (e) { if (e.id === id) current = e })
            if (!current) return
            rawPatch(id, {
              x: Math.min(Math.max(0, current.x + delta[0]), docRef.current.w - current.w),
              y: Math.min(Math.max(0, current.y + delta[1]), docRef.current.h - current.h),
            })
          }
        }
        window.addEventListener('keydown', onKey)
        return function () { window.removeEventListener('keydown', onKey) }
      })

      function undo() {
        if (!pastRef.current.length) { tip('没有可撤销的操作了'); return }
        var prev = pastRef.current.pop()
        futureRef.current.push(JSON.stringify(docRef.current))
        setDoc(JSON.parse(prev))
        setDirty(true)
      }

      function redo() {
        if (!futureRef.current.length) { tip('没有可重做的操作了'); return }
        var next = futureRef.current.pop()
        pastRef.current.push(JSON.stringify(docRef.current))
        setDoc(JSON.parse(next))
        setDirty(true)
      }

      // 层级上下移一层（Ctrl+] 上移 / Ctrl+[ 下移）
      function stepLayer(delta) {
        var id = selRef.current
        if (!id) { tip('先选中一个元素'); return }
        var d = docRef.current
        var idx = -1
        d.els.forEach(function (e, i) { if (e.id === id) idx = i })
        if (idx < 0) { tip('整体内部元素不能单独调层级'); return }
        if (d.els[idx].kind === 'group') { tip('整体不能调层级（先解绑）'); return }
        var to = Math.min(d.els.length - 1, Math.max(0, idx + delta))
        if (to === idx) { tip(delta > 0 ? '已经在最上层' : '已经在最下层'); return }
        pastRef.current.push(JSON.stringify(d))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        var arr = d.els.slice()
        var item = arr.splice(idx, 1)[0]
        arr.splice(to, 0, item)
        setDoc(Object.assign({}, d, { els: arr }))
        setDirty(true)
        tip(delta > 0 ? '上移一层' : '下移一层')
      }

      // 多选：Shift+点击加入/移出；绑定后变成一个整体元素
      function toggleMulti(id) {
        setMulti(function (list) {
          var i = list.indexOf(id)
          var next = i >= 0 ? list.filter(function (x) { return x !== id }) : list.concat([id])
          return next
        })
        setSel(id)
      }

      // Shift+点击 = 加入多选（只加不减）；Ctrl/Cmd+点击 = 从多选里移除
      function addToMulti(id) {
        setMulti(function (list) {
          var next = list.slice()
          var cur = selRef.current
          if (cur && cur !== id && next.indexOf(cur) < 0) next.push(cur)
          if (next.indexOf(id) < 0) next.push(id)
          return next
        })
        setSel(id)
      }
      function removeFromMulti(id) {
        setMulti(function (list) { return list.filter(function (x) { return x !== id }) })
        setSel(function (cur) { return cur === id ? null : cur })
      }

      function pushPast(d) {
        pastRef.current.push(JSON.stringify(d))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
      }

      function saveAsCat() {