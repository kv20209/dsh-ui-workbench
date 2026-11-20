const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const anchor = "          .then(function (files) {\n            return fetch('/dsh-ui-studio/export', {"
if (!c.includes(anchor)) throw new Error('export then-anchor missing')
if (!c.includes('__sizeWarn')) {
  const ins = `          .then(function (files) {\n` +
`            try {\n` +
`              var __mb = 0\n` +
`              files.forEach(function (f) { __mb += (f.text ? f.text.length : 0) + (f.base64 ? Math.round(f.base64.length * 0.75) : 0) })\n` +
`              __mb = __mb / 1048576\n` +
`              if (__mb > 15) tip('导出包约 ' + __mb.toFixed(1) + 'MB，超过建议的 15MB：可把背景图/大图改成小图，或减少内联粒子', 6000)\n` +
`              window.__sizeWarn = __mb\n` +
`            } catch (e) {}\n` +
`            return fetch('/dsh-ui-studio/export', {`
  c = c.replace(anchor, ins)
}
fs.writeFileSync(p, c, 'utf8')
console.log('size warning added')
