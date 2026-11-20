import fs from 'node:fs'
const F = 'ui-preview/probe-catjs.mjs'
let s = fs.readFileSync(F, 'utf8')
if (!s.includes('process.exit(0)')) {
  s = s.replace(
    `console.log('rightHead', await ev(\`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,60):''})()\`))`,
    `console.log('rightHead', await ev(\`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,60):''})()\`))
try { ws.close() } catch (e) {}
process.exit(0)`,
  )
  fs.writeFileSync(F, s, 'utf8')
}
console.log('exit added', s.includes('process.exit(0)'))
