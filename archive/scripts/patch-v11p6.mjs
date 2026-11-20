import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b); n++
}

const oldBranch = `        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
          try {
            var built = presetEls(shape, docRef.current.w, docRef.current.h)
            if (!built || !built.length) throw new Error('没有这个预设：' + shape)
            snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat(built) }))
            setSel(built[0].id)
            setMulti(built.map(function (b) { return b.id }))
            var pname = '预设'
            PRESETS.forEach(function (it) { if (it[0] === shape) pname = it[1] })
            tip('已放入「' + pname + '」：' + built.length + ' 个元素，可继续拖改')
          } catch (err) {
            tip('预设失败：' + (err && err.message ? err.message : err))
          }
          return
        }`

const newBranch = `        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
          try {
            addPreset(shape)
          } catch (err) {
            tip('预设失败：' + (err && err.message ? err.message : err))
          }
          return
        }`

rep(oldBranch, newBranch)

const fn = `      function presetName(key) {
        var name = key
        PRESETS.forEach(function (it) { if (it[0] === key) name = it[1] })
        return name
      }

      function addPreset(shape) {
        var cur = syncPages(docRef.current)
        var pname = presetName(shape)
        var isModalPreset = String(shape).indexOf('m-') === 0
        var built = presetEls(shape, cur.w, cur.h)
        if (!built || !built.length) throw new Error('没有这个预设：' + shape)
        var next
        if (isModalPreset) {
          next = Object.assign({}, cur, { els: (cur.els || []).concat(built) })
        } else {
          var np = {
            id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
            name: pname, w: cur.w, h: cur.h, els: built,
            bg: cur.bg || null, bgImg: null, fx: null, auto: null, layGroups: [],
          }
          next = Object.assign({}, cur, {
            pageId: np.id, pageName: np.name, els: built,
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

      function addElement(spec) {`

rep(`      function addElement(spec) {`, fn)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
