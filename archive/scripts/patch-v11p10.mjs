import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 80))
  s = s.replace(a, b); n++
}

// 1) presets 跟随页面快照
rep(
  `        layGroups: __lg,
        modal: !!doc.modal,
      }`,
  `        layGroups: __lg,
        modal: !!doc.modal,
        presets: doc.presets || [],
      }`,
)
rep(
  `        layGroups: (target.layGroups && target.layGroups.length ? target.layGroups : synced.layGroups || []),`,
  `        layGroups: (target.layGroups && target.layGroups.length ? target.layGroups : synced.layGroups || []),
        presets: target.presets || synced.presets || [],`,
)

// 2) 预设面板：存为预设按钮 + 我的预设分组
rep(
  `  function presetPanelHtml() {
    var h = []
    PRESET_GROUPS.forEach(function (g) {`,
  `  function presetPanelHtml(doc) {
    var h = []
    var mine = (doc && doc.presets) || []
    h.push('<div class="uis-preh"><button class="uis-pbtn sm" data-preset-act="save">＋ 把当前画布存为预设</button><i>只存元素，存在本项目里；改完可再点「覆盖」</i></div>')
    PRESET_GROUPS.forEach(function (g) {`,
)
rep(
  `    h.push('<div class="uis-note">点卡片＝整套元素放到当前画布（可继续拖改）。弹窗类预设请先点顶栏「＋ 新建弹窗」再进来点。</div>')`,
  `    h.push('<div class="uis-sub">我的预设<i>自己存的，可改名 / 覆盖 / 删除</i></div>')
    if (!mine.length) h.push('<div class="uis-note">还没有自定义预设：点上面「把当前画布存为预设」，就会在这里多一张卡。</div>')
    else {
      h.push('<div class="uis-pgrid">')
      mine.forEach(function (it) {
        h.push('<div class="uis-pcard mine" data-add="my:' + it.id + '"><b>' + it.name + '</b><small>' + (it.els || []).length + ' 个元素 · ' + (it.w || 0) + '×' + (it.h || 0) + '</small><i>放入当前画布</i>'
          + '<span class="uis-pops"><a data-preset-act="rename" data-pid="' + it.id + '">改名</a><a data-preset-act="update" data-pid="' + it.id + '">覆盖</a><a class="del" data-preset-act="del" data-pid="' + it.id + '">删除</a></span></div>')
      })
      h.push('</div>')
    }
    h.push('<div class="uis-note">点卡片＝整套元素放到当前画布（可继续拖改）。弹窗类预设请先点顶栏「＋ 新建弹窗」再进来点。</div>')`,
)

// 3) 自定义预设函数
rep(
  `      function addPreset(shape) {`,
  `      function cloneElsFresh(list) {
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

      function addPreset(shape) {`,
)

// 4) addPreset 支持 my:<id>
rep(
  `        var isModalPreset = String(shape).indexOf('m-') === 0
        var pw = isModalPreset ? cur.w : 900`,
  `        var isCustom = String(shape).indexOf('my:') === 0
        if (isCustom) {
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
        var pw = isModalPreset ? cur.w : 900`,
)

// 5) 调用处传 doc
rep(`? presetPanelHtml()`, `? presetPanelHtml(doc)`)

// 6) 事件：data-add 之前先拦截 data-preset-act
rep(
  `        var add = event.target.closest ? event.target.closest('[data-add]') : null
        if (add) { addElement(add.getAttribute('data-add')); return }`,
  `        var pact = event.target.closest ? event.target.closest('[data-preset-act]') : null
        if (pact) {
          var action = pact.getAttribute('data-preset-act')
          if (event.target.closest('[data-add]') && action !== 'save') { /* 卡片内操作优先 */ }
          if (action === 'save') { saveAsPreset(); return }
          if (action === 'rename') { renamePreset(pact.getAttribute('data-pid')); return }
          if (action === 'update') { updatePreset(pact.getAttribute('data-pid')); return }
          if (action === 'del') { deletePreset(pact.getAttribute('data-pid')); return }
        }
        var add = event.target.closest ? event.target.closest('[data-add]') : null
        if (add) { addElement(add.getAttribute('data-add')); return }`,
)

// 7) CSS
rep(
  `.uis-sub{display:flex;align-items:baseline;gap:6px;padding:10px 10px 0;font-size:12px;font-weight:600;color:#dbe3f2}`,
  `.uis-preh{display:flex;align-items:center;gap:8px;padding:10px 10px 2px;flex-wrap:wrap}
.uis-preh .uis-pbtn.sm{height:26px;padding:0 10px;font-size:12px}
.uis-preh i{font-style:normal;font-size:11px;color:#6f7a8d}
.uis-pcard.mine{position:relative}
.uis-pops{display:flex;gap:8px;margin-top:2px}
.uis-pops a{font-size:11px;color:#8ea0ff;cursor:pointer}
.uis-pops a:hover{color:#c7d2ff;text-decoration:underline}
.uis-pops a.del{color:#ff8f8f}
.uis-sub{display:flex;align-items:baseline;gap:6px;padding:10px 10px 0;font-size:12px;font-weight:600;color:#dbe3f2}`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
