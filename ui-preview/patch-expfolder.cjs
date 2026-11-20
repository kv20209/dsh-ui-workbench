const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 1) 自动子文件夹名 + 记住上次目录
c = c.replace(`      function openExport() {`, `      function autoSubFolder() {
        var d = new Date()
        function p2(n) { return (n < 10 ? '0' : '') + n }
        return 'UI导出-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes())
      }

      function openExport() {`)

c = c.replace(`setExp(function (prev) { return Object.assign({}, prev, { open: true, dir: prev.dir || '', busy: false, msg: '', done: '' }) })`,
`var __mem = ''
        try { __mem = localStorage.getItem('dsh-ui-studio:expdir:v1') || '' } catch (e) {}
        setExp(function (prev) { return Object.assign({}, prev, { open: true, dir: prev.dir || __mem || '', sub: autoSubFolder(), busy: false, msg: '', done: '', total: 0 }) })`)

// 2) runExport：写到「所选目录 / 子文件夹」，并记住基目录
c = c.replace(`            return fetch('/dsh-ui-studio/export', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ dir: exp.dir, files: files }),
            })`,
`            var __base = String(exp.dir || '').replace(/[\\\\/]+$/, '')
            var __sub = exp.sub || autoSubFolder()
            var __target = __base + '/' + __sub
            window.__exportTarget = __target
            return fetch('/dsh-ui-studio/export', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ dir: __target, files: files }),
            })`)

c = c.replace(`            setExp(function (prev) {
              return Object.assign({}, prev, { busy: false, msg: '导出成功：' + j.dir + '（' + j.files.length + ' 个文件 · ' + size + ' · ' + base.pages.length + ' 块画布）', done: j.dir, total: total })
            })`,
`            try { if (exp.dir) localStorage.setItem('dsh-ui-studio:expdir:v1', exp.dir) } catch (e) {}
            setExp(function (prev) {
              return Object.assign({}, prev, { busy: false, msg: '导出成功：' + j.dir + '（' + j.files.length + ' 个文件 · ' + size + ' · ' + base.pages.length + ' 块画布）', done: j.dir, total: total })
            })`)

// 3) 弹窗里加一行说明：会在所选目录下新建子文件夹
c = c.replace(`              h('input', {
                value: exp.dir,
                placeholder: '默认：桌面\\\\dsh-ui-studio-导出',`,
`              h('input', {
                value: exp.dir,
                placeholder: '默认：桌面\\\\dsh-ui-studio-导出',`)
c = c.replace(`h('h3', null, '导出为 HTML 包（单文件多页）'),
            h('div', { className: 'sub' }, '双击 index.html 即可在浏览器打开；不联网、不依赖任何库。'),`,
`h('h3', null, '导出为 HTML 包（单文件多页）'),
            h('div', { className: 'sub' }, '双击 index.html 即可在浏览器打开；不联网、不依赖任何库。'),
            h('div', { className: 'sub', style: { marginTop: '6px' } }, '会在上面这个目录里自动新建一个文件夹「' + (exp.sub || autoSubFolder()) + '」，所有文件都放进它里面（不会散在目录外）。'),`)

fs.writeFileSync(p, c, 'utf8')
console.log('export folder patch done')
