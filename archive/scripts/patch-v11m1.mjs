import fs from 'node:fs'

const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
const before = s.length
let n = 0

function rep(a, b) {
  if (!s.includes(a)) throw new Error('missing anchor: ' + a.slice(0, 60))
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 60))
  s = s.replace(a, b)
  n++
}

// 1) 弹窗页：快照与切页都要带 modal 标记
rep(
  `      return {
        id: doc.pageId,
        name: doc.pageName || '画布',
        w: doc.w,
        h: doc.h,
        els: doc.els || [],
        bg: doc.bg || null,
        bgImg: doc.bgImg || null,
        fx: doc.fx || null,
        auto: doc.auto || null,
        layGroups: __lg,
      }`,
  `      return {
        id: doc.pageId,
        name: doc.pageName || '画布',
        w: doc.w,
        h: doc.h,
        els: doc.els || [],
        bg: doc.bg || null,
        bgImg: doc.bgImg || null,
        fx: doc.fx || null,
        auto: doc.auto || null,
        layGroups: __lg,
        modal: !!doc.modal,
      }`,
)

rep(
  `        auto: target.auto || null,
        layGroups: (target.layGroups && target.layGroups.length ? target.layGroups : synced.layGroups || []),
      })`,
  `        auto: target.auto || null,
        layGroups: (target.layGroups && target.layGroups.length ? target.layGroups : synced.layGroups || []),
        modal: !!target.modal,
      })`,
)

// 2) 新建弹窗 / 返回页面
rep(
  `      function renamePage() {`,
  `      function addModal() {
        var cur = syncPages(docRef.current)
        var n = (cur.pages || []).filter(function (p) { return p.modal }).length + 1
        var id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4)
        var page = { id: id, name: '弹窗 ' + n, w: 360, h: 220, els: [], bg: '#ffffff', bgImg: null, fx: null, modal: true, layGroups: [] }
        var next = Object.assign({}, cur, {
          pageId: id, pageName: page.name, w: page.w, h: page.h, els: [], bg: page.bg,
          bgImg: null, fx: null, auto: null, layGroups: [], modal: true,
          pages: cur.pages.concat([page]),
        })
        setSel(null); setEnter(null); setMulti([])
        setDocSilent(next)
        setDirty(true)
        tip('已新建「' + page.name + '」，放标题 / 说明 / 按钮做一个确认框')
      }

      function backToPage() {
        var list = (syncPages(docRef.current).pages || []).filter(function (p) { return !p.modal })
        if (!list.length) return
        setSel(null); setEnter(null); setMulti([])
        setDocSilent(withPage(docRef.current, list[0].id))
      }

      function renamePage() {`,
)

// 3) 页面栏：过滤弹窗 + 新建弹窗按钮 + 弹窗编辑提示
rep(
  `            (doc.pages || []).map(function (p) {
              return h(
                'div',
                {
                  key: p.id,
                  className: 'uis-pagetab' + (p.id === doc.pageId ? ' on' : ''),`,
  `            doc.modal
              ? h(
                  'div',
                  { className: 'uis-modalbanner' },
                  h('b', null, '正在编辑弹窗「' + (doc.pageName || '') + '」'),
                  h('span', { className: 'back', onClick: function () { backToPage() } }, '← 返回页面'),
                )
              : null,
            (doc.pages || []).filter(function (p) { return !p.modal }).map(function (p) {
              return h(
                'div',
                {
                  key: p.id,
                  className: 'uis-pagetab' + (p.id === doc.pageId ? ' on' : ''),`,
)

rep(
  `            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 新建页面'),`,
  `            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 新建页面'),
            h('div', { className: 'uis-pagetab add', title: '新建弹窗（画布上的小确认窗）', onClick: function () { addModal() } }, '＋ 新建弹窗'),`,
)

// 4) 提示条样式
rep(
  `.uis-pagetab.add{padding:0 8px;color:#8d97a8;font-size:14px}`,
  `.uis-pagetab.add{padding:0 8px;color:#8d97a8;font-size:14px}
.uis-modalbanner{display:flex;align-items:center;gap:10px;height:26px;padding:0 10px;border-radius:7px;border:1px solid #6b4dff;background:#231d3d;color:#dcd4ff;font-size:12px}
.uis-modalbanner .back{margin-left:auto;cursor:pointer;color:#a99cff}
.uis-modalbanner .back:hover{color:#fff}`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits;', before, '->', s.length)
