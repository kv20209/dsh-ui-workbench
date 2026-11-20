const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 1) 修 addElement 里重复嵌套的 preset 分支
const a1 = c.indexOf("        if (kind === 'preset') {\n              if (kind === 'preset'")
if (a1 < 0) throw new Error('dup branch not found')
const a2 = c.indexOf("        } else {", a1)
if (a2 < 0) throw new Error('else not found')
const branch = `        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
          var built = presetEls(shape)
          snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat(built) }))
          setSel(built[0].id)
          tip('已放入预设：' + built.length + ' 个元素')
          return
        }
        if (kind === 'preset') {
          next = shape === 'searchbar' ? presetSearchBar() : presetMenuBtn()
        } else {`
c = c.slice(0, a1) + branch + c.slice(a2 + "        } else {".length)

// 2) 删掉残留的 data-preset 点击分支
const h1 = c.indexOf("      var pre = event.target.closest ? event.target.closest('[data-preset]') : null")
if (h1 >= 0) {
  const h2 = c.indexOf('var gen = event.target.closest', h1)
  if (h2 < 0) throw new Error('gen anchor not found')
  c = c.slice(0, h1) + c.slice(h2)
}

fs.writeFileSync(p, c, 'utf8')
console.log('fixed')
