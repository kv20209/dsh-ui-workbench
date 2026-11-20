import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 90))
  s = s.replace(a, b); n++
}

rep(
  `          var display = isModal ? 'none' : s.page.id === synced.pageId ? 'flex' : 'none'`,
  `          var firstPage = (synced.pages || []).filter(function (p) { return !p.modal })[0]
          var activeId = (firstPage && firstPage.id) || (synced.pages && synced.pages[0] && synced.pages[0].id) || synced.pageId
          var display = isModal ? 'none' : s.page.id === activeId ? 'flex' : 'none'`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
