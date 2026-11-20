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