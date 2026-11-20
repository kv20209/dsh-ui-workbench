import fs from 'node:fs'
const p = 'ui-preview/test-export-fixture.mjs'
let s = fs.readFileSync(p, 'utf8')
s = s.replace('await c.clickBox(btn)', "await c.clickReact('.uis-btn', '导出包')")
s = s.replace(
  "const go = await c.rect('.uis-mcard .uis-btn', '开始导出')",
  "const go = (await c.rect('.uis-mcard .uis-btn', '开始导出')) || (await c.rect('.uis-mcard .foot .uis-btn.primary'))",
)
fs.writeFileSync(p, s)
console.log('patched', s.length)
