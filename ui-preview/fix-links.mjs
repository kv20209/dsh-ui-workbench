import fs from 'node:fs'
const p = 'plugin/client.js'
let s = fs.readFileSync(p, 'utf8')
const before = s.length
const old = `              : lk.mode === 'url'
              ? lk.url || ''
              : '滚动到元素：' + (lk.el || '')`
if (s.indexOf(old) < 0) throw new Error('anchor missing')
const neu = `              : lk.mode === 'url'
              ? lk.url || ''
              : lk.mode === 'modal'
              ? (function () {
                  var t = null
                  ;(synced.pages || []).forEach(function (x) { if (x.id === lk.modal) t = x.name })
                  return '弹窗：' + (t || lk.modal || '')
                })()
              : '滚动到元素：' + (lk.el || '')`
s = s.replace(old, neu)
fs.writeFileSync(p, s)
console.log('patched', before, '->', s.length)
