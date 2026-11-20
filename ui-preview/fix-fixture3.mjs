import fs from 'node:fs'
const p = 'ui-preview/test-export-fixture.mjs'
let s = fs.readFileSync(p, 'utf8')
if (s.indexOf("      id: 'p1',\n      name: '导出测试',") >= 0) throw new Error('already patched')
const anchor = "  pages: [\n    {\n      id: 'p2',"
if (s.indexOf(anchor) < 0) throw new Error('anchor missing')
const add = "  pages: [\n    {\n      id: 'p1',\n      name: '导出测试',\n      w: 900,\n      h: 640,\n      bg: '#ffffff',\n      fx: 'none',\n      bgImg: null,\n      auto: null,\n      modal: false,\n      els: [],\n    },\n    {\n      id: 'p2',"
s = s.replace(anchor, add)
fs.writeFileSync(p, s)
console.log('ok', s.length)
