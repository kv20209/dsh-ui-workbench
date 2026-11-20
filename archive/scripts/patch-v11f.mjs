import fs from "node:fs"

const P = "plugin/client.js"
let s = fs.readFileSync(P, "utf8").replace(/^\uFEFF/, "")

function rep(a, b) {
  if (s.includes(a)) { s = s.replace(a, b); return }
  const norm = (t) => t.split("\n").map((l) => l.replace(/^[ \t]+/, "")).join("\n")
  const lines = s.split("\n")
  const al = a.split("\n")
  const target = norm(a)
  for (let i = 0; i + al.length <= lines.length; i++) {
    const seg = lines.slice(i, i + al.length)
    if (norm(seg.join("\n")) === target) {
      const out = b.split("\n")
      lines.splice(i, al.length, ...out)
      s = lines.join("\n")
      return
    }
  }
  throw new Error("missing: " + a.split("\n")[0].slice(0, 80))
}

// 1) 左栏新增「图层」页签
rep("['mine', '我的'],", "['mine', '我的'],\n['layer', '图层'],")

// 2) 图层树渲染函数（插在 var LEFT = { 之前）
const panelFn = `
      function layerPanelHtml(o) {
        var doc = o.doc
        var selId = o.sel
        var esc = function (v) {
          return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
          })
        }
        var badge = function (e) {
          var st = e.style || {}
          var lk = st.link || {}
          var out = ''
          if (lk.mode === 'page') out += '<i class="uis-lbdg p" title="点击跳页">↗</i>'
          if (lk.mode === 'url') out += '<i class="uis-lbdg u" title="打开网址">⌁</i>'
          if (lk.mode === 'scroll') out += '<i class="uis-lbdg s" title="滚动到元素">⇣</i>'
          if (lk.on === 'clicks') out += '<i class="uis-lbdg n" title="点满次数才生效">' + (lk.n || 3) + '×</i>'
          return out
        }
        var cur = null
        ;(doc.pages || []).forEach(function (p) { if (p.id === doc.pageId) cur = p })
        var rowEl = function (e, pageId) {
          var st = e.style || {}
          var lk = st.link || {}
          var to = ''
          if (lk.mode === 'page' && lk.page) {
            var nm = lk.page
            ;(doc.pages || []).forEach(function (p) { if (p.id === lk.page) nm = p.name })
            to = ' → ' + nm
          }
          return (
            '<div class="uis-lrow el' + (e.id === selId ? ' on' : '') + (st.hidden ? ' hide' : '') + '" data-lay-el="' + e.id + '" data-lay-page="' + pageId + '" draggable="true" title="' + esc((e.name || '元素') + to) + '">' +
              '<b class="uis-lico">' + esc((e.name || '元素').slice(0, 1)) + '</b>' +
              '<span class="uis-lname">' + esc(e.name || '元素') + '</span>' +
              badge(e) +
              '<i class="uis-lyi' + (st.hidden ? ' off' : '') + '" data-lay-act="eye" data-lay-id="' + e.id + '" title="编辑时隐藏（导出照常显示）">' + (st.hidden ? '◌' : '◉') + '</i>' +
              '<i class="uis-lyi' + (st.locked ? ' lock' : '') + '" data-lay-act="lock" data-lay-id="' + e.id + '" title="锁定：不能拖动缩放，仍可选中改属性">' + (st.locked ? '🔒' : '🔓') + '</i>' +
            '</div>'
          )
        }
        var curEls = (cur && cur.els) || []
        var html = '<div class="uis-lhead">画布 ' + (doc.w || 0) + ' × ' + (doc.h || 0) + '<span>' + curEls.length + ' 个元素</span></div>'
        html += '<div class="uis-lpage" data-lay-page="' + (doc.pageId || '') + '">' +
          '<span class="uis-lpname">' + esc(doc.pageName || '画布') + '</span><i class="uis-lcnt">' + curEls.length + '</i></div>'
        curEls.slice().reverse().forEach(function (e) { html += rowEl(e, doc.pageId) })
        if (!curEls.length) html += '<div class="uis-lempty">这页还没有元素</div>'
        var others = (doc.pages || []).filter(function (p) { return p.id !== doc.pageId })
        if (others.length) {
          html += '<div class="uis-lsub">其他页面（把元素拖上去＝移到那页）</div>'
          others.forEach(function (p) {
            html += '<div class="uis-lpage other" data-lay-page="' + p.id + '"><span class="uis-lpname">' + esc(p.name || '画布') + '</span><i class="uis-lcnt">' + ((p.els || []).length) + '</i></div>'
          })
        }
        html += '<div class="uis-lnote">拖动行可换归属：拖到别的页面＝移过去；点行＝选中并跳到它所在画布。◉/◌ 编辑隐藏，🔒 锁定。</div>'
        return html
      }

`
rep("var LEFT = {", panelFn + "var LEFT = {")

