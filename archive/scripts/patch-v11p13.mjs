import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b); n++
}

rep(`      var gx = 24
      var gy = 126`, `      var gx = 24
      var gy = 166`)

rep(`      return [
        mk('head', {}, { x: 0, y: 0, w: W, h: 56 }, {}, '顶栏'),
        mk('h2', { title: '全部商品', sub: '共 128 件' }, { x: 24, y: 74, w: 240, h: 26 }, {}, '标题'),`,
  `      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶栏'),
        mk('text', { text: '商城 · 商品管理' }, { x: 24, y: 16, w: 300, h: 24 }, { color: '#ffffff', fs: 16, fw: 600 }, '顶栏标题'),
        mk('h2', { title: '全部商品', sub: '共 128 件' }, { x: 24, y: 74, w: 240, h: 26 }, {}, '标题'),`)

rep(`                  else stylePatch({ link: Object.assign({}, lk, { mode: 'scroll', el: lk.el || '' }) }, 'lk')
                },
                'uis-mini4',`,
  `                  else stylePatch({ link: Object.assign({}, lk, { mode: 'scroll', el: lk.el || '' }) }, 'lk')
                },
                'uis-mini5',`)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
