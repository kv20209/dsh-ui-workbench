const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 1) 页签条：隐藏横向滚动条视觉，保留可滚动
c = c.replace(
  `.uis-pages{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;scrollbar-width:thin;scrollbar-color:#39445a transparent}`,
  `.uis-pages{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;scrollbar-width:none;-ms-overflow-style:none}`
)
c = c.replace(`.uis-pages::-webkit-scrollbar{height:6px}`, `.uis-pages::-webkit-scrollbar{height:0;width:0}`)

// 2) 关闭按钮默认低调，悬停/激活才明显
c = c.replace(
  `.uis-pagetab.add{padding:0 8px;color:#8d97a8;font-size:14px}`,
  `.uis-pagetab.add{padding:0 8px;color:#8d97a8;font-size:14px}
.uis-pagetab .x{margin-left:6px;font-size:12px;line-height:1;opacity:.45;border-radius:4px;padding:1px 3px}
.uis-pagetab:hover .x,.uis-pagetab.on .x{opacity:.9}
.uis-pagetab .x:hover{background:#3a2020;color:#ffb3b3}`
)

// 3) 切页/新建页后把当前页签滚进视野（避免半截页签停在边缘）
c = c.replace(
  `function switchPage(id) {`,
  `function revealPageTab() {
        setTimeout(function () {
          var el = document.querySelector('.uis-pagetab.on')
          if (el && el.scrollIntoView) el.scrollIntoView({ inline: 'nearest', block: 'nearest' })
        }, 60)
      }

      function switchPage(id) {`
)
c = c.replace(`        setSel(null)
        setMulti([])
        setEnter(null)
      }`, `        setSel(null)
        setMulti([])
        setEnter(null)
        revealPageTab()
      }`)

fs.writeFileSync(p, c, 'utf8')
console.log('pagetab polish ok')