// 3) 左栏内容分支
rep(
  ": minePanelHtml({ customs: doc.anims || [], favs: doc.favAnims || [] }),",
  ": tab === 'layer'\n                    ? layerPanelHtml({ doc: doc, sel: sel })\n                    : minePanelHtml({ customs: doc.anims || [], favs: doc.favAnims || [] }),",
)

// 4) 图层行点击：选中 / 眼睛 / 锁
rep(
  "function onLeftClick(event) {",
  [
    "function onLeftClick(event) {",
    "var act = event.target.closest ? event.target.closest('[data-lay-act]') : null",
    "if (act) {",
    "  event.stopPropagation()",
    "  var lid = act.getAttribute('data-lay-id')",
    "  var what = act.getAttribute('data-lay-act')",
    "  var target = null",
    "  ;(docRef.current.els || []).forEach(function (e) { if (e.id === lid) target = e })",
    "  if (target) {",
    "    var st = Object.assign({}, target.style || {})",
    "    if (what === 'eye') st.hidden = !st.hidden",
    "    else st.locked = !st.locked",
    "    patchEl(lid, { style: st })",
    "    tip(what === 'eye' ? (st.hidden ? '已设为编辑时隐藏（导出照常显示）' : '已恢复显示') : (st.locked ? '已锁定：能选中改属性，不能拖动' : '已解锁'))",
    "  }",
    "  return",
    "}",
    "var lrow = event.target.closest ? event.target.closest('[data-lay-el]') : null",
    "if (lrow) {",
    "  var pid = lrow.getAttribute('data-lay-page')",
    "  var eid = lrow.getAttribute('data-lay-el')",
    "  if (pid && pid !== docRef.current.pageId) switchPage(pid)",
    "  setSel(eid)",
    "  return",
    "}",
    "var lpage = event.target.closest ? event.target.closest('[data-lay-page]') : null",
    "if (lpage) {",
    "  var tpid = lpage.getAttribute('data-lay-page')",
    "  if (tpid && tpid !== docRef.current.pageId) switchPage(tpid)",
    "  return",
    "}",
    "var add = ",
  ].join("\n"),
)

// 5) 拖拽换归属
rep(
  "function onLeftInput(event) {",
  [
    "function moveElToPage(elId, pageId) {",
    "  var cur = syncPages(docRef.current)",
    "  if (!elId || !pageId || pageId === cur.pageId) return",
    "  var moving = null",
    "  var rest = (cur.els || []).filter(function (e) { if (e.id === elId) { moving = e; return false } return true })",
    "  if (!moving) return",
    "  var pages = cur.pages.map(function (p) {",
    "    if (p.id === cur.pageId) return Object.assign({}, p, { els: rest })",
    "    if (p.id === pageId) return Object.assign({}, p, { els: (p.els || []).concat([moving]) })",
    "    return p",
    "  })",
    "  pastRef.current.push(JSON.stringify(docRef.current))",
    "  setDocSilent(withPage(Object.assign({}, cur, { pages: pages }), cur.pageId))",
    "  tip('已把「' + moving.name + '」移到另一页')",
    "}",
    "",
    "function onLayerDragStart(event) {",
    "  var row = event.target.closest ? event.target.closest('[data-lay-el]') : null",
    "  if (!row) return",
    "  try { event.dataTransfer.setData('text/plain', row.getAttribute('data-lay-el')) } catch (e) {}",
    "  event.dataTransfer.effectAllowed = 'move'",
    "}",
    "",
    "function onLayerDragOver(event) {",
    "  var page = event.target.closest ? event.target.closest('[data-lay-page]') : null",
    "  if (!page) return",
    "  event.preventDefault()",
    "  event.dataTransfer.dropEffect = 'move'",
    "}",
    "",
    "function onLayerDrop(event) {",
    "  var page = event.target.closest ? event.target.closest('[data-lay-page]') : null",
    "  if (!page) return",
    "  event.preventDefault()",
    "  var elId = ''",
    "  try { elId = event.dataTransfer.getData('text/plain') } catch (e) {}",
    "  moveElToPage(elId, page.getAttribute('data-lay-page'))",
    "}",
    "",
    "function onLeftInput(event) {",
  ].join("\n"),
)

