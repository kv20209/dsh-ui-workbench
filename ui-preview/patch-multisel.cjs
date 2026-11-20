const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

c = c.replace(`      function toggleMulti(id) {
        setMulti(function (list) {
          var i = list.indexOf(id)
          var next = i >= 0 ? list.filter(function (x) { return x !== id }) : list.concat([id])
          return next
        })
        setSel(id)
      }`,
`      function toggleMulti(id) {
        setMulti(function (list) {
          var i = list.indexOf(id)
          var next = i >= 0 ? list.filter(function (x) { return x !== id }) : list.concat([id])
          return next
        })
        setSel(id)
      }

      // Shift+点击 = 加入多选（只加不减）；Ctrl/Cmd+点击 = 从多选里移除
      function addToMulti(id) {
        setMulti(function (list) { return list.indexOf(id) >= 0 ? list : list.concat([id]) })
        setSel(id)
      }
      function removeFromMulti(id) {
        setMulti(function (list) { return list.filter(function (x) { return x !== id }) })
        setSel(function (cur) { return cur === id ? null : cur })
      }`)

c = c.replace(`                          if (event.shiftKey) {
                            event.preventDefault()
                            event.stopPropagation()
                            toggleMulti(e.id)
                            return
                          }`,
`                          if (event.shiftKey || event.ctrlKey || event.metaKey) {
                            event.preventDefault()
                            event.stopPropagation()
                            if (event.ctrlKey || event.metaKey) removeFromMulti(e.id)
                            else addToMulti(e.id)
                            return
                          }`)

fs.writeFileSync(p, c, 'utf8')
console.log('shift/ctrl multiselect patched')
