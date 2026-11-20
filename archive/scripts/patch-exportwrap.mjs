import fs from 'node:fs'
const F = 'ui-preview/test-export-wrap.mjs'
let s = fs.readFileSync(F, 'utf8')
const guard = "uis-pagetab"
if (!s.includes(guard + "');if(t)t.click()")) {
  const anchor = 'const clicked = await evalJs('
  if (!s.includes(anchor)) throw new Error('anchor missing')
  const inject = [
    "await evalJs(`(function(){var t=document.querySelector('.uis-pagetab');if(t)t.click();return 'ok'})()`)",
    'await sleep(900)',
    'const clicked = await evalJs(',
  ].join('\n')
  s = s.replace(anchor, inject)
  fs.writeFileSync(F, s, 'utf8')
}
console.log('sync-before-export patched:', s.includes("querySelector('.uis-pagetab')"))