// 6) 左栏滚动容器挂拖拽事件
rep(
  "onClick: onLeftClick,\nonInput: onLeftInput,",
  "onClick: onLeftClick,\nonInput: onLeftInput,\nonDragStart: onLayerDragStart,\nonDragOver: onLayerDragOver,\nonDrop: onLayerDrop,",
)

// 7) 画布元素：隐藏/锁定样式钩子
rep(
  "className: 'uis-el' + (sel === e.id ? ' is-sel' : '') +",
  "className: 'uis-el' + (sel === e.id ? ' is-sel' : '') +\n((e.style || {}).hidden ? ' is-hidden' : '') + ((e.style || {}).locked ? ' is-locked' : '') +",
)

// 8) CSS
rep(
  ".uis-tab.on{background:#232b3c;color:#e7eaf2}",
  [
    ".uis-tab.on{background:#232b3c;color:#e7eaf2}",
    ".uis-lhead{display:flex;justify-content:space-between;align-items:center;padding:8px 12px 4px;font-size:11px;color:#7d8798}",
    ".uis-lpage{display:flex;align-items:center;gap:8px;height:26px;margin:2px 8px;padding:0 8px;border-radius:6px;background:#1b212b;font-size:12px;color:#cfd6e4;cursor:pointer}",
    ".uis-lpage:hover{background:#222a37}",
    ".uis-lpage.other{background:transparent;border:1px dashed #2b3342}",
    ".uis-lpname{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".uis-lcnt{font-size:10.5px;color:#7d8798;font-style:normal}",
    ".uis-lrow{display:flex;align-items:center;gap:6px;height:24px;margin:1px 8px;padding:0 6px;border-radius:5px;font-size:11.5px;color:#b7c0cf;cursor:pointer;user-select:none}",
    ".uis-lrow:hover{background:#1e2531}",
    ".uis-lrow.on{background:#25314a;color:#e7eaf2}",
    ".uis-lrow.hide{opacity:.45}",
    ".uis-lico{width:16px;height:16px;border-radius:4px;background:#232c3d;display:grid;place-items:center;font-size:10px;color:#9fb0ff;font-weight:400}",
    ".uis-lname{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".uis-lbdg{font-style:normal;font-size:9.5px;padding:0 3px;border-radius:3px;background:#243049;color:#9fb0ff}",
    ".uis-lbdg.n{background:#3a2c1c;color:#e0b26a}",
    ".uis-lyi{font-style:normal;font-size:11px;color:#6d778a;padding:0 2px}",
    ".uis-lyi:hover{color:#cfd6e4}",
    ".uis-lyi.off{color:#4a5261}",
    ".uis-lyi.lock{color:#e0b26a}",
    ".uis-lempty{padding:10px 12px;font-size:11px;color:#5f6878}",
    ".uis-lsub{padding:10px 12px 4px;font-size:10.5px;color:#5f6878}",
    ".uis-lnote{padding:10px 12px;font-size:10.5px;color:#5b6474;line-height:1.7}",
    ".uis-el.is-hidden{opacity:.15;pointer-events:none}",
    ".uis-el.is-locked{cursor:default}",
  ].join("\n"),
)

fs.writeFileSync(P, s, "utf8")
console.log("v11f patched", s.length)
