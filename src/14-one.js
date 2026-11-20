    return n.getAttribute('data-lay-el')
  })
  if (!ids.length) {
    var one = document.querySelector('.uis-lrow.on[data-lay-el]')
    if (one) ids = [one.getAttribute('data-lay-el')]
  }
  if (!ids.length) { ids = [] }
  var gid = 'g_' + Date.now().toString(36)
  var gs0 = docRef.current.layGroups || []
  layerMutate(
    function (els) { return els.map(function (e) { return ids.indexOf(e.id) < 0 ? e : Object.assign({}, e, { layParent: gid }) }) },
    function (gs) { return gs.concat([{ id: gid, name: '组 ' + (gs.length + 1), parent: null, open: true }]) },
  )
  tip('已新建组（' + ids.length + ' 个元素）；点名字可改名，双击组行全选成员')
}

function layGroupToggle(gid) {
  layerMutate(null, function (gs) {
    return gs.map(function (g) { return g.id === gid ? Object.assign({}, g, { open: g.open === false }) : g })
  })
}

function layGroupDelete(gid) {
  var d = docRef.current
  var kids = d.els.filter(function (e) { return e.layParent === gid })
  layerMutate(
    function (els) { return els.map(function (e) { return e.layParent === gid ? Object.assign({}, e, { layParent: null }) : e }) },
    function (gs) {
      return gs.filter(function (g) { return g.id !== gid }).map(function (g) { return g.parent === gid ? Object.assign({}, g, { parent: null }) : g })
    },
  )
  tip('已删除组，' + kids.length + ' 个元素已释放回图层列表（元素本身没删）')
}

function layGroupRename(gid) {
  var g = (docRef.current.layGroups || []).filter(function (x) { return x.id === gid })[0]
  if (!g) return
  askText('组名', g.name, function (name) {
    if (name == null) return
    var nm = String(name).trim().slice(0, 20)
    if (!nm) return
    layerMutate(null, function (gs) { return gs.map(function (x) { return x.id === gid ? Object.assign({}, x, { name: nm }) : x }) })
    tip('组名已改为「' + nm + '」')
  })
}

function layDetach(ids) {
  layerMutate(function (els) { return els.map(function (e) { return ids.indexOf(e.id) < 0 ? e : Object.assign({}, e, { layParent: null }) }) })
  tip('已把 ' + ids.length + ' 个元素移出组')
}

function layGroupSelect(gid) {
  var ids = docRef.current.els.filter(function (e) { return e.layParent === gid }).map(function (e) { return e.id })
  if (!ids.length) { tip('这个组里还没有元素：把图层行拖到组上就能放进去'); return }
  setMulti(ids)
  setSel(ids[0])
  tip('已选中组内 ' + ids.length + ' 个元素（点右边三角只负责展开/收缩）')
}

function layerPutIn(ids, gid) {
  layerMutate(function (els) {
    return els.map(function (e) { return ids.indexOf(e.id) < 0 ? e : Object.assign({}, e, { layParent: gid }) })
  })
  tip('已放入组')
}

function layerMoveGroupTo(gid, target) {
  if (gid === target) return
  layerMutate(null, function (gs) {
    return gs.map(function (g) { return g.id === gid ? Object.assign({}, g, { parent: target }) : g })
  })
  tip('已把组放进另一个组')
}

function layerReorder(ids, targetId, above) {
  layerMutate(function (els) {
    var moving = els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
    var rest = els.filter(function (e) { return ids.indexOf(e.id) < 0 })
    var ti = -1
    rest.forEach(function (e, i) { if (e.id === targetId) ti = i })
    if (ti < 0) return els
    var tp = rest[ti].layParent || null
    moving = moving.map(function (e) { return (e.layParent || null) === tp ? e : Object.assign({}, e, { layParent: tp }) })
    var at = above ? ti + 1 : ti
    return rest.slice(0, at).concat(moving, rest.slice(at))
  })
  tip('已调整图层顺序')
}

function layerBind(aId, bId) {
  var d = docRef.current
  var a = null
  var b = null
  ;(d.els || []).forEach(function (e) { if (e.id === aId) a = e; if (e.id === bId) b = e })
  if (!a || !b || a.id === b.id) return
  if (a.kind === 'group' || b.kind === 'group') { tip('整体里的成员不能再绑定；先解绑再操作'); return }
  if (a.kind === 'container' || b.kind === 'container') { tip('容器不适合绑定成整体，请拖动它的位置'); return }
  var x = Math.min(a.x, b.x)
  var y = Math.min(a.y, b.y)
  var w = Math.max(a.x + a.w, b.x + b.w) - x
  var h = Math.max(a.y + a.h, b.y + b.h) - y
  var kids = [a, b].map(function (e) {
    return Object.assign({}, e, { x: Math.round(e.x - x), y: Math.round(e.y - y), layParent: null })
  })
  var grp = {
    id: 'el-' + Date.now().toString(36),
    kind: 'group',
    name: '整体',
    x: x,
    y: y,
    w: w,
    h: h,
    style: { fillMode: 'none' },
    props: { kids: kids },
  }
  layerMutate(function (els) {
    return els.filter(function (e) { return e.id !== aId && e.id !== bId }).concat([grp])
  })
  tip('拖到元素上＝绑定：两个元素已合成一个整体（图层面板可解绑）')
}

function onLayerDragStart(event) {
  var grow = event.target.closest ? event.target.closest('[data-lay-grp]') : null
  var row = event.target.closest ? event.target.closest('[data-lay-el]') : null
  var payload = null
  if (grow) payload = { group: grow.getAttribute('data-lay-grp') }
  else if (row) {
    var id0 = row.getAttribute('data-lay-el')
    var msel = Array.prototype.map.call(document.querySelectorAll('.uis-lrow.msel[data-lay-el]'), function (n) {
      return n.getAttribute('data-lay-el')
    })
    payload = { els: msel.length > 1 && msel.indexOf(id0) >= 0 ? msel : [id0] }
  } else return
  try { event.dataTransfer.setData('text/plain', JSON.stringify(payload)) } catch (e) {}
  event.dataTransfer.effectAllowed = 'move'
}

function onLayerDragOver(event) {
  var row = event.target.closest ? event.target.closest('[data-lay-el],[data-lay-grp],[data-lay-page]') : null
  if (!row) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
}

function onLayerDrop(event) {
  var row = event.target.closest ? event.target.closest('[data-lay-el]') : null
  var grow = event.target.closest ? event.target.closest('[data-lay-grp]') : null
  var page = event.target.closest ? event.target.closest('[data-lay-page]') : null
  if (!row && !grow && !page) {
    if (event.target.closest && event.target.closest('.uis-lscroll')) {
      var raw0 = ''
      try { raw0 = event.dataTransfer.getData('text/plain') } catch (e2) {}
      var p0 = null
      try { p0 = JSON.parse(raw0) } catch (e3) { p0 = null }
      event.preventDefault()
      if (p0 && p0.els && p0.els.length) layDetach(p0.els)
      return
    }
    return
  }
  event.preventDefault()
  var raw = ''
  try { raw = event.dataTransfer.getData('text/plain') } catch (e) {}
  if (!raw) return
  var payload = null
  try { payload = JSON.parse(raw) } catch (e) { payload = { els: [raw] } }
  if (grow) {
    var gid = grow.getAttribute('data-lay-grp')
    if (payload.group) layerMoveGroupTo(payload.group, gid)
    else if (payload.els && payload.els.length) layerPutIn(payload.els, gid)
    return
  }
  if (row && row.getAttribute('data-lay-page') === docRef.current.pageId) {
    var tgt = row.getAttribute('data-lay-el')
    var rect = row.getBoundingClientRect()
    var mid = rect.top + rect.height / 2
    var nearMid = Math.abs(event.clientY - mid) < rect.height * 0.22
    if (payload.els && payload.els.length === 1 && payload.els[0] !== tgt && nearMid) {
      layerBind(payload.els[0], tgt)
      return
    }
    var above = event.clientY < mid
    if (payload.group) {
      var ids2 = (docRef.current.els || []).filter(function (e) { return e.layParent === payload.group }).map(function (e) { return e.id })
      if (ids2.length) layerReorder(ids2, tgt, above)
      return
    }
    if (payload.els) layerReorder(payload.els, tgt, above)
    return
  }
  if (page) {
    var pid2 = page.getAttribute('data-lay-page')
    if (pid2 && pid2 !== docRef.current.pageId && payload.els && payload.els[0]) moveElToPage(payload.els[0], pid2)
  }
}


// 同页拖拽排序 = 调图层顺序（数组越靠后越在上层）
function moveLayer(srcId, targetId) {
  if (!srcId || !targetId || srcId === targetId) return
  var d = docRef.current
  var from = -1
  var to = -1
  d.els.forEach(function (e, i) {
    if (e.id === srcId) from = i
    if (e.id === targetId) to = i
  })
  if (from < 0 || to < 0) return
  if (d.els[from].kind === 'group') { tip('整体不能调层级（先解绑）'); return }
  pastRef.current.push(JSON.stringify(d))
  if (pastRef.current.length > 50) pastRef.current.shift()
  futureRef.current.length = 0
  var arr = d.els.slice()
  var item = arr.splice(from, 1)[0]
  arr.splice(to, 0, item)
  setDoc(Object.assign({}, d, { els: arr }))
  setDirty(true)
  tip('已调整图层顺序')
}

// 双击图层行改名
function onLayerDblClick(event) {
  var row = event.target.closest ? event.target.closest('[data-lay-ren]') : null
  if (!row) return
  event.stopPropagation()
  var id = row.getAttribute('data-lay-ren')
  var gid0 = row.getAttribute('data-lay-grp')
  if (gid0) {
    if (!(event.target.closest && event.target.closest('.uis-lname'))) { layGroupSelect(gid0); return }
    var g0 = (docRef.current.layGroups || []).filter(function (g) { return g.id === gid0 })[0]
    if (!g0) return
    if (!(event.target.closest && event.target.closest('.uis-lgname'))) {
      layGroupSelect(gid0)
      return
    }
    askText('组名（双击改名）', g0.name || '组', function (gn) {
      if (gn == null) return
      var gname = String(gn).trim().slice(0, 24)
      if (!gname) return
      layerMutate(null, function (gs) {
        return gs.map(function (g) { return g.id === gid0 ? Object.assign({}, g, { name: gname }) : g })
      })
      tip('组名已改为「' + gname + '」')
    })
    return
  }
  var cur = null
  ;(docRef.current.els || []).forEach(function (e) { if (e.id === id) cur = e })
  if (!cur) {
    ;(docRef.current.els || []).forEach(function (e) {
      if (e.kind === 'group' && e.props && e.props.kids) {
        e.props.kids.forEach(function (k) { if (k.id === id) cur = k })
      }
    })
  }
  if (!cur) return
  askText('图层名称（双击改名）', cur.name || '元素', function (nmRaw) {
  if (nmRaw == null) return
  var nm = String(nmRaw).trim().slice(0, 24)
  if (!nm) return
  var host = null
  ;(docRef.current.els || []).forEach(function (e) {
    if (e.id === id) host = e
    if (e.kind === 'group' && e.props && e.props.kids && e.props.kids.some(function (k) { return k.id === id })) host = e
  })
  if (host && host.id !== id) {
    pastRef.current.push(JSON.stringify(docRef.current))
    setDoc(function (prev) {
      return Object.assign({}, prev, {
        els: prev.els.map(function (e) {
          if (e.id !== host.id || !e.props || !e.props.kids) return e
          return Object.assign({}, e, {
            props: Object.assign({}, e.props, {
              kids: e.props.kids.map(function (k) { return k.id === id ? Object.assign({}, k, { name: nm }) : k }),
            }),
          })
        }),
      })
    })
    setDirty(true)
  } else {
    patchEl(id, { name: nm })
  }
  tip('已改名为「' + nm + '」')
  })
}

