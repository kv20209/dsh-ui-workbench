import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
const a = `        var isModalPreset = String(shape).indexOf('m-') === 0
        var built = presetEls(shape, cur.w, cur.h)`
const b = `        var isModalPreset = String(shape).indexOf('m-') === 0
        var pw = isModalPreset ? cur.w : 900
        var ph = isModalPreset ? cur.h : 640
        var built = presetEls(shape, pw, ph)`
if (s.split(a).length - 1 !== 1) throw new Error('anchor missing')
s = s.replace(a, b)

const c = `            name: pname, w: cur.w, h: cur.h, els: built,`
const d = `            name: pname, w: pw, h: ph, els: built,`
if (s.split(c).length - 1 !== 1) throw new Error('anchor2 missing')
s = s.replace(c, d)

const e = `            pageId: np.id, pageName: np.name, els: built,`
const f = `            pageId: np.id, pageName: np.name, els: built, w: pw, h: ph,`
if (s.split(e).length - 1 !== 1) throw new Error('anchor3 missing')
s = s.replace(e, f)

fs.writeFileSync(F, s, 'utf8')
console.log('patched page-preset size; size', s.length)
