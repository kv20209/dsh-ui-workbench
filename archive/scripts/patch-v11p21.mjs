import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
const a = `  if (event.shiftKey) toggleMulti(eid)
  else {
    setSel(eid)
    setMulti([])`
const b = `  if (event.shiftKey) {
    // Shift 点行：把当前选中项也带上，再切换这一行（否则永远只能选出 1 个）
    var cur0 = selRef.current
    if (cur0 && cur0 !== eid && (multiRef.current || []).indexOf(cur0) < 0) toggleMulti(cur0)
    toggleMulti(eid)
  } else {
    setSel(eid)
    setMulti([])`
if (!s.includes(a)) throw new Error('anchor missing')
s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('patched layer shift multi', s.length)
