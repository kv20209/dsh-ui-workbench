const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 1) Shift 追加时把「当前主选」也纳入多选（PS 行为：先点 A 再 Shift 点 B => A+B）
c = c.replace(`      function addToMulti(id) {
        setMulti(function (list) { return list.indexOf(id) >= 0 ? list : list.concat([id]) })
        setSel(id)
      }`,
`      function addToMulti(id) {
        setMulti(function (list) {
          var next = list.slice()
          var cur = selRef.current
          if (cur && cur !== id && next.indexOf(cur) < 0) next.push(cur)
          if (next.indexOf(id) < 0) next.push(id)
          return next
        })
        setSel(id)
      }`)

// 2) 普通点击（不带修饰键）要清掉旧多选，否则旧选中会残留
c = c.replace(`                          beginGesture(event, 'move')
                        },
                        onDoubleClick: function (event) {`,
`                          setMulti([])
                          beginGesture(event, 'move')
                        },
                        onDoubleClick: function (event) {`)

fs.writeFileSync(p, c, 'utf8')
console.log('shift-extend patched')
