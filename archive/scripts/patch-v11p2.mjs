import fs from 'node:fs'
let s = fs.readFileSync('plugin/client.js', 'utf8')
let n = 0
function rep(a, b) {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b)
  n++
}

// 1) 预设放进画布：统一走 presetEls
rep(
  `        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
          try {
            var W0 = docRef.current.w
            var built = [
              el('rect', {}, { x: 0, y: 0, w: W0, h: 56 }),
              el('text', { text: '页面标题' }, { x: 16, y: 14, w: 240, h: 28 }),
              el('text', { text: '预设放入的说明文字' }, { x: 16, y: 72, w: 400, h: 20 }),
              el('button', { text: '主要操作' }, { x: 16, y: 104, w: 110, h: 32 }),
            ]
            built[0].style = Object.assign({}, built[0].style, { bg: '#2f5fd0', fillMode: 'solid' })
            built[0].name = '顶部栏'
            built[1].style = Object.assign({}, built[1].style, { color: '#ffffff', fs: 16, fw: 600 })
            built[1].name = '标题'
            built[2].name = '说明'
            built[3].name = '主按钮'
            snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat(built) }))
            setSel(built[0].id)
            tip('已放入预设：' + built.length + ' 个元素')
          } catch (err) {
            tip('预设失败：' + (err && err.message ? err.message : err))
          }
          return
        }`,
  `        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
          try {
            var built = presetEls(shape)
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
        }`,
)

// 2) 图层「其他页面」不列弹窗（弹窗只在编辑态单独进入）
rep(
  `        var others = (doc.pages || []).filter(function (p) { return p.id !== doc.pageId })`,
  `        var others = (doc.pages || []).filter(function (p) { return p.id !== doc.pageId && !p.modal })`,
)

// 3) 分组小标题样式
rep(
  `.uis-pgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px}`,
  `.uis-sub{display:flex;align-items:baseline;gap:6px;padding:10px 10px 0;font-size:12px;font-weight:600;color:#dbe3f2}
.uis-sub i{font-style:normal;font-weight:400;font-size:10.5px;color:#6f7a8d}
.uis-pgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px}`,
)

fs.writeFileSync('plugin/client.js', s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
