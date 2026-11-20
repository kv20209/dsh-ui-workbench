import fs from 'node:fs'
const F = 'ui-preview/probe-cat-save3.mjs'
let s = fs.readFileSync(F, 'utf8')
s = s.replace("logs.push('EXC ' + JSON.stringify(m.params).slice(0, 240))", "logs.push('EXC ' + (m.params.exceptionDetails && (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text)))")
fs.writeFileSync(F, s, 'utf8')
console.log('ok')
