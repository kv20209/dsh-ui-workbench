    var lb = gmBox.querySelector('.uis-gm-h b')
    if (lb) lb.textContent = GEN_SHORT[gmVal] || gmVal
    gmBox.classList.add('open')
  }
  tip('生成方式已切换为「' + (GEN_LABEL[gmVal] || gmVal) + '」')
  return
}
var probeBtn = event.target.closest ? event.target.closest('[data-ai-probe]') : null
if (probeBtn) {
  event.stopPropagation()
  aiProbeRun()
  return
}
var testBtn = event.target.closest ? event.target.closest('[data-ai-test]') : null
if (testBtn) {
  event.stopPropagation()
  aiTestRun()
  return
}
var fillBtn = event.target.closest ? event.target.closest('[data-ai-fill]') : null
if (fillBtn) {
  event.stopPropagation()
  aiFillCfg(fillBtn.getAttribute('data-ai-fill'), fillBtn.getAttribute('data-ai-val'), fillBtn.getAttribute('data-ai-base'))
  return
}
var act = event.target.closest ? event.target.closest('[data-lay-act]') : null
if (act) {
  event.stopPropagation()
  var lid = act.getAttribute('data-lay-id')
  var what = act.getAttribute('data-lay-act')
  if (what === 'bind') { bindSelection(); return }
  if (what === 'unbind') { if (selRef.current) unbindGroup(selRef.current); return }
  if (what === 'del') { removeSelected(); return }
  if (what === 'mkgrp') { layGroupNew(); return }
  if (what === 'tgl') { layGroupToggle(lid); return }
  if (what === 'gdel') { layGroupDelete(lid); return }
  if (what === 'ugroup') { layDetach([lid]); return }
  var target = null
  ;(docRef.current.els || []).forEach(function (e) { if (e.id === lid) target = e })
  if (target && what === 'eye') {
    var st = Object.assign({}, target.style || {})
    st.hidden = !st.hidden
    patchEl(lid, { style: st })
    tip(st.hidden ? '已设为编辑时隐藏（导出照常显示）' : '已恢复显示')
  }
  return
}
var lrow = event.target.closest ? event.target.closest('[data-lay-el]') : null
if (lrow) {
  var pid = lrow.getAttribute('data-lay-page')
  var eid = lrow.getAttribute('data-lay-el')
  if (pid && pid !== docRef.current.pageId) switchPage(pid)
  if (event.shiftKey) {
    // Shift 点行：把当前选中项也带上，再切换这一行（否则永远只能选出 1 个）
    var cur0 = selRef.current
    if (cur0 && cur0 !== eid && (multiRef.current || []).indexOf(cur0) < 0) toggleMulti(cur0)
    toggleMulti(eid)
  } else {
    setSel(eid)
    setMulti([])
    // 点的是整体里的成员 → 同时进入该整体，画布上可直接拖动这个成员
    var kh0 = findKid(eid)
    setEnter(kh0 ? kh0.group.id : null)
  }
  return
}
var grow = event.target.closest ? event.target.closest('[data-lay-grp]') : null
if (grow) {
  var gid0 = grow.getAttribute('data-lay-grp')
  if (event.target.closest && event.target.closest('.uis-lname')) { layGroupRename(gid0); return }
  setSel(null)
  setMulti([])
  setEnter(null)
  var nowC = Date.now()
  if (lastGrpClick.id === gid0 && nowC - lastGrpClick.t < 450) {
    lastGrpClick = { id: '', t: 0 }
    layGroupSelect(gid0)
    return
  }
  lastGrpClick = { id: gid0, t: nowC }
  setGrpSel(gid0)
  tip('已选中组「' + ((docRef.current.layGroups || []).filter(function (g) { return g.id === gid0 })[0] || {}).name + '」；双击组行可全选组内元素，点名字可改名')
  return
}
var lpage = event.target.closest ? event.target.closest('[data-lay-page]') : null
if (lpage) {
  var tpid = lpage.getAttribute('data-lay-page')
  if (tpid && tpid !== docRef.current.pageId) switchPage(tpid)
  return
}
        var cact = event.target.closest ? event.target.closest('[data-cat-act]') : null
        if (cact) {
          var ca = cact.getAttribute('data-cat-act')
          if (ca === 'save') { saveAsCat(); return }
          if (ca === 'put') { putCat(cact.getAttribute('data-cat')); return }
        }
        var pact = event.target.closest ? event.target.closest('[data-preset-act]') : null
        if (pact) {
          var action = pact.getAttribute('data-preset-act')
          if (event.target.closest('[data-add]') && action !== 'save') { /* 卡片内操作优先 */ }
          if (action === 'save') { saveAsPreset(); return }
          if (action === 'rename') { renamePreset(pact.getAttribute('data-pid')); return }
          if (action === 'update') { updatePreset(pact.getAttribute('data-pid')); return }
          if (action === 'del') { deletePreset(pact.getAttribute('data-pid')); return }
        }
        var add = event.target.closest ? event.target.closest('[data-add]') : null
        if (add) { addElement(add.getAttribute('data-add')); return }
        var al = event.target.closest ? event.target.closest('[data-align]') : null
        if (al) {
          var cur = null
          docRef.current.els.forEach(function (e) { if (e.id === selRef.current) cur = e })
          if (!cur || cur.kind !== 'container') { tip('先在画布上选中一个容器，再点横排/纵排/网格'); return }
          var dir = al.getAttribute('data-align')
          pastRef.current.push(JSON.stringify(docRef.current))
          var next = docRef.current.els.map(function (e) {
            return e.id === cur.id ? Object.assign({}, e, { props: Object.assign({}, e.props || {}, { dir: dir }) }) : e
          })
          setDoc(Object.assign({}, docRef.current, { els: layoutIn(next, cur.id) }))
          setDirty(true)
          tip('容器已改为' + ({ row: '横向排列', col: '纵向排列', grid: '等分网格' }[dir]))
          return
        }

        var favB = event.target.closest ? event.target.closest('[data-fav]') : null
        if (favB) {
          event.stopPropagation()
          var fid = favB.getAttribute('data-fav')
          var fl = (docRef.current.favAnims || []).slice()
          var at = fl.indexOf(fid)
          if (at >= 0) fl.splice(at, 1)
          else fl.push(fid)
          docPatch({ favAnims: fl })
          return
        }
        var animB = event.target.closest ? event.target.closest('[data-anim]') : null
        if (animB) { applyAnim(animB.getAttribute('data-anim')); return }
        var catB = event.target.closest ? event.target.closest('[data-cat]') : null
        if (catB) {
          var ck = catB.getAttribute('data-cat')
          setExpanded(function (prev) {
            var nx = Object.assign({}, prev)
            nx[ck] = !nx[ck]
            return nx
          })
          return
        }
        var custB = event.target.closest ? event.target.closest('[data-cust]') : null
        if (custB) { applyAnim(custB.getAttribute('data-cust')); return }
        var custDel = event.target.closest ? event.target.closest('[data-custdel]') : null
        if (custDel) {
          var did = custDel.getAttribute('data-custdel')
          docPatch({ anims: (docRef.current.anims || []).filter(function (c) { return c.id !== did }) })
          tip('已删除自定义动效')
          return
        }
        var newB = event.target.closest ? event.target.closest('[data-newanim]') : null
        if (newB) { newAnim(); return }
        var impB = event.target.closest ? event.target.closest('[data-impanim]') : null
        if (impB) { importAnims(); return }
        var expB = event.target.closest ? event.target.closest('[data-expanim]') : null
        if (expB) { exportAnims(); return }
      }

      function moveElToPage(elId, pageId) {
  var cur = syncPages(docRef.current)
  if (!elId || !pageId || pageId === cur.pageId) return
  var moving = null
  var rest = (cur.els || []).filter(function (e) { if (e.id === elId) { moving = e; return false } return true })
  if (!moving) return
  var pages = cur.pages.map(function (p) {
    if (p.id === cur.pageId) return Object.assign({}, p, { els: rest })
    if (p.id === pageId) return Object.assign({}, p, { els: (p.els || []).concat([moving]) })