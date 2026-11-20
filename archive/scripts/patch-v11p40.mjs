import fs from 'node:fs'

const FILE = 'plugin/client.js'
let s = fs.readFileSync(FILE, 'utf8')
const before = s.length

const must = (needle) => {
  const n = s.split(needle).length - 1
  if (n !== 1) throw new Error(`BAD anchor x${n}: ${needle.slice(0, 80)}`)
}
const rep = (a, b) => {
  must(a)
  s = s.replace(a, b)
}

/* 1. specOf：版本串更新 + group 展开 kids */
const oldSpec = `    function specOf(doc) {
      var theme = Object.assign({}, THEME_DEF, doc.theme || {})
      return {
        version: '1.0',
        generator: 'dsh-ui-studio 0.25.0',
        requirement: 'v1.6',
        canvas: { w: doc.w, h: doc.h, bg: doc.bg || '#ffffff', pages: (doc.pages || []).length || 1 },
        theme: theme,
        elements: doc.els.map(function (e) {
          return {
            name: e.name,
            kind: e.kind,
            x: e.x, y: e.y, w: e.w, h: e.h,
            parent: e.parent || null,
            bg: (e.style && e.style.bg) || null,
            bgVar: (e.style && e.style.bgVar) || null,
            color: (e.style && e.style.color) || null,
            shape: (e.props && e.props.shape) || null,
            link: (e.style && e.style.link) || null,
          }
        }),
        fx: doc.fx && doc.fx.name ? { name: doc.fx.name, count: doc.fx.count } : null,
        bgImage: doc.bgImg && doc.bgImg.src ? 'assets/bg.png' : null,
      }
    }`
const newSpec = `    function specOf(doc) {
      var theme = Object.assign({}, THEME_DEF, doc.theme || {})
      var rows = []
      ;(doc.els || []).forEach(function (e) {
        var base = {
          name: e.name,
          kind: e.kind,
          x: e.x, y: e.y, w: e.w, h: e.h,
          parent: e.parent || null,
          bg: (e.style && e.style.bg) || null,
          bgVar: (e.style && e.style.bgVar) || null,
          color: (e.style && e.style.color) || null,
          shape: (e.props && e.props.shape) || null,
          link: (e.style && e.style.link) || null,
        }
        var kids = (e.props && Array.isArray(e.props.kids)) ? e.props.kids : null
        if (kids && kids.length) {
          base.group = true
          base.children = kids.map(function (k) {
            return {
              name: k.name,
              kind: k.kind,
              x: e.x + (k.x || 0),
              y: e.y + (k.y || 0),
              w: k.w, h: k.h,
              bg: (k.style && k.style.bg) || null,
              color: (k.style && k.style.color) || null,
            }
          })
        }
        rows.push(base)
      })
      return {
        version: '1.1',
        generator: 'dsh-ui-studio v0.11.0',
        requirement: 'v1.9',
        exportedAt: new Date().toISOString(),
        canvas: { w: doc.w, h: doc.h, bg: doc.bg || '#ffffff', pages: (doc.pages || []).length || 1 },
        theme: theme,
        elements: rows,
        fx: doc.fx && doc.fx.name ? { name: doc.fx.name, count: doc.fx.count } : null,
        bgImage: doc.bgImg && doc.bgImg.src ? 'assets/bg.png' : null,
      }
    }`
rep(oldSpec, newSpec)

/* 2. readmeMd：标题改用页名 + 页面清单 */
rep(
  `      lines.push('# ' + '数据面板' + ' · 界面包说明')`,
  `      var pageNames = (doc.pages || []).map(function (p) { return p.name }).filter(Boolean)
      var title = pageNames.length ? pageNames[0] : '界面包'
      lines.push('# ' + title + ' · 界面包说明')`,
)
rep(
  `      lines.push('画布尺寸：' + doc.w + ' × ' + doc.h + ' px')
      lines.push('')`,
  `      lines.push('画布尺寸：' + doc.w + ' × ' + doc.h + ' px')
      if (pageNames.length) {
        lines.push('')
        lines.push('## 页面清单（' + pageNames.length + ' 张）')
        lines.push('')
        lines.push('| 页面 | 类型 | 尺寸 |')
        lines.push('| --- | --- | --- |')
        ;(doc.pages || []).forEach(function (p) {
          lines.push('| ' + p.name + ' | ' + (p.modal ? '弹窗' : '页面') + ' | ' + p.w + '×' + p.h + ' |')
        })
      }
      lines.push('')`,
)

