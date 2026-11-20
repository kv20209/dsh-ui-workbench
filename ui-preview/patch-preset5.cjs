const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const a = c.indexOf("        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {")
if (a < 0) throw new Error('branch not found')
const b = c.indexOf("        if (kind === 'preset') {\n          next = shape", a)
if (b < 0) throw new Error('end not found')
const repl = `        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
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
        }
`
c = c.slice(0, a) + repl + c.slice(b)
fs.writeFileSync(p, c, 'utf8')
console.log('inline preset branch')