function onLeftInput(event) {
        var t = event.target
        if (t && t.getAttribute && t.getAttribute('data-animq') != null) setAnimQ(t.value)
        var aiKey = t && t.getAttribute ? t.getAttribute('data-ai') : null
        if (aiKey === 'url' || aiKey === 'model' || aiKey === 'key') AI_DRAFT[aiKey] = t.value
      }

      function applyAnim(id) {
        var el = selEl()
        if (!el) { tip('先在画布上选中一个元素，再点动效'); return }
        var an = ANIM_MAP[id]
        var cus = (docRef.current.anims || []).filter(function (c) { return c.id === id })[0]
        if (!an && !cus) return
        var dur = an ? an.dur : cus.dur
        var animated = docRef.current.els.filter(function (x) { return x.style && x.style.anim }).length
        var style = Object.assign({}, el.style || {}, { anim: id, animDur: dur, animDelay: 0 })
        if (cus) { style.animBase = cus.base; style.animEase = cus.ease || 'ease' }
        patchEl(el.id, { style: style })
        var rec = [id].concat((docRef.current.recentAnims || []).filter(function (x) { return x !== id })).slice(0, 10)
        docPatch({ recentAnims: rec })
        tip('已应用「' + (an ? an.name : cus.name) + '」到 ' + el.name)
        // FR-8e 软提醒：只提醒、不阻止（放在应用提示之后，免得被覆盖）
        if (animated >= 8) setTimeout(function () { tip('这一页已有 ' + animated + ' 个元素带动效，再多容易互相抢注意力；加也可以，随时能移除') }, 700)
      }

      // 点击触发动效：把计数器 +1，元素 key 变化 → 动画从头播
      function playAnim(id) {
        setPlayKey(function (prev) {
          var next = Object.assign({}, prev)
          next[id] = (next[id] || 0) + 1
          return next
        })
      }

      function removeAnim() {
        var el = selEl()
        if (!el) return
        var style = Object.assign({}, el.style || {})
        delete style.anim
        delete style.animBase
        delete style.animDur
        patchEl(el.id, { style: style })
        tip('已移除动效')
      }

      function newAnim() {
        askText('基于哪个内置动效？（可填 id，例如 fadeUp / zoomIn / pulse）', 'fadeUp', function (baseRaw) {
          if (baseRaw == null) return
          var base = String(baseRaw).trim()
          if (!ANIM_MAP[base]) { tip('没有这个动效 id，可填 fadeUp / zoomIn / pulse / float'); return }
          askText('给这个动效起个名字（≤12 字）', ANIM_MAP[base].name + '·自定义', function (nameRaw) {
            if (nameRaw == null) return
            var name = String(nameRaw).trim().slice(0, 12)
            if (!name) return
            askText('时长（毫秒，100–4000）', String(ANIM_MAP[base].dur), function (durS) {
              if (durS == null) return
              var dur = Math.max(100, Math.min(4000, parseInt(durS, 10) || ANIM_MAP[base].dur))
              var c = { id: 'c_' + Date.now().toString(36), name: name, base: base, dur: dur, ease: 'ease' }
              docPatch({ anims: (docRef.current.anims || []).concat([c]) })
              setTab('mine')
              tip('已存进「我的动效」：' + c.name)
            })
          })
        })
      }

      function importAnims() {
        var inp = document.createElement('input')
        inp.type = 'file'
        inp.accept = '.json,application/json'
        inp.setAttribute('data-uis-anim', '1')
        inp.style.display = 'none'
        document.body.appendChild(inp)
        inp.addEventListener('change', function () {
          var f = inp.files && inp.files[0]
          if (!f) { inp.remove(); return }
          var rd = new FileReader()
          rd.onload = function () {
            try {
              var j = JSON.parse(String(rd.result || '{}'))
              var list = (j.anims || j || []).filter(function (c) {
                return c && c.id && c.base && ANIM_MAP[c.base]
              })
              if (!list.length) { tip('动效包里没有可用的自定义动效'); return }
              var have = {}
              ;(docRef.current.anims || []).forEach(function (c) { have[c.id] = 1 })
              var add = list.filter(function (c) { return !have[c.id] })
              docPatch({ anims: (docRef.current.anims || []).concat(add) })
              tip('导入 ' + add.length + ' 个动效')
            } catch (e) {
              tip('导入失败：不是合法的动效包')
            }
          }
          rd.readAsText(f)
          inp.remove()
        })
        inp.click()
      }

      function exportAnims() {
        var list = docRef.current.anims || []
        if (!list.length) { tip('还没有自定义动效可导出'); return }
        var blob = new Blob([JSON.stringify({ app: 'dsh-ui-studio', version: 1, anims: list }, null, 2)], { type: 'application/json' })
        var a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = '动效包-' + list.length + '.json'
        document.body.appendChild(a)
        a.click()
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove() }, 400)
        tip('已导出 ' + list.length + ' 个动效')
      }

      var exp = expS[0]
      var setExp = expS[1]

      // ── 预览模式（成品视角）──────────────────────────────
      function togglePv() {
        var on = !pv
        setPv(on)
        setMenu(null)
        setMarq(null)
        setMulti([])
        setSel(null)
        setEnter(null)
        if (on) {
          setPlaying(true)
          tip('预览模式：只显示成品，点带跳转的按钮可直达；按 Esc 或点右上「退出预览」回来')
        }
      }

      // 预览里点元素：只执行它绑定的「点击跳转」，不做选中/拖动
      function expandPageOf(e) {
        var ex = e && e.expand
        if (!ex || !ex.page) return null
        var ps = (docRef.current.pages || []).filter(function (p) { return p.id === ex.page })
        return ps.length ? ps[0] : null
      }

      function openExpand(e) {
        var pg = expandPageOf(e)
        if (!pg) return false
        var node = document.querySelector('[data-el="' + e.id + '"]')
        var r = node ? node.getBoundingClientRect() : null
        setPvPop({
          page: pg,
          mode: (e.expand && e.expand.mode) || 'dropdown',
          mask: !(e.expand && e.expand.mask === false),
          animIn: (e.expand && e.expand.animIn) || '',
          animOut: (e.expand && e.expand.animOut) || '',
          owner: e.id,
          r: r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null,
        })
        return true
      }

      function animName(id) {
        var a = ANIMS.filter(function (x) { return x[0] === id })[0]
        return a ? { name: 'uis-' + id, dur: a[3] } : null
      }

      function popStyle(p) {
        var pg = p.page || { w: 240, h: 280 }
        var s = { width: pg.w + 'px', height: pg.h + 'px', background: pg.bg || '#ffffff' }
        if (p.mode === 'drawer') {
          s.right = '0px'
          s.top = '0px'
          s.height = '100vh'
        } else if (p.mode === 'sheet') {
          s.left = '50%'
          s.top = '50%'
          s.transform = 'translate(-50%,-50%)'
        } else if (p.r) {
          var left = Math.min(Math.round(p.r.left), Math.max(8, window.innerWidth - pg.w - 8))
          var top = Math.round(p.r.bottom + 6)
          if (top + pg.h > window.innerHeight - 8) top = Math.max(8, Math.round(p.r.top - pg.h - 6))
          s.left = left + 'px'
          s.top = top + 'px'
        }
        var ai = !p.closing && animName(p.animIn)
        var ao = p.closing && animName(p.animOut)
        var an = ai || ao
        if (an) {
          s.animationName = an.name
          s.animationDuration = an.dur + 'ms'
          s.animationFillMode = 'both'
          if (ao) s.animationDirection = 'reverse'
        }
        return s
      }

      function closeExpand() {
        var cur = pvPop
        if (!cur) { setPvPop(null); return }
        var ao = animName(cur.animOut)
        if (ao) {
          setPvPop(Object.assign({}, cur, { closing: true }))
          setTimeout(function () { setPvPop(null) }, Math.min(900, ao.dur))
        } else {
          setPvPop(null)
        }
      }
      function previewAct(e) {
        if (pvPop && pvPop.owner === e.id) { closeExpand(); return }
        if (openExpand(e)) return
        var lk = (e.style || {}).link
        if (!lk || lk.mode === 'none' || !lk.mode) {
          tip('预览模式：这是成品视角，不能编辑。右上「退出预览」回去改')
          return
        }
        if (lk.mode === 'page') {
          if (!lk.page) { tip('这个按钮还没选目标画布'); return }
          switchPage(lk.page)
          tip('已切到「' + ((docRef.current.pages.filter(function (p) { return p.id === lk.page })[0] || {}).name || '目标画布') + '」')
          return
        }
        if (lk.mode === 'url') {
          if (!lk.url) { tip('这个按钮还没填网址'); return }
          try { window.open(lk.url, lk.blank ? '_blank' : '_self') } catch (err) { tip('打开网址失败：' + (err && err.message)) }
          return
        }
        if (lk.mode === 'scroll') {
          var tid = lk.el
          var t = tid ? docRef.current.els.filter(function (x) { return x.id === tid })[0] : null
          if (!t) { tip('滚动目标丢了，请重新选'); return }
          var wrap = document.querySelector('.uis-canvaswrap')
          if (wrap) wrap.scrollTo({ top: Math.max(0, t.y * scaleRef.current - 40), behavior: 'smooth' })
          tip('成品里会滚动到「' + (t.name || '目标元素') + '」')
          return
        }
      }

      function autoSubFolder() {
        var d = new Date()
        function p2(n) { return (n < 10 ? '0' : '') + n }
        return 'UI导出-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes())
      }

      function pickExportDir() {
        tip('正在打开系统文件夹选择…')
        fetch('/dsh-ui-studio/pick-folder', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ dir: exp.dir || '' }),
        })
          .then(function (r) { return r.json() })
          .then(function (j) {
            if (j && j.ok && j.dir) {
              setExp(function (prev) { return Object.assign({}, prev, { dir: j.dir }) })
              tip('导出目录已改为 ' + j.dir)
              return
            }
            if (j && j.code === 'cancelled') return
            if (j && j.code === 'no-native-dialog') {
              tip('这个环境拿不到系统对话框，请直接在上面的输入框里填完整路径', 5000)
              return
            }
            tip('选择目录失败：' + ((j && j.message) || '未知原因'), 5000)
          })
          .catch(function (err) { tip('选择目录失败：' + String((err && err.message) || err), 5000) })
      }

      function openExport() {
        var __mem = ''
        try { __mem = localStorage.getItem('dsh-ui-studio:expdir:v1') || '' } catch (e) {}
        setExp(function (prev) { return Object.assign({}, prev, { open: true, dir: prev.dir || __mem || '', sub: autoSubFolder(), busy: false, msg: '', done: '', total: 0 }) })
        fetch('/dsh-ui-studio/export/info')
          .then(function (r) { return r.json() })
          .then(function (j) {
            if (j && j.ok) setExp(function (prev) { return Object.assign({}, prev, { dir: prev.dir || j.dir }) })
          })
          .catch(function () { /* 宿主没回就手填目录 */ })
      }

      function runExport() {
        if (exp.busy) return
        setExp(function (prev) { return Object.assign({}, prev, { busy: true, msg: '正在打包…', done: '', total: 0 }) })
        var base = syncPages(docRef.current)
        var keepId = base.pageId
        var shots = []
        var chain = Promise.resolve()
        base.pages.forEach(function (p) {
          chain = chain
            .then(function () {
              setDocSilent(withPage(base, p.id))
              return new Promise(function (res) { setTimeout(res, 80) })
            })
            .then(function () {
              return new Promise(function (res) {
                requestAnimationFrame(function () { requestAnimationFrame(res) })
              })
            })
            .then(function () {
              var tmp = withPage(base, p.id)
              shots.push({
                page: p,
                markup: canvasMarkup(tmp, tmp.bgImg && tmp.bgImg.src ? tmp.bgImg.src : ''),
              })
            })
        })
        chain
          .then(function () {
            setDocSilent(withPage(base, keepId))
            return new Promise(function (res) { setTimeout(res, 80) })
          })
          .then(function () { return buildPackage(base, shots, exp.opts) })
          .then(function (files) {
            try {
              var __mb = 0
              files.forEach(function (f) { __mb += (f.text ? f.text.length : 0) + (f.base64 ? Math.round(f.base64.length * 0.75) : 0) })
              __mb = __mb / 1048576
              if (__mb > 15) tip('导出包约 ' + __mb.toFixed(1) + 'MB，超过建议的 15MB：可把背景图/大图改成小图，或减少内联粒子', 6000)
              window.__sizeWarn = __mb
            } catch (e) {}
            var __base = String(exp.dir || '').replace(/[\\/]+$/, '')
            var __sub = exp.sub || autoSubFolder()
            var __target = __base + '/' + __sub
            window.__exportTarget = __target
            return fetch('/dsh-ui-studio/export', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ dir: __target, files: files }),
            })
          })
          .then(function (r) { return r.json() })
          .then(function (j) {
            if (!j || !j.ok) throw new Error((j && j.message) || '宿主返回失败')
            var total = (j.files || []).reduce(function (a, f) { return a + (f.bytes || 0) }, 0)
            var size = total >= 1048576 ? (total / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(total / 1024)) + ' KB'
            try { if (exp.dir) localStorage.setItem('dsh-ui-studio:expdir:v1', exp.dir) } catch (e) {}
            setExp(function (prev) {
              return Object.assign({}, prev, { busy: false, msg: '导出成功：' + j.dir + '（' + j.files.length + ' 个文件 · ' + size + ' · ' + base.pages.length + ' 块画布）', done: j.dir, total: total })
            })
          })
          .catch(function (err) {
            setExp(function (prev) { return Object.assign({}, prev, { busy: false, msg: '导出失败：' + String((err && err.message) || err) }) })
          })
      }
      var selected = selEl()
      // 折线多边形：选中时在画布上显示可拖顶点（顶点 + 每条边的中点“加点”圆点）
      var polyHandles = null
      if (selected && selected.kind === 'shape' && selected.props && selected.props.shape === 'poly') {
        var ppRaw = polyPoints(selected)
        var vSize = Math.max(6, 10 / (scale || 1))
        var mSize = Math.max(5, 8 / (scale || 1))
        var verts = ppRaw.map(function (pt, i) {
          return { i: i, x: selected.x + selected.w * pt[0] / 100, y: selected.y + selected.h * pt[1] / 100 }
        })
        var mids = []
        for (var mi = 0; mi < ppRaw.length; mi++) {
          var pa = ppRaw[mi]
          var pb = ppRaw[(mi + 1) % ppRaw.length]
          mids.push({ i: mi, x: selected.x + selected.w * ((pa[0] + pb[0]) / 2) / 100, y: selected.y + selected.h * ((pa[1] + pb[1]) / 2) / 100 })
        }
        polyHandles = { verts: verts, mids: mids, size: vSize, msize: mSize }
      }
      var presets = [
        ['插件', 900, 640],
        ['桌面', 1440, 900],
        ['Web', 1440, 900],
        ['手机', 390, 844],
      ]
      function setCanvasSize(w, h, key) {
        docPatch({ w: Math.max(240, Math.round(w)), h: Math.max(240, Math.round(h)) }, key)
      }

      function eyeBtn(onPick) {
        return h('button', {
          className: 'uis-drop',
          title: '吸管取色：可从屏幕任意位置吸取颜色',
          onClick: function () {
            var ED = window.EyeDropper
            if (!ED) { tip('当前环境不支持系统吸管（需要 Chromium 95+）'); return }
            try {
              new ED().open().then(function (r) {
                if (r && r.sRGBHex) { onPick(r.sRGBHex); tip('已吸取 ' + r.sRGBHex) }
              })['catch'](function () {})
            } catch (e) { tip('吸管打开失败：' + (e && e.message ? e.message : e)) }
          },
        }, '\u25C9')
      }

      function numField(label, value, onChange, suffix) {
        return h(
          'div',
          { className: 'uis-fld' },
          h('span', null, label),
          h('input', {
            className: 'uis-num',
            value: String(Math.round(value)),
            inputMode: 'numeric',
            onChange: function (event) {
              var v = parseInt(event.target.value.replace(/[^\d-]/g, ''), 10)
              if (!isFinite(v)) return
              onChange(v)
            },
            title: '上下拖动可调数值（左右键微调）',
            'data-scrub': 'scrub-num',
            onPointerDown: function (event) {
              if (event.button !== 0) return
              var input = event.currentTarget
              var startY = event.clientY
              var startV = Math.round(value)
              var moved = false
              function onMove(e2) {
                var dy = startY - e2.clientY
                if (!moved && Math.abs(dy) < 3) return
                moved = true
                input.blur()
                var next = startV + Math.round(dy / 2)
                input.value = String(next)
                pending = next
              }
              var pending = null
              function onUp() {
                window.removeEventListener('pointermove', onMove)
                window.removeEventListener('pointerup', onUp)
                if (moved && pending !== null) onChange(pending)
              }
              window.addEventListener('pointermove', onMove)
              window.addEventListener('pointerup', onUp)
            },
            onClick: function (event) { event.stopPropagation() },
          }),
          h('b', null, suffix || ''),
        )
      }

      // —— P2 样式编辑 ——
      function stylePatch(patch, softKey) {
        var id = selRef.current
        if (!id) return
        var cur = null
        docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
        if (!cur) return
        var next = Object.assign({}, cur.style || {}, patch)
        if (cur.kind === 'group' && cur.props && Array.isArray(cur.props.kids) && (patch.bg !== undefined || patch.color !== undefined || patch.fillMode !== undefined)) {
          var newKids = cur.props.kids.map(function (k) {
            var ks = Object.assign({}, k.style || {})
            if (k.kind === 'divider' || k.kind === 'shape' || k.kind === 'rect') {
              if (patch.bg !== undefined) { ks.bg = patch.bg; ks.fillMode = 'solid' }
            } else if (k.kind === 'text' || k.kind === 'button') {
              if (patch.color !== undefined) ks.color = patch.color
            }
            return Object.assign({}, k, { style: ks })
          })
          var propsNext = Object.assign({}, cur.props, { kids: newKids })
          var key0 = id + '|' + (softKey || '')
          var now0 = Date.now()
          if (softRef.current && softRef.current.key === key0 && now0 - softRef.current.t < 900) {
            rawPatch(id, { style: next, props: propsNext })
          } else {
            patchEl(id, { style: next, props: propsNext })
          }
          softRef.current = { key: key0, t: now0 }
          return
        }
        var key = id + '|' + (softKey || '')
        var now = Date.now()
        if (softRef.current && softRef.current.key === key && now - softRef.current.t < 900) {
          rawPatch(id, { style: next })
        } else {
          patchEl(id, { style: next })
        }
        softRef.current = { key: key, t: now }
      }

      // CR-22：元素内背景特效的增删改（slider 连续调整合并成一步撤销）
      function elFxPatch(patch, softKey) {
        var id = selRef.current
        if (!id) return
        var cur = elById(id)
        if (!cur) return
        var next = patch ? Object.assign({}, cur.fx || elFxDefault(), patch) : null
        var key = id + '|efx|' + (softKey || '')
        var now = Date.now()
        if (softRef.current && softRef.current.key === key && now - softRef.current.t < 900) {
          rawPatch(id, { fx: next })
        } else {
          patchEl(id, { fx: next })
        }
        softRef.current = { key: key, t: now }
      }

      function docPatch(patch, softKey) {
        var key = 'canvas|' + (softKey || '')
        var now = Date.now()
        var soft = softRef.current && softRef.current.key === key && now - softRef.current.t < 900
        if (!soft) {
          pastRef.current.push(JSON.stringify(docRef.current))
          if (pastRef.current.length > 50) pastRef.current.shift()
          futureRef.current.length = 0
        }
        // 必须函数式更新：同一事件里可能刚有 patchEl 入队，用 docRef.current 拼会把它覆盖掉
        setDoc(function (prev) { return Object.assign({}, prev, patch) })
        softRef.current = { key: key, t: now }
        setDirty(true)
      }

      // 改元素文字内容（FR-19）：同一次输入 900ms 内合并成一步撤销
      function propPatch(id, key, val, softKey) {
        var cur = null
        docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
        if (!cur) return
        var next = Object.assign({}, cur.props || {})
        next[key] = val
        var k = id + '|p|' + (softKey || key)
        var now = Date.now()
        if (softRef.current && softRef.current.key === k && now - softRef.current.t < 900) {
          rawPatch(id, { props: next })
        } else {
          patchEl(id, { props: next })
        }
        softRef.current = { key: k, t: now }
      }

      // 画布双击就地改字（FR-19）
      function startEdit(e) {
        var fields = TEXT_FIELDS[e.kind]
        if (!fields || !fields.length) {
          tip('这个元素没有可编辑的文字（先拆开组合件，或换个文字元素）')
          return
        }
        var key = fields[0][1]
        var cur = (e.props || {})[key]
        setEdit({
          id: e.id,
          key: key,
          val: cur == null ? '' : String(cur),
          left: e.x,
          top: e.y,
          w: e.w,
          h: e.h,
          fs: Math.max(11, Math.min(40, (e.style && e.style.fs) || (e.kind === 'button' ? 12 : 14))),
          align: (e.style && e.style.align) === 'center' ? 'center' : 'left',
        })
      }

      // 组合件拆开（FR-20）：按当前 DOM 实际排版换算成独立元素，视觉不变
      function explodeComposite(id) {
        var target = null
        docRef.current.els.forEach(function (x) { if (x.id === id) target = x })
        if (!target) return
        var node = document.querySelector('.uis-el[data-el="' + id + '"]')
        var host = document.querySelector('.uis-canvas')
        if (!node || !host) { tip('找不到这个组合件'); return }
        var sc = scaleRef.current || 1
        var hb = host.getBoundingClientRect()
        function boxOf(n) {
          var r = n.getBoundingClientRect()
          return { x: Math.round((r.left - hb.left) / sc), y: Math.round((r.top - hb.top) / sc), w: Math.max(8, Math.round(r.width / sc)), h: Math.max(8, Math.round(r.height / sc)) }
        }
        var parts = []
        function pushText(sub, b, name, align, color) {
          var cs = getComputedStyle(sub)
          var t = el('text', { text: (sub.textContent || '').trim() || '文字' }, b)
          t.name = name
          t.style = {
            color: color || cs.color,
            fs: Math.max(9, Math.round(parseFloat(cs.fontSize) || 14)),
            fw: parseInt(cs.fontWeight, 10) || 400,
            align: align || 'flex-start',
          }
          parts.push(t)
        }
        function pushShape(sub, b, name, shape) {
          var cs = getComputedStyle(sub)
          var bg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : (cs.backgroundImage && cs.backgroundImage !== 'none' ? '#2f5df0' : '#2f5df0')
          var s = el('shape', { shape: shape || 'round' }, b)
          s.name = name
          s.style = { bg: bg }
          parts.push(s)
        }
        if (target.kind === 'head') {
          // 标题栏的蓝色渐变底要单独留一块，否则拆完只剩白底
          var headBg = el('rect', {}, { x: target.x, y: target.y, w: target.w, h: target.h })
          headBg.name = '标题栏底色'
          headBg.style = { bg: '#2f5fd0', fillMode: 'solid', r: 0 }
          parts.push(headBg)
          node.querySelectorAll('.e-logo').forEach(function (n) {
            pushShape(n, boxOf(n), 'D 徽标', 'round')
            pushText(n, boxOf(n), '徽标字', 'center', 'rgba(255,255,255,.92)')
          })
          node.querySelectorAll('.e-title').forEach(function (n) { pushText(n, boxOf(n), '标题文字') })
          node.querySelectorAll('.e-nav b, .e-nav span').forEach(function (n) { pushText(n, boxOf(n), '导航：' + (n.textContent || '').trim()) })
          node.querySelectorAll('.e-search').forEach(function (n) {
            var b = boxOf(n)
            var r = el('rect', {}, b)
            r.name = '搜索框'
            r.style = { bg: 'rgba(255,255,255,.16)', r: 14 }
            parts.push(r)
            var cs = getComputedStyle(n)
            pushText(n, { x: b.x, y: b.y, w: b.w, h: b.h }, '搜索提示', 'center', cs.color)
          })
          node.querySelectorAll('.e-ava').forEach(function (n) {
            pushShape(n, boxOf(n), '头像', 'round')
            pushText(n, boxOf(n), '头像字', 'center', 'rgba(60,45,10,.9)')
          })
        } else {
          node.querySelectorAll('.it').forEach(function (row) {            var b = boxOf(row)
            var dot = row.querySelector('i')
            var txt = el('text', { text: (row.textContent || '').trim() || '导航' }, { x: b.x + 28, y: b.y, w: Math.max(20, b.w - 28), h: b.h })
            txt.name = '导航：' + (row.textContent || '').trim()
            var cs = getComputedStyle(row)
            txt.style = { color: cs.color, fs: Math.max(9, Math.round(parseFloat(cs.fontSize) || 12)), fw: parseInt(cs.fontWeight, 10) || 400 }
            parts.push(txt)
            if (dot) pushShape(dot, boxOf(dot), '圆点', 'round')
          })
        }
        if (!parts.length) { tip('这块没有可拆的零件'); return }
        pastRef.current.push(JSON.stringify(docRef.current))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        setDoc(function (prev) {
          return Object.assign({}, prev, { els: prev.els.filter(function (x) { return x.id !== id }).concat(parts) })
        })
        setSel(null)
        setDirty(true)
        tip('已拆成 ' + parts.length + ' 个零件（Ctrl+Z 可撤回）')
      }

      function seg(items, active, onPick, cls) {
        return h('div', { className: cls || 'uis-seg' }, items.map(function (it) {
          return h('div', {
            key: it[0],
            className: it[0] === active ? 'on' : '',
            onClick: function (event) { event.stopPropagation(); onPick(it[0]) },
          }, it[1])
        }))
      }

      function openPick(event, value, onChange, key) {
        if (event) event.stopPropagation()
        var r = event && event.currentTarget ? event.currentTarget.getBoundingClientRect() : null
        var w = 210, hh = 250
        var x = r ? Math.max(8, Math.min(r.left, window.innerWidth - w - 10)) : 200
        var y = r ? r.bottom + 8 : 200
        if (y + hh > window.innerHeight - 8) y = Math.max(8, r ? r.top - hh - 8 : 100)
        setPick({ x: x, y: y, value: value || '#ffffff', onChange: onChange, key: (key || 'c') + '|' + (value || '') })
      }

      function commitRecent(c) {
        setRecent(function (prev) {
          var n = [c].concat(prev.filter(function (x) { return x !== c }))
          return n.slice(0, 8)
        })
      }

      function colorField(label, value, onChange, keyHint) {
        var v = value || '#ffffff'
        return h(
          'div',
          { className: 'uis-xrow', key: (keyHint || '') + '|' + label + '|' + v },
          h('span', null, label),
          h('i', {
            className: 'uis-cpk',
            style: { background: /^#[0-9a-fA-F]{6}$/.test(v) ? v : '#ffffff' },
            title: '点开取色（可拖动实时改）',
            onClick: function (event) { openPick(event, v, onChange, keyHint) },
          }),
          h('input', {
            className: 'uis-hex',
            defaultValue: v,
            onBlur: function (event) {
              var t = event.target.value.trim()
              if (/^#[0-9a-fA-F]{6}$/.test(t)) onChange(t.toLowerCase())
              else event.target.value = v
            },
            onKeyDown: function (event) { if (event.key === 'Enter') event.target.blur() },
            onClick: function (event) { event.stopPropagation() },
          }),
        )
      }

      // 文字内容输入（FR-19）：回车或失焦提交，改完进撤销栈
      function textField(label, value, onChange, keyHint) {
        var v = value == null ? '' : String(value)
        return h(
          'div',
          { className: 'uis-xrow', key: (keyHint || '') + '|' + label + '|' + v },
          h('span', null, label),
          h('textarea', {
            className: 'uis-tin uis-tin-multi',
            defaultValue: v,
            rows: 2,
            onBlur: function (event) {
              var t = event.target.value
              if (t !== v) onChange(t)
            },
            onKeyDown: function (event) {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) event.target.blur()
              else if (event.key === 'Escape') { event.target.value = v; event.target.blur() }
            },
            onPointerDown: function (event) { event.stopPropagation() },
            onClick: function (event) { event.stopPropagation() },
          }),
        )
      }

      // 每种元素有哪些“可改的文字段”
      var TEXT_FIELDS = {
        container: [['容器文字', 'text']],
        text: [['内容', 'text']],
        button: [['按钮文字', 'text']],
        badge: [['内容', 'text']],
        chip: [['内容', 'text']],
        h2: [['主标题', 'title'], ['副标题', 'sub']],
        stat: [['标签', 'label'], ['数值', 'value'], ['提示', 'hint']],
        chart: [['标题', 'title']],
        head: [['标题', 'title']],
      }

      function slider(label, value, min, max, step, onChange, unit) {
        return h(
          'div',
          { className: 'uis-xrow' },
          h('span', null, label),
          h('input', {
            className: 'uis-range',
            type: 'range',
            min: min,
            max: max,
            step: step,
            value: value,
            onChange: function (event) { onChange(Number(event.target.value)) },
            onPointerDown: function (event) { event.stopPropagation() },
          }),
          h('b', null, String(value) + (unit || '')),
        )
      }

      var SWATCHES = ['#2f5fd0', '#4f7cff', '#8f6bff', '#22a06b', '#e0b45c', '#e5533d', '#ffffff', '#1c2330', '#7aa2ff', '#14b8a6', '#f472b6', '#94a3b8']

      var right = [
        h(
          'div',
          { className: 'uis-rhead' },
          h('span', null, selected ? selected.name : '未选中'),
          h('small', null, selected ? (KIND[selected.kind] ? KIND[selected.kind].name : selected.kind) + ' · ' + (doc.els.indexOf(selected) + 1) + ' / ' + doc.els.length : '在画布上点一个元素'),
        ),
      ]

      if (selected) {
        var st = selected.style || {}
        var theme = Object.assign({}, THEME_DEF, doc.theme || {})
        var mode = st.fillMode || (st.bg ? 'solid' : 'solid')
        var shapeType = (selected.props && selected.props.shape) || 'rect'
        var hasPolyPts = !!(selected.props && Array.isArray(selected.props.pts) && selected.props.pts.length >= 3)

        // 多选 → 绑定成整体
        if (multi.length >= 2) {
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'bind' },
              h('h4', null, '多选', h('span', null, '已选 ' + multi.length + ' 个')),
              h('div', { className: 'uis-wbtn', onClick: bindSelection }, '绑定成一个整体'),
              h('p', { className: 'uis-note' }, '绑定后它们变成一个元素：一起拖动、一起缩放；要单独改就解绑。'),
            ),
          )
        }

        // 整体（group）：解绑按钮已统一放在图层底部工具条，这里不再重复

        // 位置与尺寸
        right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'pos' },
            h('h4', null, '位置与尺寸', h('span', null, 'px · 实时生效')),
            h(
              'div',
              { className: 'uis-f2' },
              numField('X', selected.x, function (v) {
                patchEl(selected.id, { x: Math.min(Math.max(0, v), doc.w - selected.w) })
              }),
              numField('Y', selected.y, function (v) {
                patchEl(selected.id, { y: Math.min(Math.max(0, v), doc.h - selected.h) })
              }),
              numField('W', selected.w, function (v) {
                var w = Math.max(8, Math.min(v, doc.w - selected.x))
                if (selected.kind === 'group') groupResize(selected, w, selected.h)
                else patchEl(selected.id, { w: w })
              }),
              numField('H', selected.h, function (v) {
                var h = Math.max(8, Math.min(v, doc.h - selected.y))
                if (selected.kind === 'group') groupResize(selected, selected.w, h)
                else patchEl(selected.id, { h: h })
              }),
            ),
            h(
              'div',
              { style: { display: 'flex', gap: 8, marginTop: 8 } },
              h('div', {
                className: 'uis-btn',
                style: { flex: 1, justifyContent: 'center' },
                onClick: removeSelected,
              }, '删除元素'),
            ),
          ),
        )

        // 纯文字元素：颜色区直接改字色（FR-6a：文字层）
        var TEXTY = { text: 1, badge: 1, chip: 1 }
        var texty = !!TEXTY[selected.kind]
        if (texty) right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'tcolor' },
            h('h4', null, '文字颜色', h('span', null, '实时生效')),
            h('div', { className: 'uis-swatches' },
              SWATCHES.map(function (c, i) {
                return h('i', {
                  key: i,
                  className: 'uis-sw',
                  style: { background: c },
                  onClick: function (event) { event.stopPropagation(); stylePatch({ color: c, tcolorVar: null }, 'tc' + c) },
                })
              }),
              h('i', {
                className: 'uis-sw more',
                title: '自定义颜色（可拖动）',
                onClick: function (event) { openPick(event, st.color || '#243044', function (c) { stylePatch({ color: c, tcolorVar: null }, 'tcpick') }, 'tcolor') },
              }),
            ),
            colorField('文字色', st.color || '#243044', function (c) { stylePatch({ color: c, tcolorVar: null }, 'tcpick') }),
            h('div', { className: 'uis-xrow' }, h('span', null, '引用主题色')),
            h('div', null,
              [['main', '主色'], ['sub', '次色'], ['bg', '背景'], ['text', '文字']].map(function (it) {
                return h('span', {
                  key: it[0],
                  className: 'uis-chip' + (st.tcolorVar === it[0] ? ' on' : ''),
                  style: { height: '24px', fontSize: '10.5px' },
                  onClick: function (event) { event.stopPropagation(); stylePatch({ tcolorVar: it[0] }, 'tcvar' + it[0]) },
                }, it[1])
              }),
              st.tcolorVar
                ? h('span', {
                    className: 'uis-chip',
                    style: { height: '24px', fontSize: '10.5px' },
                    onClick: function (event) { event.stopPropagation(); stylePatch({ tcolorVar: null, color: theme[st.tcolorVar] }, 'tcvarclear') },
                  }, '改回固定色')
                : null,
            ),
            slider('透明度', st.op == null ? 100 : Math.round(st.op * 100), 0, 100, 1, function (v) {
              stylePatch({ op: v / 100 }, 'op')
            }, '%'),
          ),
        )

        // 颜色与背景（整体元素不适用：它本身透明，颜色由成员各自决定）
        if (!texty) right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'fill' },
            h('h4', null, '颜色与背景', h('span', null, '实时生效')),
            seg(
              [['solid', '纯色'], ['grad', '渐变']],
              mode,
              function (m) { stylePatch({ fillMode: m }, 'fillmode') },
              'uis-mini3',
            ),
            mode === 'solid'
              ? h('div', null,
                  h('div', { className: 'uis-swatches' },
                    SWATCHES.map(function (c, i) {
                      return h('i', {
                        key: i,
                        className: 'uis-sw',
                        style: { background: c },
                        onClick: function (event) { event.stopPropagation(); stylePatch({ bg: c, fillMode: 'solid' }, 'bg' + c) },
                      })
                    }),
                    h('i', {
                      className: 'uis-sw more',
                      title: '自定义颜色（可拖动）',
                      onClick: function (event) { openPick(event, st.bg || '#ffffff', function (c) { stylePatch({ bg: c, fillMode: 'solid' }, 'bgpick') }, 'bg') },
                    }),
                  ),
                  h('div', { className: 'uis-drow' },
              colorField('背景色', st.bg || '#ffffff', function (c) { stylePatch({ bg: c, fillMode: 'solid' }, 'bgpick') }),
              eyeBtn(function (hex) { stylePatch({ bg: hex, fillMode: 'solid' }, 'bgpick') }),
            ),
                )
              : null,
            mode === 'grad'
              ? h('div', null,
                  h('div', { className: 'uis-drow' },
              colorField('色标 1', st.grad1 || '#4f7cff', function (c) { stylePatch({ grad1: c, fillMode: 'grad' }, 'g1') }),
              eyeBtn(function (hex) { stylePatch({ grad1: hex, fillMode: 'grad' }, 'g1') }),
            ),
                  h('div', { className: 'uis-drow' },
              colorField('色标 2', st.grad2 || '#8f6bff', function (c) { stylePatch({ grad2: c, fillMode: 'grad' }, 'g2') }),
              eyeBtn(function (hex) { stylePatch({ grad2: hex, fillMode: 'grad' }, 'g2') }),
            ),
                  slider('角度', st.gradAngle == null ? 135 : st.gradAngle, 0, 360, 5, function (v) {
                    stylePatch({ gradAngle: v, fillMode: 'grad' }, 'gangle')
                  }, '°'),
                )
              : null,
            slider('透明度', st.op == null ? 100 : Math.round(st.op * 100), 0, 100, 1, function (v) {
              stylePatch({ op: v / 100 }, 'op')
            }, '%'),
            h('div', { className: 'uis-note' }, '纯色/渐变作用在元素底板上；卡片、表格、按钮会跟着换底色，文字颜色单独在「文字」里改。'),
            h('div', { className: 'uis-xrow' }, h('span', null, '引用主题色')),
            h('div', null,
              [['main', '主色'], ['sub', '次色'], ['bg', '背景'], ['text', '文字']].map(function (it) {
                return h('span', {
                  key: it[0],
                  className: 'uis-chip' + (st.bgVar === it[0] ? ' on' : ''),
                  style: { height: '24px', fontSize: '10.5px' },
                  onClick: function (event) {
                    event.stopPropagation()
                    stylePatch({ bgVar: it[0], fillMode: 'solid' }, 'bgvar' + it[0])
                  },
                }, it[1])
              }),
              st.bgVar
                ? h('span', {
                    className: 'uis-chip',
                    style: { height: '24px', fontSize: '10.5px' },
                    onClick: function (event) { event.stopPropagation(); stylePatch({ bgVar: null, bg: theme[st.bgVar] }, 'bgvarclear') },
                  }, '改回固定色')
                : null,
            ),
            st.bgVar
              ? h('div', { className: 'uis-note' }, '当前跟随主题色「' + st.bgVar + '」；到「主题色」里改一次，所有引用它的元素一起变。')
              : null,
          ),
        )

        // 文字（无文字的纯图形/装饰元素不显示这块）
        var NO_TEXT = { shape: 1, rect: 1, frame: 1, divider: 1, image: 1, group: 1, container: 1, slot: 1 }
        if (!NO_TEXT[selected.kind]) right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'font' },
            h('h4', null, '文字', h('span', null, KIND[selected.kind] ? KIND[selected.kind].name : '')),
            (TEXT_FIELDS[selected.kind] || []).map(function (ft) {
              var pid = selected.id
              return textField(ft[0], (selected.props || {})[ft[1]], function (v) { propPatch(pid, ft[1], v, 'tf') }, ft[1])
            }),
            h('div', { className: 'uis-note' }, '文字可直接改内容；画布上双击也能就地改（回车提交，Esc 取消）。'),
            slider('字号', st.fs || 13, 8, 48, 1, function (v) { stylePatch({ fs: v }, 'fs') }, 'px'),
            slider('字重', st.fw || 400, 300, 800, 100, function (v) { stylePatch({ fw: v }, 'fw') }, ''),
            slider('行高', st.lh || 1.4, 1, 2.6, 0.1, function (v) { stylePatch({ lh: Math.round(v * 10) / 10 }, 'lh') }, ''),
            seg([['flex-start', '左'], ['center', '中'], ['flex-end', '右']], st.align || 'flex-start', function (v) {
              stylePatch({ align: v }, 'align')
            }, 'uis-mini3'),
            colorField('文字色', st.color || '#243044', function (c) { stylePatch({ color: c }, 'tcolor') }),
            h('div', { className: 'uis-note' }, '文字类元素（文字/按钮/标题）立即生效；表格与卡片的内部小字沿用设计稿默认色。'),
          ),
        )

        // 组合件拆开（FR-20）
        if (selected.kind === 'head' || selected.kind === 'side') {
          var cid = selected.id
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'explode' },
              h('h4', null, '组合件', h('span', null, '拆开后能单独编辑')),
              h('button', { className: 'uis-wbtn', onClick: function (event) { event.stopPropagation(); explodeComposite(cid) } }, '拆成零件'),
              h('div', { className: 'uis-note' }, '拆开后里面的文字、图标、色块都变成独立元素，可单独拖动、改字、改色；Ctrl+Z 可整体退回成组合件。'),
            ),
          )
        }

        // 形状参数（只有形状元素显示）
        if (selected.kind === 'shape') {
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'shape' },
              h('h4', null, '形状', h('span', null, '切换不改变大小')),
              seg(
                [['rect', '矩形'], ['square', '方形'], ['round', '圆形'], ['oval', '椭圆'], ['tri', '三角'], ['trap', '梯形'],
                 ['hex', '六边形'], ['pent', '五边形'], ['diamond', '菱形'], ['star', '五角星'], ['arrow', '箭头'], ['poly', '折线多边形'],
                 ['pill', '胶囊'], ['half', '半圆'], ['quarter', '扇形'], ['ring', '圆环'], ['plus', '十字'], ['star4', '四角星'],
                 ['star6', '六角星'], ['para', '平行四边形'], ['chevron', '折角'], ['triDown', '倒三角'], ['drop', '水滴']],
                shapeType,
                function (v) {
                  var id = selected.id
                  var cur = null
                  docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
                  var nextProps = Object.assign({}, (cur && cur.props) || {}, { shape: v })
                  patchEl(id, { props: nextProps })
                },
                'uis-mini5',
              ),
              shapeType === 'trap'
                ? slider('上底', selected.props && selected.props.topRatio != null ? selected.props.topRatio : 66, 0, 100, 2, function (v) {
                    var id = selected.id
                    var cur = null
                    docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
                    patchEl(id, { props: Object.assign({}, (cur && cur.props) || {}, { topRatio: v }) })
                  }, '%')
                : null,
              shapeType === 'poly'
                ? h(
                    'div',
                    { className: 'uis-polybox' },
                    hasPolyPts
                      ? h('div', { className: 'uis-note' }, '自由折线：' + selected.props.pts.length + ' 个顶点。拖画布上的圆点改形状，点边上的小圆点加顶点，右键圆点删除。')
                      : slider('边数', selected.props && selected.props.sides ? selected.props.sides : 6, 3, 8, 1, function (v) {
                          var id = selected.id
                          var cur = null
                          docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
                          patchEl(id, { props: Object.assign({}, (cur && cur.props) || {}, { sides: v }) })
                        }, ' 边'),
                    h(
                      'div',
                      { className: 'uis-aitools' },
                      h('button', { onClick: function () { addPolyPoint(selected.id) } }, '＋ 加顶点'),
                      hasPolyPts
                        ? h('button', { onClick: function () { resetPolyPoints(selected.id) } }, '变回规则多边形')
                        : null,
                    ),
                    h('div', { className: 'uis-note' }, '拖动任一顶点就会变成自由折线多边形；至少保留 3 个顶点。'),
                  )
                : null,
              slider('旋转', st.rotate || 0, 0, 360, 5, function (v) { stylePatch({ rotate: v }, 'rot') }, '°'),
              seg([['x', '水平翻转'], ['y', '垂直翻转']], st.flipX ? 'x' : st.flipY ? 'y' : '', function (v) {
                var patch = {}
                if (v === 'x') patch.flipX = !st.flipX
                else patch.flipY = !st.flipY
                if (v === 'x') patch.flipY = false
                else patch.flipX = false
                stylePatch(patch, 'flip' + v)
              }, 'uis-mini2'),
            ),
          )
        }

        // 边框与阴影
        right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'line' },
            h('h4', null, '边框与阴影', h('span', null, 'FR-6a')),
            slider('粗细', st.borderW || 0, 0, 8, 1, function (v) {
              stylePatch({ borderW: v, borderColor: st.borderColor || '#4f7cff', borderStyle: st.borderStyle || 'solid' }, 'bw')
            }, 'px'),
            (st.borderW || 0) > 0
              ? h('div', null,
                  seg([['solid', '实线'], ['dashed', '虚线']], st.borderStyle || 'solid', function (v) {
                    stylePatch({ borderStyle: v }, 'bstyle')
                  }, 'uis-mini2'),
                  colorField('边框色', st.borderColor || '#4f7cff', function (c) { stylePatch({ borderColor: c }, 'bcolor') }),
                )
              : null,
            seg([['none', '无阴影'], ['0 6px 14px rgba(15,30,70,.10)', '轻'], ['0 14px 34px rgba(15,30,70,.20)', '重']], st.shadow || 'none', function (v) {
              stylePatch({ shadow: v === 'none' ? '' : v }, 'shadow')
            }, 'uis-mini3'),
            h('div', { className: 'uis-note' }, '边框画在外框上，不占元素内部；阴影可叠加到渐变元素上。'),
          ),
        )

        // 元素内背景特效（CR-22）
        ;(function () {
          var efxOn = !!(selected.fx && selected.fx.name)
          var efx = selected.fx || elFxDefault('particle')
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'efx' },
              h('h4', null, '元素背景特效', h('span', null, efxOn ? '已开启 · 元素内' : 'FR-18 · 元素内')),
              h('div', { className: 'uis-fxg' },
                FX_NAMES.map(function (it) {
                  return h('div', {
                    key: it[0],
                    className: efxOn && efx.name === it[0] ? 'on' : '',
                    onClick: function (event) {
                      event.stopPropagation()
                      var same = efxOn && efx.name === it[0]
                      elFxPatch(same ? null : Object.assign({}, efx, { name: it[0] }), 'fxname')
                      tip(same ? '已关闭这个元素的背景特效' : '已加「' + it[1] + '」：只在这个元素内部显示')
                    },
                  }, it[1])
                }),
              ),
              efxOn
                ? slider('数量', efx.count == null ? 40 : efx.count, 6, 120, 1, function (v) { elFxPatch({ count: v }, 'fxcount') }, '')
                : null,
              efxOn
                ? slider('速度', efx.speed == null ? 60 : efx.speed, 0, 120, 1, function (v) { elFxPatch({ speed: v }, 'fxspeed') }, '')
                : null,
              efxOn
                ? slider('尺寸', efx.size == null ? 3 : efx.size, 1, 8, 0.5, function (v) { elFxPatch({ size: v }, 'fxsize') }, 'px')
                : null,
              efxOn
                ? slider('浓度', efx.op == null ? 60 : efx.op, 10, 100, 1, function (v) { elFxPatch({ op: v }, 'fxop') }, '%')
                : null,
              efxOn
                ? colorField('粒子色', efx.color || '#7aa2ff', function (c) { elFxPatch({ color: c }, 'fxcolor') })
                : null,
              efxOn
                ? seg([['follow', '跟随吸引'], ['burst', '点击爆发']], efx.follow ? 'follow' : 'burst', function (k) {
                    if (k === 'follow') elFxPatch({ follow: !efx.follow }, 'fxfollow')
                    else elFxPatch({ burst: !efx.burst }, 'fxburst')
                  }, 'uis-mini2')
                : null,
              h('div', { className: 'uis-note' }, efxOn
                ? '特效只画在这个元素内部，按元素的圆角/形状裁剪；文字、图片等内容显示在特效上层。点同一个特效可关闭。'
                : '点上面的特效给这个元素加；只在元素内部显示，不影响画布其它地方。'),
            ),
          )
        })()

        // 点击跳转（FR-17）
        ;(function () {
          var lk = st.link || { mode: 'none' }
          var mode = lk.mode || 'none'
          var pages = syncPages(doc).pages || []
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'link' },
              h('h4', null, '点击跳转', h('span', null, 'FR-17 · 导出后生效')),
              seg(
                [['none', '无'], ['page', '切画布'], ['modal', '打开弹窗'], ['url', '开网址'], ['scroll', '滚动到']],
                mode,
                function (v) {
                  if (v === 'none') stylePatch({ link: { mode: 'none' } }, 'lk')
                  else if (v === 'page') {
                    var first = pages.filter(function (p) { return p.id !== doc.pageId })[0] || pages[0]
                    stylePatch({ link: Object.assign({}, lk, { mode: 'page', page: lk.page || (first && first.id) || '' }) }, 'lk')
                  } else if (v === 'modal') {
                    var __mods = pages.filter(function (p) { return p.modal })
                    stylePatch({ link: Object.assign({}, lk, { mode: 'modal', modal: lk.modal || (__mods[0] && __mods[0].id) || '' }) }, 'lk')
                  } else if (v === 'url') stylePatch({ link: Object.assign({}, lk, { mode: 'url', url: lk.url || 'https://' }) }, 'lk')
                  else stylePatch({ link: Object.assign({}, lk, { mode: 'scroll', el: lk.el || '' }) }, 'lk')
                },
                'uis-mini5',
              ),
              mode === 'none'
                ? null
                : h('div', { className: 'uis-note', style: { marginTop: '8px' } }, '什么时候跳'),
              mode === 'none'
                ? null
                : seg([['click', '点一次'], ['clicks', '连点 N 次']], lk.on || 'click', function (v) { stylePatch({ link: Object.assign({}, lk, { on: v }) }, 'lkon') }, 'uis-mini2'),
              mode === 'none' || (lk.on || 'click') !== 'clicks'
                ? null
                : h(
                    'div',
                    { className: 'uis-xrow' },
                    h('span', null, '累计点满'),
                    h('input', { className: 'uis-hex', style: { width: '56px' }, type: 'number', min: 2, max: 20, step: 1, value: (lk.n || 3), onChange: function (ev) { var v = Math.max(2, Math.min(20, Number(ev.target.value) || 3)); stylePatch({ link: Object.assign({}, lk, { n: v }) }, 'lkn') } }),
                    h('span', null, '次再执行'),
                  ),
              mode === 'page'
                ? h(
                    'select',
                    {
                      className: 'uis-sel',
                      value: lk.page || '',
                      onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { page: event.target.value }) }, 'lk') },
                    },
                    pages.map(function (p) {
                      return h('option', { key: p.id, value: p.id }, (p.name || '画布') + ' · ' + p.w + '×' + p.h)
                    }),
                  )
                : null,
              mode === 'modal'
                ? (function () {
                    var __mods2 = pages.filter(function (p) { return p.modal })
                    if (!__mods2.length) return h('div', { className: 'uis-note', style: { marginTop: '8px' } }, '还没有弹窗，点顶栏「＋ 新建弹窗」先做一个')
                    return h(
                      'select',
                      {
                        className: 'uis-sel',
                        value: lk.modal || '',
                        onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { modal: event.target.value }) }, 'lk') },
                      },
                      __mods2.map(function (p) {
                        return h('option', { key: p.id, value: p.id }, (p.name || '弹窗') + ' · ' + p.w + '×' + p.h)
                      }),
                    )
                  })()
                : null,
              mode === 'url'
                ? h('input', {
                    className: 'uis-hex',
                    defaultValue: lk.url || 'https://',
                    placeholder: 'https://…',
                    onBlur: function (event) { stylePatch({ link: Object.assign({}, lk, { url: event.target.value.trim() }) }, 'lk') },
                    onKeyDown: function (event) { if (event.key === 'Enter') event.target.blur() },
                  })
                : null,
              mode === 'scroll'
                ? h(
                    'select',
                    {
                      className: 'uis-sel',
                      value: lk.el || '',
                      onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { el: event.target.value }) }, 'lk') },
                    },
                    h('option', { value: '' }, '（选择同页元素）'),
                    doc.els.map(function (e) {
                      return h('option', { key: e.id, value: e.id }, e.name)
                    }),
                  )
                : null,
              mode === 'url'
                ? h('label', { className: 'uis-chk' },
                    h('input', {
                      type: 'checkbox',
                      checked: !!lk.blank,
                      onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { blank: event.target.checked }) }, 'lk') },
                    }),
                    '在新窗口打开',
                  )
                : null,
              h('div', { className: 'uis-note' }, mode === 'none' ? '选一种行为：切到另一块画布、打开网址、或滚动到本页某个元素。' : '导出包里这块元素会变成可点击；编辑器里点它只是选中。'),
            ),
          )
        })()

        // 容器排版（只对容器显示）
        if (selected.kind === 'container') {
          var cp = selected.props || {}
          var cid = selected.id
          function cpatch(patch) {
            pastRef.current.push(JSON.stringify(docRef.current))
            if (pastRef.current.length > 50) pastRef.current.shift()
            futureRef.current.length = 0
            var next = docRef.current.els.map(function (e) {
              return e.id === cid ? Object.assign({}, e, { props: Object.assign({}, e.props || {}, patch) }) : e
            })
            setDoc(Object.assign({}, docRef.current, { els: layoutIn(next, cid) }))
            setDirty(true)
          }
          var kidCount = doc.els.filter(function (e) { return e.parent === cid }).length
          var isCol = cp.dir === 'col'
          function pickFillImage() {
            var input = document.createElement('input')
            input.type = 'file'
            input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
            input.style.display = 'none'
            input.setAttribute('data-uis-pick', '1')
            document.body.appendChild(input)
            input.onchange = function () {
              var file = input.files && input.files[0]
              if (!file) { input.remove(); return }
              if (file.size > 1.5 * 1024 * 1024) {
                tip('图片 ' + (file.size / 1048576).toFixed(1) + 'MB 太大（上限 1.5MB）：先压缩')
                input.remove()
                return
              }
              var reader = new FileReader()
              reader.onload = function () {
                cpatch({ img: String(reader.result), fill: 'image' })
                tip('图片已填入容器（' + (file.size / 1024).toFixed(0) + 'KB），可再往里放文字')
                input.remove()
              }
              reader.readAsDataURL(file)
            }
            input.click()
          }
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'fill' },
              h('h4', null, '容器填充', h('span', null, '空白 / 图片 / 文字')),
              seg([['none', '空白'], ['image', '图片'], ['text', '文字']], cp.fill === 'slot' ? 'text' : (cp.fill || 'none'), function (v) { cpatch({ fill: v }) }, 'uis-mini3'),
              (cp.fill === 'image')
                ? h('div', {
                    className: 'uis-btn',
                    style: { height: '28px', marginTop: '6px' },
                    onClick: function (event) { event.stopPropagation(); pickFillImage() },
                  }, cp.img ? '更换图片' : '上传图片')
                : null,
              ((cp.fill === 'text' || cp.fill === 'slot'))
                ? textField('容器文字', cp.text || '', function (v) { propPatch(cid, 'text', v, 'conttext') }, 'text')
                : null,
              h('div', { className: 'uis-note' }, '容器是个空框：铺一张图、或直接写字；选「文字」时双击容器就能改，默认是空的。'),
            ),
          )
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'layout' },
              h('h4', null, '容器排版', h('span', null, 'FR-5 · ' + kidCount + ' 个子元素')),
              seg([['row', '横排'], ['col', '纵排'], ['grid', '等分网格']], cp.dir || 'row', function (v) { cpatch({ dir: v }) }, 'uis-mini3'),
              slider('间距', cp.gap == null ? 12 : cp.gap, 0, 60, 1, function (v) { cpatch({ gap: v }) }, 'px'),
              slider('内边距', cp.pad == null ? 12 : cp.pad, 0, 40, 1, function (v) { cpatch({ pad: v }) }, 'px'),
              seg([['start', isCol ? '靠上' : '靠左'], ['center', '居中'], ['end', isCol ? '靠下' : '靠右']], cp.align || 'start', function (v) { cpatch({ align: v }) }, 'uis-mini3'),
              (cp.dir || 'row') === 'row'
                ? seg([['off', '不换行'], ['on', '换行']], cp.wrap ? 'on' : 'off', function (v) { cpatch({ wrap: v === 'on' }) }, 'uis-mini2')
                : null,
              kidCount
                ? h('div', {
                    className: 'uis-btn', style: { height: '28px', marginTop: '4px' },
                    onClick: function (event) {
                      event.stopPropagation()
                      pastRef.current.push(JSON.stringify(docRef.current))
                      var next = docRef.current.els.map(function (e) { return e.parent === cid ? Object.assign({}, e, { parent: null }) : e })
                      setDoc(Object.assign({}, docRef.current, { els: next }))
                      setDirty(true)
                      tip('已取出 ' + kidCount + ' 个元素，恢复自由摆放')
                    },
                  }, '取出全部子元素')
                : null,
              h('div', { className: 'uis-note' }, '把元素拖进容器框就会自动排进去（按拖入顺序）；拖出框外恢复自由摆放。容器移动时子元素跟着走。'),
            ),
          )
        }

        // CR-10：点击展开（预设「菜单按钮」这类可展开元素）
        if (selected.kind !== 'group' || (selected.props && selected.props.expandable)) {
          var exOwner = selected
          var ex = selected.expand || null
          var EXP_DEF = { dropdown: [240, 280], drawer: [320, 640], sheet: [480, 320] }
          function exPatch(patch) {
            pastRef.current.push(JSON.stringify(docRef.current))
            if (pastRef.current.length > 50) pastRef.current.shift()
            futureRef.current.length = 0
            var base = Object.assign({ mode: 'dropdown', mask: true, animIn: 'fadeIn', animOut: 'fadeIn' }, (exOwner.expand || {}), patch)
            var next = docRef.current.els.map(function (e) { return e.id === exOwner.id ? Object.assign({}, e, { expand: base }) : e })
            setDoc(Object.assign({}, docRef.current, { els: next }))
            setDirty(true)
          }
          function newExpandPanel() {
            var m = (exOwner.expand && exOwner.expand.mode) || 'dropdown'
            var sz = EXP_DEF[m] || EXP_DEF.dropdown
            var pid = 'p' + Date.now().toString(36)
            var page = {
              id: pid,
              name: (exOwner.name || '菜单按钮') + ' 面板',
              w: sz[0],
              h: m === 'drawer' ? Math.round(docRef.current.h) : sz[1],
              els: [],
              bg: '#ffffff',
              bgImg: null,
              fx: null,
              auto: null,
            }
            var synced = syncPages(docRef.current)
            var base = Object.assign({ mode: m, mask: true, animIn: 'fadeIn', animOut: 'fadeIn' }, (exOwner.expand || {}), { page: pid })
            var next = docRef.current.els.map(function (e) { return e.id === exOwner.id ? Object.assign({}, e, { expand: base }) : e })
            pastRef.current.push(JSON.stringify(docRef.current))
            setDoc(Object.assign({}, synced, { els: next, pages: (synced.pages || []).concat([page]) }))
            setDirty(true)
            tip('已新建展开面板「' + page.name + '」（' + page.w + '×' + page.h + '），点「编辑展开内容」进去设计')
          }
          function unbindExpand() {
            pastRef.current.push(JSON.stringify(docRef.current))
            var next = docRef.current.els.map(function (e) {
              if (e.id !== exOwner.id) return e
              var cp2 = Object.assign({}, e)
              delete cp2.expand
              return cp2
            })
            setDoc(Object.assign({}, docRef.current, { els: next }))
            setDirty(true)
            tip('已解绑：这个按钮现在点了不展开（面板还留在画布页签里）')
          }
          function animRow(label, value, onChange) {
            return h(
              'label',
              { className: 'uis-xrow', key: 'exanim-' + label },
              h('span', null, label),
              h(
                'select',
                {
                  className: 'uis-select2',
                  value: value || '',
                  onChange: function (event) { event.stopPropagation(); onChange(event.target.value) },
                  onPointerDown: function (event) { event.stopPropagation() },
                },
                h('option', { value: '' }, '无（直接出现）'),
                ANIMS.map(function (a) { return h('option', { value: a[0] }, a[1]) }),
              ),
            )
          }
          var panelName = ''
          ;(doc.pages || []).forEach(function (p) { if (ex && p.id === ex.page) panelName = p.name })
          var exMode = (ex && ex.mode) || 'dropdown'
          var exMask = !(ex && ex.mask === false)
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'expand' },
              h('h4', null, '点击展开', h('span', null, 'CR-10 · 面板可编辑')),
              h('div', { className: 'uis-note' }, ex && ex.page
                ? '已绑定面板：' + panelName
                : '还没绑定面板：点下面按钮新建一个，再把要显示的内容放进去。'),
              h(
                'div',
                {
                  className: 'uis-btn',
                  style: { height: '28px', marginTop: '4px' },
                  onClick: function (event) {
                    event.stopPropagation()
                    if (exOwner.expand && exOwner.expand.page) {
                      switchPage(exOwner.expand.page)
                      tip('正在编辑展开面板：画布上放的东西就是弹出后看到的内容')
                    } else {
                      newExpandPanel()
                    }
                  },
                },
                ex && ex.page ? '编辑展开内容' : '新建展开面板',
              ),
              (ex && ex.page)
                ? h('div', {
                    className: 'uis-btn',
                    style: { height: '26px', marginTop: '4px' },
                    onClick: function (event) { event.stopPropagation(); unbindExpand() },
                  }, '解绑展开面板')
                : null,
              seg([['dropdown', '下拉'], ['drawer', '右抽屉'], ['sheet', '居中弹层']], exMode, function (v) { exPatch({ mode: v }) }, 'uis-mini3'),
              seg([['on', '遮罩 开'], ['off', '遮罩 关']], exMask ? 'on' : 'off', function (v) { exPatch({ mask: v === 'on' }) }, 'uis-mini2'),
              animRow('展开动效', ex && ex.animIn, function (v) { exPatch({ animIn: v }) }),
              animRow('关闭动效', ex && ex.animOut, function (v) { exPatch({ animOut: v }) }),
              h('div', { className: 'uis-note' }, '动效直接取自动效库（61 种）；关闭支持「点遮罩」和「再点一次这个按钮」两种。预览里能看到真实效果，导出后同样可用。'),
            ),
          )
        }

        // 按钮四态（只对按钮显示）
        if (selected.kind === 'button') {
          var sts = st.states || {}
          var cur = preview === 'base' ? { bg: st.bg || '#2f5df0', color: st.color || '#ffffff', scale: 1 } : (sts[preview] || {})
          function patchState(patch, key) {
            if (preview === 'base') {
              var basePatch = {}
              if (patch.bg != null) basePatch.bg = patch.bg
              if (patch.color != null) basePatch.color = patch.color
              if (patch.scale != null) basePatch.scale = patch.scale
              stylePatch(basePatch, key)
              return
            }
            var next = Object.assign({}, sts)
            next[preview] = Object.assign({}, next[preview] || {}, patch)
            stylePatch({ states: next }, key)
          }
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'states' },
              h('h4', null, '按钮四态', h('span', null, 'FR-6b · 预览只影响本元素')),
              seg([['base', '普通'], ['hover', '悬停'], ['active', '按下'], ['disabled', '禁用']], preview, function (v) { setPreview(v) }, 'uis-mini3'),
              colorField('背景色', cur.bg || '#2f5df0', function (c) { patchState({ bg: c }, preview + 'bg') }, 'st' + preview),
              colorField('文字色', cur.color || '#ffffff', function (c) { patchState({ color: c }, preview + 'tc') }, 'st' + preview),
              slider('缩放', cur.scale == null ? 1 : Math.round(cur.scale * 100), 80, 110, 1, function (v) { patchState({ scale: v / 100 }, preview + 'sc') }, '%'),
              seg(SHADOWS.map(function (x) { return [x[0], x[1]] }), cur.shadow || 'none', function (v) {
                patchState({ shadow: v === 'none' ? '' : v }, preview + 'sh')
              }, 'uis-mini3'),
              h('div', { className: 'uis-note' }, preview === 'base'
                ? '普通态就是按钮现在的样式；切到悬停/按下/禁用改的是那三个状态的覆盖值（没改过的状态看起来与普通态一样）。'
                : '正在预览「' + ({ hover: '悬停', active: '按下', disabled: '禁用' }[preview]) + '」态：画布上这个按钮已套用该状态；如果这态还没设过值，看起来会和普通态一样。'),
            ),
          )
        }
      } else {
        var fx = doc.fx || fxDefault('particle')
        var bgImg = doc.bgImg || null
        var themeAll = Object.assign({}, THEME_DEF, doc.theme || {})
        function themePatch(k, c) {
          var next = Object.assign({}, THEME_DEF, doc.theme || {})
          next[k] = c
          docPatch({ theme: next }, 'theme' + k)
        }

        function pickImage() {
          var input = document.createElement('input')
          input.type = 'file'
          input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
          input.style.display = 'none'
          input.setAttribute('data-uis-pick', '1')
          document.body.appendChild(input)
          input.onchange = function () {
            var file = input.files && input.files[0]
            if (!file) { input.remove(); return }
            if (file.size > 1.5 * 1024 * 1024) {
              tip('图片 ' + (file.size / 1048576).toFixed(1) + 'MB 太大（上限 1.5MB）：先压缩，或等 P3 外置 assets/')
              return
            }
            var reader = new FileReader()
            reader.onload = function () {
              docPatch({ bgImg: { src: String(reader.result), fit: 'cover', blur: 0, dim: 0 } }, 'bgimg')
              tip('背景图已加入（' + (file.size / 1024).toFixed(0) + 'KB）')
            }
            reader.readAsDataURL(file)
          }
          input.click()
        }
        right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'canvasbg' },
            h('h4', null, '画布背景', h('span', null, doc.w + ' × ' + doc.h)),
            h('div', { className: 'uis-drow' },
              colorField('背景色', doc.bg || '#ffffff', function (c) { docPatch({ bg: c }, 'cbg') }),
h('button', {
              className: 'uis-drop',
              title: '吸管取色：可从屏幕任意位置吸取颜色',
              onClick: function () {
                var ED = window.EyeDropper
                if (!ED) { tip('当前环境不支持系统吸管（需要 Chromium 95+）'); return }
                try {
                  new ED().open().then(function (r) {
                    if (r && r.sRGBHex) { docPatch({ bg: r.sRGBHex }, 'cbg'); tip('已吸取 ' + r.sRGBHex)
                    }
                  })['catch'](function () {})
                } catch (e) { tip('吸管打开失败：' + (e && e.message ? e.message : e)) }
              },
            }, '\u25C9'),
            ),
            h('div', { className: 'uis-swatches' },
              ['#ffffff', '#f6f8fc', '#eef3ff', '#0f1420', '#141a26', '#1c2330'].map(function (c, i) {
                return h('i', { key: i, className: 'uis-sw', style: { background: c }, onClick: function (event) { event.stopPropagation(); docPatch({ bg: c }, 'cbg' + c) } })
              }),
            ),
            h('div', { className: 'uis-note' }, '点空白处即可改画布；点元素则改元素自己的颜色。'),
          ),
          h(
            'div',
            { className: 'uis-sect', key: 'autojump' },
            h('h4', null, '本页自动跳转', h('span', null, 'FR-17 · 进入 N 秒')),
            h(
              'div',
              { className: 'uis-xrow' },
              h('input', { className: 'uis-hex', style: { width: '56px' }, type: 'number', min: 0, max: 120, step: 1, value: ((doc.auto && doc.auto.sec) || 0), onChange: function (ev) { var v = Math.max(0, Math.min(120, Number(ev.target.value) || 0)); docPatch({ auto: Object.assign({}, doc.auto || {}, { sec: v }) }, 'autosec') } }),
              h('span', null, '秒后跳到'),
              h(
                'select',
                { className: 'uis-sel', value: ((doc.auto && doc.auto.to) || ''), onChange: function (ev) { docPatch({ auto: Object.assign({}, doc.auto || {}, { to: ev.target.value }) }, 'autoto') } },
                h('option', { value: '' }, '（选择目标页）'),
                syncPages(doc).pages.map(function (q) { return h('option', { key: q.id, value: q.id }, q.name || '画布') }),
              ),
            ),
            h('div', { className: 'uis-note' }, '0 秒 = 不自动跳；只在导出后生效，编辑器里不会自己跳。'),
          ),
          h(
            'div',
            { className: 'uis-sect', key: 'bgimg' },
            h('h4', null, '背景图', h('span', null, 'FR-6a')),
            h('div', { className: 'uis-xrow' },
              h('span', null, bgImg ? '已设置背景图' : '未设置'),
              h('div', {
                className: 'uis-btn', style: { marginLeft: 'auto', height: '26px' },
                onClick: function (event) { event.stopPropagation(); pickImage() },
              }, bgImg ? '更换图片' : '上传图片'),
              bgImg ? h('div', {
                className: 'uis-btn', style: { height: '26px', marginLeft: '6px' },
                onClick: function (event) { event.stopPropagation(); docPatch({ bgImg: null }, 'bgimgclear') },
              }, '移除') : null,
            ),
            bgImg ? seg([['cover', '铺满'], ['tile', '平铺'], ['center', '居中']], bgImg.fit || 'cover', function (v) {
              docPatch({ bgImg: Object.assign({}, bgImg, { fit: v }) }, 'bgfit')
            }, 'uis-mini3') : null,
            bgImg ? slider('模糊', bgImg.blur || 0, 0, 16, 1, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { blur: v }) }, 'bgblur') }, 'px') : null,
            bgImg ? slider('明暗', bgImg.dim || 0, 0, 70, 1, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { dim: v }) }, 'bgdim') }, '%') : null,
            h('div', { className: 'uis-note' }, '图片会内联进项目（≤1.5MB）；更大的素材在 P3 导出时改为外置 assets/。'),
          ),
          h(
            'div',
            { className: 'uis-sect', key: 'theme' },
            h('h4', null, '主题色', h('span', null, 'FR-14 · 改一处全变')),
            colorField('主色', themeAll.main, function (c) { themePatch('main', c) }),
            colorField('次色', themeAll.sub, function (c) { themePatch('sub', c) }),
            colorField('背景', themeAll.bg, function (c) { themePatch('bg', c) }),
            colorField('文字', themeAll.text, function (c) { themePatch('text', c) }),
            h('div', { className: 'uis-note' }, '元素在「颜色与背景 → 引用主题色」里绑定；改这里的色值，所有引用它的元素一起变。导出时附主题清单。'),
          ),
          h(
            'div',
            { className: 'uis-sect', key: 'fx' },
            h('h4', null, '背景特效', h('span', null, 'Canvas 2D · 独立层')),
            h('div', { className: 'uis-fxg' },
              FX_NAMES.map(function (it) {
                return h('div', {
                  key: it[0],
                  className: doc.fx && doc.fx.name === it[0] ? 'on' : '',
                  onClick: function (event) {
                    event.stopPropagation()
                    var same = doc.fx && doc.fx.name === it[0]
                    docPatch({ fx: same ? null : Object.assign({}, fx, { name: it[0] }) }, 'fxname')
                  },
                }, it[1])
              }),
            ),
            slider('数量', fx.count == null ? 72 : fx.count, 6, 120, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { count: v }) }, 'fxcount') }, ''),
            slider('速度', fx.speed == null ? 60 : fx.speed, 0, 120, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { speed: v }) }, 'fxspeed') }, ''),
            slider('尺寸', fx.size == null ? 3 : fx.size, 1, 8, 0.5, function (v) { docPatch({ fx: Object.assign({}, fx, { size: v }) }, 'fxsize') }, 'px'),
            slider('特效缩放', fx.scl == null ? 100 : fx.scl, 50, 200, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { scl: v }) }, 'fxscl') }, '%'),
            slider('展开', fx.spread == null ? 50 : fx.spread, 0, 100, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { spread: v }) }, 'fxspread') }, '%'),
            slider('浓度', fx.op == null ? 60 : fx.op, 10, 100, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { op: v }) }, 'fxop') }, '%'),
            colorField('粒子色', fx.color || '#7aa2ff', function (c) { docPatch({ fx: Object.assign({}, fx, { color: c }) }, 'fxcolor') }),
            seg([['follow', '跟随吸引'], ['burst', '点击爆发']], fx.follow ? 'follow' : 'burst', function (k) {
              if (k === 'follow') docPatch({ fx: Object.assign({}, fx, { follow: !fx.follow }) }, 'fxfollow')
              else docPatch({ fx: Object.assign({}, fx, { burst: !fx.burst }) }, 'fxburst')
            }, 'uis-mini2'),
          ),
        )
      }

      right.push(
        h(
          'div',
          { className: 'uis-sect', key: 'anim' },
          h('h4', null, '动效', h('span', null, selected && selected.style && selected.style.anim ? '已应用 1 个' : '库 ' + ANIMS.length + ' 种')),
          selected && selected.style && selected.style.anim
            ? h(
                'div',
                { className: 'uis-animrow' },
                h(
                  'b',
                  { style: { fontWeight: 500 } },
                  (function () {
                    var a = ANIM_MAP[selected.style.anim]
                    var c = (doc.anims || []).filter(function (x) { return x.id === selected.style.anim })[0]
                    return a ? a.name : c ? c.name : selected.style.anim
                  })(),
                ),
                h('input', { className: 'uis-hex', style: { width: '56px', height: '24px' }, type: 'number', min: 100, max: 4000, step: 50, value: (selected.style.animDur || 600), onChange: function (ev) { var v = Math.max(100, Math.min(4000, Number(ev.target.value) || 600)); stylePatch({ animDur: v }, 'adur') } }),
                h('span', null, 'ms'),
                h('input', { className: 'uis-hex', style: { width: '50px', height: '24px' }, type: 'number', min: 0, max: 3000, step: 50, value: (selected.style.animDelay || 0), onChange: function (ev) { var v = Math.max(0, Math.min(3000, Number(ev.target.value) || 0)); stylePatch({ animDelay: v }, 'adelay') } }),
                h('span', null, '延迟ms'),
              )
            : null,
          selected && selected.style && selected.style.anim
            ? h('div', { className: 'uis-note', style: { marginTop: '6px' } }, '什么时候播（可同时开）')
            : null,
          selected && selected.style && selected.style.anim
            ? h(
                'div',
                { className: 'uis-tglrow' },
                h(
                  'button',
                  {
                    className: 'uis-tgl' + (selected.style.animEnter !== false ? ' on' : ''),
                    onClick: function () {
                      var en = selected.style.animEnter !== false
                      var ck = !!selected.style.animClick
                      if (en && !ck) return tip('至少要保留一种播放时机；两种都不要就点「移除动效」')
                      stylePatch({ animEnter: !en }, 'aent')
                    },
                  },
                  '进入时播放',
                ),
                h(
                  'button',
                  {
                    className: 'uis-tgl' + (selected.style.animClick ? ' on' : ''),
                    onClick: function () {
                      var en = selected.style.animEnter !== false
                      var ck = !!selected.style.animClick
                      if (!en && ck) return tip('至少要保留一种播放时机；两种都不要就点「移除动效」')
                      stylePatch({ animClick: !ck }, 'aclk')
                    },
                  },
                  '点击时播放',
                ),
                h(
                  'button',
                  {
                    className: 'uis-tgl' + (selected.style.animScroll ? ' on' : ''),
                    onClick: function () {
                      var sk = !!selected.style.animScroll
                      stylePatch({ animScroll: !sk }, 'ascl')
                    },
                  },
                  '滚动到才播',
                ),
              )
            : null,
          selected && selected.style && selected.style.anim
            ? h('div', { className: 'uis-note' }, '进入时：页面打开就播（循环类会一直循环）；点击时：点它才播一遍；两个都开 = 打开时播一次、之后每次点再播一遍。')
            : null,
          selected && selected.style && selected.style.anim
            ? h('div', { className: 'uis-dash', onClick: function () { removeAnim() } }, '移除动效')
            : null,
          h('div', { className: 'uis-dash', onClick: function () { setTab('anim') } }, selected ? '+ 添加动效' : '打开动效库'),
          h('div', { className: 'uis-note' }, '动效库 61 种（进入/强调/循环）+ 自定义；点顶栏「动效播放」可暂停。'),
        ),
      )

      var mlist = menu ? menuList() : []
      var mh = 40 + mlist.reduce(function (a, it) {
        return a + (it.sep ? 11 : it.head ? 18 : 26)
      }, 0)
      var mpos = menu
        ? {
            left: Math.max(6, Math.min(menu.x, window.innerWidth - 214 - 8)) + 'px',
            top: Math.max(6, Math.min(menu.y, window.innerHeight - mh - 8)) + 'px',
          }
        : null

      return h(
        'div',
        { className: 'uis' + (pv ? ' is-pv' : '') + (doc.w < 500 ? ' is-compact' : ''), ref: rootRef },
        h('style', { key: 'bstate' }, buttonStateCss(doc)),
        pick
          ? h(
              'div',
              {
                key: 'pickwrap',
                style: { position: 'fixed', inset: 0, zIndex: 69 },
                onPointerDown: function () { setPick(null) },
              },
              h(ColorPicker, { key: pick.key, pick: pick, recent: recent, onCommit: commitRecent }),
            )
          : null,
        menu
          ? h(
              'div',
              {
                key: 'ctxwrap',
                style: { position: 'fixed', inset: 0, zIndex: 59 },
                onPointerDown: function () { setMenu(null) },
                onContextMenu: function (ev) { ev.preventDefault(); setMenu(null) },
              },
              h(
                'div',
                {
                  className: 'uis-menu',
                  style: mpos,
                  onPointerDown: function (ev) { ev.stopPropagation() },
                },
                mlist.map(function (it, i) {
                  if (it.sep) return h('div', { key: 's' + i, className: 'sep' })
                  if (it.head) return h('div', { key: 'h' + i, className: 'mt' }, it.label)
                  return h(
                    'div',
                    { key: 'm' + i, className: 'mi', onClick: function () { doMenu(it.act) } },
                    h('span', null, it.label),
                    it.key ? h('em', null, it.key) : null,
                  )
                }),
              ),
            )
          : null,
        h(
          'div',
          { className: 'uis-top' },
          h(
            'div',
            { className: 'uis-brand' },
            h('div', { className: 'uis-logo' }, 'UI'),
            h('div', { className: 'uis-brandtext' }, h('b', null, 'UI 工作台'), h('span', null, '示例项目 / 数据面板 · ' + (doc.pageName || '画布'))),
          ),
          h(
            'div',
            { className: 'uis-pages' },
            doc.modal
              ? h(
                  'div',
                  { className: 'uis-modalbanner' },
                  h('b', null, '弹窗「' + (doc.pageName || '') + '」'),
                  h('span', { className: 'back', onClick: function () { backToPage() } }, '返回页面'),
                )
              : null,
            (doc.pages || []).map(function (p) {
              return h(
                'div',
                {
                  key: p.id,
                  className: 'uis-pagetab' + (p.modal ? ' modal' : '') + (p.id === doc.pageId ? ' on' : ''),
                  title: (p.name || '画布') + ' · ' + (p.w || 0) + '×' + (p.h || 0) + '（双击改名）',
                  onClick: function () { switchPage(p.id) },
                  onDoubleClick: function () { renamePage() },
                  onContextMenu: function (event) { event.preventDefault(); removePage(p.id) },
                },
                [
                  (p.modal ? '▣ ' : '') + (p.name || '画布'),
                  p.id === doc.pageId
                    ? h('span', { className: 'x', title: '删除这页（可撤销）', onClick: function (ev) { ev.stopPropagation(); removePage(p.id) } }, '×')
                    : null,
                ],
              )
            }),
          ),
          h('div', { className: 'uis-padd' },
            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 页面'),
            h('div', { className: 'uis-pagetab add', title: '新建弹窗（画布上的小确认窗）', onClick: function () { addModal() } }, '＋ 弹窗'),
          ),
          h('i', { className: 'uis-vline', style: { margin: '0 10px 0 4px', height: '16px' } }),
          h(
            'div',
            { className: 'uis-pills' },
            presets.map(function (item, i) {
              return h(
                'div',
                {
                  key: item[0],
                  className: 'uis-pill' + (i === pill ? ' on' : ''),
                  title: item[0] + ' ' + item[1] + ' × ' + item[2],
              onClick: function () {
                    setPill(i)
                    setCanvasSize(item[1], item[2], 'canvas' + i)
                    tip('画布已切到 ' + item[1] + ' × ' + item[2] + '（' + item[0] + '）')
                  },
                },
                h('em', null, item[0] + ' ' + item[1] + ' × ' + item[2]),
              )
            }),
            h('div', {
              className: 'uis-pill' + (pill < 0 ? ' on' : ''),
              onClick: function () { setPill(-1); tip('自定义：在左栏「画布」里填 W / H，或用画布尺寸输入框') },
            }, '+ 自定义'),
          ),
          h('div', { className: 'uis-spacer' }),
          h('div', { className: 'uis-btn', title: '撤销（Ctrl+Z）', onClick: undo }, '↶'),
          h('div', { className: 'uis-btn', title: '重做（Ctrl+Shift+Z）', onClick: redo }, '↷'),
          h('div', {
            className: 'uis-btn' + (playing ? ' on' : ''),
            title: '暂停/播放背景特效与动效',
            onClick: function () {
              setPlaying(!playing)
              tip(playing ? '动效已暂停：编辑不受影响' : '动效播放中')
            },
          }, playing ? '动效播放 · 开' : '动效播放 · 关'),
          h('div', { className: 'uis-btn pv' + (pv ? ' on' : ''), onClick: function () { togglePv() } }, pv ? '退出预览' : '预览'),
          h('div', { className: 'uis-btn primary', onClick: function () { openExport() } }, '导出包'),
        ),
        h(
          'div',
          { className: 'uis-body' },
          h(
            'div',
            { className: 'uis-left', style: { width: pw.l + 'px' }, title: '拖动右边缘可调宽，双击边缘复位', onPointerDown: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX > r.right - 12) dragPanel('l', ev) }, onDoubleClick: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX > r.right - 12) resetPanel('l') } },
            h(
              'div',
              { className: 'uis-tabs' },
              TABS.map(function (item) {
                return h(
                  'div',
                  {
                    key: item[0],
                    className: 'uis-tab' + (tab === item[0] ? ' on' : ''),
                    onClick: function () { setTab(item[0]) },
                  },
                  item[1],
                )
              }),
            ),
            tab === 'anim'
              ? h('input', {
                  className: 'uis-search',
                  style: { margin: '8px 10px 0', flex: '0 0 auto' },
                  placeholder: '搜索动效，如「淡入」「旋转」',
                  value: animQ,
                  onChange: function (event) { setAnimQ(event.target.value) },
                })
              : null,
            h('div', {
              className: 'uis-lscroll',
onClick: onLeftClick,
onDoubleClick: onLayerDblClick,
onInput: onLeftInput,
onDragStart: onLayerDragStart,
onDragOver: onLayerDragOver,
onDrop: onLayerDrop,
              dangerouslySetInnerHTML: {
                __html:
                  tab === 'pre'
                ? presetPanelHtml(doc)
                : tab === 'comp'
                    ? LEFT.comp + catPanelHtml(doc)
                    : tab === 'anim'
                    ? animPanelHtml({
                        q: animQ,
                        favs: doc.favAnims || [],
                        recent: doc.recentAnims || [],
                        expanded: expanded,
                      })
                    : tab === 'layer'
                    ? layerPanelHtml({ doc: doc, sel: sel, multi: multi , grpSel: grpSel })
                    : minePanelHtml({ customs: doc.anims || [], favs: doc.favAnims || [] }),
              },
            }),
            h(
              'div',
              { className: 'uis-lfoot' },
              h('div', { className: 'uis-h' }, '画布', h('small', null, doc.w + ' × ' + doc.h)),
              h(
                'div',
                { className: 'uis-f2' },
                numField('W', doc.w, function (v) { setPill(-1); setCanvasSize(v, doc.h, 'cw') }, 'px'),
                numField('H', doc.h, function (v) { setPill(-1); setCanvasSize(doc.w, v, 'ch') }, 'px'),
              ),
            ),
          ),
          h(
            'div',
            { className: 'uis-stage' },
            h(
              'div',
              { className: 'uis-stagebar' },
              h('span', null, h('b', null, '自动保存'), saved ? ' · 已存 ' + saved : ' · 本机存储'),
              h('span', null, '吸附对齐 · 开'),
              h('span', null, '网格 · 关'),
              h('span', { style: { marginLeft: 'auto' } }, '画布 ' + doc.w + ' × ' + doc.h + ' · ', Math.round(scale * 100) + '%'),
            ),
            h(
              'div',
              {
                className: 'uis-canvaswrap',
                ref: wrapRef,
                onPointerDown: startMarquee,
                onContextMenu: openMenu,
              },
              h(
                'div',
                { className: 'uis-canvasbox', style: { width: Math.round(doc.w * scale) + 'px', height: Math.round(doc.h * scale) + 'px', transform: 'translate(' + pan.x + 'px,' + pan.y + 'px)' } },
                h(
                  'div',
                  {
                    className: 'uis-canvas' + (playing ? '' : ' nomotion'),
                    style: {
                      width: doc.w + 'px',
                      height: doc.h + 'px',
                      transform: 'scale(' + scale + ')',
                      background: doc.bg || '#ffffff',
                    },
                  },
                  doc.bgImg && doc.bgImg.src
                    ? h(
                        'div',
                        {
                          className: 'uis-bgimg',
                          style: {
                            backgroundImage: 'url(' + doc.bgImg.src + ')',
                            backgroundSize: doc.bgImg.fit === 'tile' ? 'auto' : doc.bgImg.fit === 'center' ? 'contain' : 'cover',
                            backgroundPosition: (doc.bgImg.px == null ? 50 : doc.bgImg.px) + '% ' + (doc.bgImg.py == null ? 50 : doc.bgImg.py) + '%',
                            transform: 'scale(' + ((doc.bgImg.scale || 100) / 100) + ')',
                            backgroundRepeat: doc.bgImg.fit === 'tile' ? 'repeat' : 'no-repeat',
                            filter: 'blur(' + (doc.bgImg.blur || 0) + 'px)',
                          },
                        },
                        h('div', { className: 'dim', style: { opacity: (doc.bgImg.dim || 0) / 100 } }),
                      )
                    : null,
                  doc.fx && doc.fx.name && playing
                    ? h(FxCanvas, { fx: doc.fx, w: doc.w, h: doc.h, scale: scale })
                    : null,
                  doc.els.map(function (e) {
                    var kids = e.kind === 'group' && e.props && e.props.kids ? e.props.kids : null
                    var animS = e.style || {}
                    var hasAnim = !!animS.anim
                    var clickAnim = hasAnim && !!animS.animClick
                    var enterAnim = hasAnim && animS.animEnter !== false
                    var playN = playKey[e.id] || 0
                    var showAnimNow = enterAnim || playN > 0
                    var shown = showAnimNow
                      ? e
                      : Object.assign({}, e, { style: Object.assign({}, animS, { _noAnim: true }) })
                    // CR-22：元素自己的背景特效层（在元素内部、内容下层）
                    var eFx = e.fx && e.fx.name && playing
                      ? h(FxCanvas, { key: e.id + '#efx', fx: e.fx, w: e.w, h: e.h, scale: scale, cls: 'uis-efx' })
                      : null
                    var kidNodes = kids
                      ? kids.map(function (k) {
                          return h('div', {
                            key: k.id,
                            className: 'uis-el is-kid' + (enter === e.id ? ' is-live' : '') +
                              (sel === k.id ? ' is-kid-sel' : ''),
                            'data-el': k.id,
                            style: elStyle(k, doc.theme),
                            onPointerDown: function (event) {
                              if (enter !== e.id) return
                              event.stopPropagation()
                              beginGesture(event, 'move')
                            },
                            dangerouslySetInnerHTML: { __html: innerHTML(k) },
                          })
                        })
                      : null
                    var bodyNode = kids
                      ? null
                      : h('div', { key: 'body', className: 'uis-el-body', dangerouslySetInnerHTML: { __html: innerHTML(e) } })
                    return h(
                      'div',
                      {
                        key: e.id + '#' + playN,
                        className:
                          'uis-el' +
                          (sel === e.id ? ' is-sel' : '') +
                          (multi.indexOf(e.id) >= 0 ? ' is-msel' : '') +
                          (kids ? ' is-group' : '') +
                          (kids && enter === e.id ? ' is-entered' : '') +
                          ((e.style || {}).hidden ? ' is-hidden' : '') +
                          (eFx ? ' has-efx' : '') +
                          (e.kind === 'button' && sel === e.id && preview !== 'base' ? ' is-preview-' + preview : ''),
                        'data-el': e.id,
                        'data-kind': e.kind,
                        'data-expand': e.expand && e.expand.page ? e.expand.page : undefined,
                        style: elStyle(shown, doc.theme),
                        onPointerDown: function (event) {
                          if (clickAnim) playAnim(e.id)
                          if (pv) { event.stopPropagation(); event.preventDefault(); previewAct(e); return }
                          if (event.shiftKey || event.ctrlKey || event.metaKey) {
                            event.preventDefault()
                            event.stopPropagation()
                            if (event.ctrlKey || event.metaKey) removeFromMulti(e.id)
                            else addToMulti(e.id)
                            return
                          }
                          setMulti([])
                          beginGesture(event, 'move')
                        },
                        onDoubleClick: function (event) {
                          event.stopPropagation()
                          if (kids) {
                            // 双击整体 = 进入内部，之后点里面的成员可单独选中/拖动
                            setEnter(e.id)
                            setSel(e.id)
                            setMulti([])
                            tip('已进入整体：点里面任一成员可单独编辑，按 Esc 退出')
                            return
                          }
                          startEdit(e)
                        },
                      },
                      eFx
                        ? (kidNodes ? [eFx].concat(kidNodes) : [eFx, bodyNode])
                        : (kidNodes || [bodyNode]),
                    )
                  }),
                  marq
                    ? h('div', {
                        key: 'marq',
                        className: 'uis-marq',
                        style: { left: marq.x + 'px', top: marq.y + 'px', width: marq.w + 'px', height: marq.h + 'px' },
                      })
                    : null,
                  edit
                    ? h('textarea', {
                        key: 'edit-inline',
                        className: 'uis-edit',
                        autoFocus: true,
                        defaultValue: edit.val,
                        style: {
                          left: edit.left + 'px',
                          top: edit.top + 'px',
                          width: edit.w + 'px',
                          minHeight: edit.h + 'px',
                          fontSize: edit.fs + 'px',
                          lineHeight: 1.4,
                          textAlign: edit.align,
                          resize: 'none',
                          overflow: 'hidden',
                        },
                        onPointerDown: function (event) { event.stopPropagation() },
                        onBlur: function (event) {
                          var t = event.target.value
                          var ed = edit
                          var needH = Math.max(ed.h, Math.ceil(event.target.scrollHeight) + 8)
                          setEdit(null)
                          if (t !== ed.val) propPatch(ed.id, ed.key, t, 'ie')
                          if (needH > ed.h + 1) { try { patchEl(ed.id, { h: needH }) } catch (err) {} }
                        },
                        onKeyDown: function (event) {
                          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) event.target.blur()
                          else if (event.key === 'Escape') { event.target.value = edit.val; event.target.blur() }
                        },
                      })
                    : null,
                  doc.els.filter(function (e) { return e.kind === 'container' }).map(function (e) {                    var n = doc.els.filter(function (k) { return k.parent === e.id }).length
                    return h(
                      'div',
                      {
                        key: 'ct-' + e.id,
                        className: 'uis-ctag',
                        style: { left: e.x + 'px', top: Math.max(0, e.y - 18) + 'px' },
                        onPointerDown: function (event) { event.stopPropagation(); setSel(e.id) },
                        title: '选中容器可设排版',
                      },
                      '容器 ' + n + ' 个 · ' + e.w + '×' + e.h,
                    )
                  }),
                  selected
                    ? h(
                        'div',
                        {
                          className: 'uis-selbox',
                          style: {
                            left: selected.x + 'px',
                            top: selected.y + 'px',
                            width: selected.w + 'px',
                            height: selected.h + 'px',
                          },
                        },
                        h('div', { className: 'lbl' }, selected.name + ' · ' + selected.w + '×' + selected.h),
                        ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(function (dir) {
                          return h('div', {
                            key: dir,
                            className: 'uis-hd',
                            'data-d': dir,
                            onPointerDown: function (event) {
                              event.stopPropagation()
                              beginGesture(event, 'resize', dir)
                            },
                          })
                        }),
                      )
                    : null,
                  polyHandles
                    ? h(
                        'div',
                        { key: 'vtx', className: 'uis-vtxwrap' },
                        polyHandles.verts.map(function (v) {
                          return h('div', {
                            key: 'v' + v.i,
                            className: 'uis-vtx',
                            title: '拖动改这个顶点；右键删除',
                            style: {
                              left: (v.x - polyHandles.size / 2) + 'px',
                              top: (v.y - polyHandles.size / 2) + 'px',
                              width: polyHandles.size + 'px',
                              height: polyHandles.size + 'px',
                            },
                            onPointerDown: function (event) { beginVertex(event, v.i) },
                            onContextMenu: function (event) {
                              event.preventDefault()
                              event.stopPropagation()
                              delPolyPoint(selected.id, v.i)
                            },
                          })
                        }).concat(polyHandles.mids.map(function (m) {
                          return h('div', {
                            key: 'm' + m.i,
                            className: 'uis-vtx add',
                            title: '点一下，在这条边上加一个顶点',
                            style: {
                              left: (m.x - polyHandles.msize / 2) + 'px',
                              top: (m.y - polyHandles.msize / 2) + 'px',
                              width: polyHandles.msize + 'px',
                              height: polyHandles.msize + 'px',
                            },
                            onPointerDown: function (event) {
                              event.preventDefault()
                              event.stopPropagation()
                              addPolyPoint(selected.id)
                            },
                          })
                        })),
                      )
                    : null,
                  guide && guide.v != null
                    ? h('div', { className: 'uis-guide v', style: { left: guide.v + 'px' } })
                    : null,
                  guide && guide.hz != null
                    ? h('div', { className: 'uis-guide hz', style: { top: guide.hz + 'px' } })
                    : null,
                ),
                h(
                  'div',
                  { className: 'uis-zoombadge' },
                  h('b', { className: 'zbtn', title: '缩小（或 Alt+滚轮）', onClick: function () { setZoom(Math.max(0.2, Math.round(((scaleRef.current || 1) - 0.1) * 100) / 100)) } }, '－'),
                  h('span', null, Math.round(scale * 100) + '%'),
                  h('b', { className: 'zbtn', title: '放大（或 Alt+滚轮）', onClick: function () { setZoom(Math.min(3, Math.round(((scaleRef.current || 1) + 0.1) * 100) / 100)) } }, '＋'),
                  h('b', { className: 'zbtn', title: '适应窗口（并居中）', onClick: function () { setZoom(null); setPan({ x: 0, y: 0 }) } }, '适应窗口'),
                ),
              ),
            ),
          ),
          h('div', { className: 'uis-right', style: { width: pw.r + 'px' }, title: '左右拖动左边缘可调宽，双击边缘复位', onPointerDown: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX < r.left + 12) dragPanel('r', ev) }, onDoubleClick: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX < r.left + 12) resetPanel('r') } }, (function () {
        var pk = selected ? 'el-' + selected.id : 'doc'
        return right.map(function (el, i) { return React.cloneElement(el, { key: pk + '-' + i + '-' + (el.key || 's') }) })
      })()),
        ),
        h(
          'div',
          { className: 'uis-status' },
          h('span', null, h('span', { className: 'dot' + (dirty ? ' dirty' : '') }), dirty ? '保存中…' : saved ? '已保存 ' + saved : '已保存'),
          h('span', null, selected ? '选中：' + selected.name : '未选中'),
          h('span', null, '元素 ' + doc.els.length + ' 个'),
          h('span', null, '撤销 ' + pastRef.current.length + ' 步'),
          h('span', { className: 'r' }, h('span', null, 'P4 · 图层组/动效时机/预设/导出'), h('span', null, '画布 ' + doc.w + ' × ' + doc.h), h('span', null, '需求 v1.19 · UI 稿 v0.14')),
        ),
        pvPop
          ? h(
              'div',
              { className: 'uis-popwrap ' + (pvPop.mode || 'dropdown') },
              pvPop.mask ? h('div', { className: 'uis-popback', onClick: function () { closeExpand() } }) : null,
              h(
                'div',
                { className: 'uis-pop ' + (pvPop.mode || 'dropdown'), style: popStyle(pvPop), onClick: function (event) { event.stopPropagation() } },
                h('div', { className: 'uis-popx', onClick: function () { closeExpand() } }, '×'),
                h('div', { className: 'uis-popin', dangerouslySetInnerHTML: { __html: pageHtmlOf(pvPop.page, doc.theme) } }),
              ),
            )
          : null,
        exp.open
          ? h(
              'div',
              { className: 'uis-modal', onClick: function () { setExp(function (p) { return Object.assign({}, p, { open: false }) }) } },
              h(
                'div',
                { className: 'uis-mcard', onClick: function (event) { event.stopPropagation() } },
                h('h3', null, '导出为 HTML 包（单文件多页）'),
                h('div', { className: 'sub' }, '双击 index.html 即可在浏览器打开；不联网、不依赖任何库。'),
            h('div', { className: 'sub', style: { marginTop: '6px', color: '#9fd0ff' } }, '会在该目录里新建文件夹「' + (exp.sub || autoSubFolder()) + '」，全部文件都放进去，不会散落到目录外。'),
                h(
                  'div',
                  { className: 'row' },
                  h('b', null, '导出目录'),
                  h('input', {
                    value: exp.dir,
                    placeholder: '默认：桌面\\dsh-ui-studio-导出',
                    onChange: function (event) {
                      var v = event.target.value
                      setExp(function (p) { return Object.assign({}, p, { dir: v }) })
                    },
                  }),
                  h('button', { className: 'uis-drop', title: '选择文件夹（系统对话框）', onClick: function () { pickExportDir() } }, '📂'),
                ),
                h(
                  'div',
                  { className: 'row' },
                  h('b', null, '包含项'),
                  h(
                    'div',
                    { className: 'uis-expopts' },
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: (exp.opts || {}).preview !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { preview: v }) }) })
                        },
                      }),
                      h('span', null, 'preview.png 截图'),
                    ),
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: (exp.opts || {}).spec !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { spec: v }) }) })
                        },
                      }),
                      h('span', null, '规范.json'),
                    ),
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: (exp.opts || {}).readme !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { readme: v }) }) })
                        },
                      }),
                      h('span', null, '说明.md'),
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'list' },
                  h('div', null, h('span', null, '✓ index.html'), h('i', null, '界面本体（内联样式）')),
                  h('div', null, h('span', null, '✓ assets/'), h('i', null, doc.bgImg && doc.bgImg.src ? '1 张背景图' : '本轮无素材')),
                  h('div', null, h('span', null, '✓ preview.png'), h('i', null, '画布截图')),
                  h('div', null, h('span', null, '✓ 规范.json'), h('i', null, '尺寸/颜色/主题色/元素清单')),
                  h('div', null, h('span', null, '✓ 说明.md'), h('i', null, '怎么用 + 限制')),
                ),
                exp.msg ? h('div', { className: 'msg' + (/失败/.test(exp.msg) ? ' err' : '') }, exp.msg) : null,
                exp.done
                  ? h(
                      'div',
                      { className: 'uis-expdone' },
                      h('code', null, exp.done),
                      h(
                        'span',
                        {
                          className: 'uis-btn',
                          onClick: function () {
                            fetch('/dsh-ui-studio/open-folder', {
                              method: 'POST',
                              headers: { 'content-type': 'application/json' },
                              body: JSON.stringify({ dir: exp.done }),
                            })
                              .then(function (r) { return r.json() })
                              .then(function (j) {
                                if (j && j.ok) tip('已在资源管理器里打开导出目录')
                                else tip('打开失败：' + ((j && j.message) || '宿主没回'))
                              })
                              .catch(function (e) { tip('打开失败：' + String(e && e.message || e)) })
                          },
                        },
                        '打开文件夹',
                      ),
                    )
                  : null,
                h(
                  'div',
                  { className: 'foot' },
                  h('div', { className: 'uis-btn', onClick: function () { setExp(function (p) { return Object.assign({}, p, { open: false }) }) } }, '关闭'),
                  h('div', { className: 'uis-btn primary', onClick: function () { runExport() } }, exp.busy ? '正在导出…' : '开始导出'),
                ),
              ),
            )
          : null,
        notice ? h('div', { className: 'uis-toast' }, notice) : null,
      )
    }
