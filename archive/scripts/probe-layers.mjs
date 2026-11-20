import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
for (const k of ['data-lay-el', 'data-lay-grp', 'layParent', 'layDrag', 'layerRows', 'uis-lrow']) {
  const n = s.split(k).length - 1
  console.log('==', k, n)
}
// 打印图层行渲染与拖拽处理
const marks = ['function layerTree', 'function layerRows', 'data-lay-drop', 'layDragStart', 'onDragStart']
for (const m of marks) {
  const i = s.indexOf(m)
  console.log('---', m, i)
  if (i > 0) console.log(s.slice(i - 200, i + 700).replace(/\n/g, ' ').slice(0, 900))
}