/* 3. buildPackage 增加 opts，按需打包 */
rep(
  `    async function buildPackage(doc, shots) {
      var synced = syncPages(doc)`,
  `    async function buildPackage(doc, shots, opts) {
      var opt = Object.assign({ preview: true, spec: true, readme: true }, opts || {})
      var synced = syncPages(doc)`,
)
rep(
  `      var png = await snapPng(doc)
      files.push({ path: 'preview.png', base64: png.replace(/^data:image\\/png;base64,/, '') })
      files.push({ path: '规范.json', text: JSON.stringify(Object.assign({}, specOf(doc), { links: linksOf(synced), pages: synced.pages.map(function (p) { return { id: p.id, name: p.name, w: p.w, h: p.h, modal: !!p.modal, elements: (p.els || []).length } }) }), null, 2) })
      files.push({ path: '说明.md', text: readmeMd(synced) })
      return files`,
  `      if (opt.preview) {
        var png = await snapPng(doc)
        files.push({ path: 'preview.png', base64: png.replace(/^data:image\\/png;base64,/, '') })
      }
      if (opt.spec) {
        files.push({ path: '规范.json', text: JSON.stringify(Object.assign({}, specOf(doc), { links: linksOf(synced), pages: synced.pages.map(function (p) { return { id: p.id, name: p.name, w: p.w, h: p.h, modal: !!p.modal, elements: (p.els || []).length } }) }), null, 2) })
      }
      if (opt.readme) files.push({ path: '说明.md', text: readmeMd(synced) })
      return files`,
)

/* 4. exp 状态：包含项 + 体积 */
rep(
  `      var expS = React.useState({ open: false, dir: '', busy: false, msg: '', done: '' })`,
  `      var expS = React.useState({ open: false, dir: '', busy: false, msg: '', done: '', total: 0, opts: { preview: true, spec: true, readme: true } })`,
)

/* 5. runExport：传 opts + 统计体积 */
rep(
  `          .then(function () { return buildPackage(base, shots) })`,
  `          .then(function () { return buildPackage(base, shots, exp.opts) })`,
)
rep(
  `            setExp(function (prev) {
              return Object.assign({}, prev, { busy: false, msg: '导出成功：' + j.dir + '（' + j.files.length + ' 个文件，' + base.pages.length + ' 块画布）', done: j.dir })
            })`,
  `            var total = (j.files || []).reduce(function (a, f) { return a + (f.bytes || 0) }, 0)
            var size = total >= 1048576 ? (total / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(total / 1024)) + ' KB'
            setExp(function (prev) {
              return Object.assign({}, prev, { busy: false, msg: '导出成功：' + j.dir + '（' + j.files.length + ' 个文件 · ' + size + ' · ' + base.pages.length + ' 块画布）', done: j.dir, total: total })
            })`,
)
rep(
  `        setExp(function (prev) { return Object.assign({}, prev, { busy: true, msg: '正在打包…', done: '' }) })`,
  `        setExp(function (prev) { return Object.assign({}, prev, { busy: true, msg: '正在打包…', done: '', total: 0 }) })`,
)

/* 6. 对话框：包含项 + 打开文件夹 */
rep(
  `                h(
                  'div',
                  { className: 'list' },`,
  `                h(
                  'div',
                  { className: 'row' },
                  h('b', null, '包含项'),
                  h(
                    'div',
                    { className: 'uis-expopts' },
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: exp.opts.preview !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { preview: v }) }) })
                        },
                      }),
                      h('span', null, 'preview.png 截图'),
                    ),
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: exp.opts.spec !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { spec: v }) }) })
                        },
                      }),
                      h('span', null, '规范.json'),
                    ),
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: exp.opts.readme !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { readme: v }) }) })
                        },
                      }),
                      h('span', null, '说明.md'),
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'list' },`,
)
rep(
  `                exp.msg ? h('div', { className: 'msg' + (/失败/.test(exp.msg) ? ' err' : '') }, exp.msg) : null,`,
  `                exp.msg ? h('div', { className: 'msg' + (/失败/.test(exp.msg) ? ' err' : '') }, exp.msg) : null,
                exp.done
                  ? h(
                      'div',
                      { className: 'uis-expdone' },
                      h('code', null, exp.done),
                      h(
                        'span',
                        {
                          className: 'uis-btn',
                          onClick: function () {
                            fetch('/dsh-ui-studio/open-folder', {
                              method: 'POST',
                              headers: { 'content-type': 'application/json' },
                              body: JSON.stringify({ dir: exp.done }),
                            })
                              .then(function (r) { return r.json() })
                              .then(function (j) {
                                if (j && j.ok) tip('已在资源管理器里打开导出目录')
                                else tip('打开失败：' + ((j && j.message) || '宿主没回'))
                              })
                              .catch(function (e) { tip('打开失败：' + String(e && e.message || e)) })
                          },
                        },
                        '打开文件夹',
                      ),
                    )
                  : null,`,
)

/* 7. 样式 */
rep(
  `.uis-mcard .list{border:1px solid #232c3b`,
  `.uis-expopts{display:flex;flex-wrap:wrap;gap:12px}
.uis-expchk{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#c8d2e4;cursor:pointer}
.uis-expchk input{width:13px;height:13px;accent-color:#4f7cff;cursor:pointer}
.uis-expdone{display:flex;align-items:center;gap:8px;margin:8px 0 2px;padding:7px 9px;border:1px solid #2a3442;border-radius:7px;background:#141922;font-size:11.5px;color:#8f9bb3}
.uis-expdone code{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,Consolas,monospace;color:#a9b8ff}
.uis-mcard .list{border:1px solid #232c3b`,
)

fs.writeFileSync(FILE, s)
console.log('patched', before, '->', s.length)
