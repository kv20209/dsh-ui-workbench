const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
c = c.replace(`        setSel(null)
        pastRef.current.length = 0
        futureRef.current.length = 0
        setDocSilent(withPage(docRef.current, id))
      }`, `        setSel(null)
        pastRef.current.length = 0
        futureRef.current.length = 0
        setDocSilent(withPage(docRef.current, id))
        revealPageTab()
      }`)
c = c.replace(`        setSel(null)
        setDocSilent(withPage(next, id))
        tip('已新建「' + page.name + '」，尺寸 ' + WA + ' × ' + HA)`, `        setSel(null)
        setDocSilent(withPage(next, id))
        revealPageTab()
        tip('已新建「' + page.name + '」，尺寸 ' + WA + ' × ' + HA)`)
fs.writeFileSync(p, c, 'utf8')
console.log('calls wired')
