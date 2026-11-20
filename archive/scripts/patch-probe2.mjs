import fs from 'node:fs'
const F = 'ui-preview/test-wrap.mjs'
let s = fs.readFileSync(F, 'utf8')
if (!s.includes('allTexts')) {
  s = s.replace(
    "console.log('result:', JSON.stringify(result, null, 1))",
    `const dump = await evalJs(\`(function(){
  var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');
  return { keys:Object.keys(d), n:(d.els||[]).length, texts:(d.els||[]).map(function(e){return {id:e.id,kind:e.kind,h:e.h,t:(e.props&&e.props.text)||''}}) }
})()\`)
console.log('dump:', JSON.stringify(dump))
console.log('result:', JSON.stringify(result, null, 1))`
  )
  fs.writeFileSync(F, s, 'utf8')
}
console.log('dump added:', s.includes('dump:'))
