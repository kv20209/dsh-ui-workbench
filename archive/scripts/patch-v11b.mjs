import fs from "node:fs"
const p = "plugin/client.js"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 90)); s = s.replace(a, b) }

// 1) 页面快照携带 auto（本页自动跳转）
rep("        bgImg: doc.bgImg || null,\n        fx: doc.fx || null,\n      }\n    }", "        bgImg: doc.bgImg || null,\n        fx: doc.fx || null,\n        auto: doc.auto || null,\n      }\n    }")
rep("        bgImg: target.bgImg || null,\n        fx: target.fx || null,", "        bgImg: target.bgImg || null,\n        fx: target.fx || null,\n        auto: target.auto || null,")

// 2) 右栏：点满 N 次再跳
rep("                'uis-mini4',\n              ),\n              mode === 'page'", [
  "                'uis-mini4',",
  "              ),",
  "              mode === 'none'",
  "                ? null",
  "                : seg([['click', '点一下就跳'], ['clicks', '点满 N 次再跳']], lk.on || 'click', function (v) { stylePatch({ link: Object.assign({}, lk, { on: v }) }, 'lkon') }, 'uis-mini4'),",
  "              mode === 'none' || (lk.on || 'click') !== 'clicks'",
  "                ? null",
  "                : h(",
  "                    'div',",
  "                    { className: 'uis-xrow' },",
  "                    h('span', null, '累计点满'),",
  "                    h('input', { className: 'uis-hex', style: { width: '56px' }, type: 'number', min: 2, max: 20, step: 1, value: (lk.n || 3), onChange: function (ev) { var v = Math.max(2, Math.min(20, Number(ev.target.value) || 3)); stylePatch({ link: Object.assign({}, lk, { n: v }) }, 'lkn') } }),",
  "                    h('span', null, '次再执行（记在导出后）'),",
  "                  ),",
  "              mode === 'page'",
].join("\n"))

// 3) 右栏：本页进入 N 秒自动跳
rep("            h('div', { className: 'uis-note' }, '点空白处即可改画布；点元素则改元素自己的颜色。'),\n          ),", [
  "            h('div', { className: 'uis-note' }, '点空白处即可改画布；点元素则改元素自己的颜色。'),",
  "          ),",
  "          h(",
  "            'div',",
  "            { className: 'uis-sect', key: 'autojump' },",
  "            h('h4', null, '本页自动跳转', h('span', null, 'FR-17 · 进入 N 秒')),",
  "            h(",
  "              'div',",
  "              { className: 'uis-xrow' },",
  "              h('input', { className: 'uis-hex', style: { width: '56px' }, type: 'number', min: 0, max: 120, step: 1, value: ((doc.auto && doc.auto.sec) || 0), onChange: function (ev) { var v = Math.max(0, Math.min(120, Number(ev.target.value) || 0)); docPatch({ auto: Object.assign({}, doc.auto || {}, { sec: v }) }, 'autosec') } }),",
  "              h('span', null, '秒后跳到'),",
  "              h(",
  "                'select',",
  "                { className: 'uis-sel', value: ((doc.auto && doc.auto.to) || ''), onChange: function (ev) { docPatch({ auto: Object.assign({}, doc.auto || {}, { to: ev.target.value }) }, 'autoto') } },",
  "                h('option', { value: '' }, '（选择目标页）'),",
  "                syncPages(doc).pages.map(function (q) { return h('option', { key: q.id, value: q.id }, q.name || '画布') }),",
  "              ),",
  "            ),",
  "            h('div', { className: 'uis-note' }, '0 秒 = 不自动跳；只在导出后生效，编辑器里不会自己跳。'),",
  "          ),",
].join("\n"))

fs.writeFileSync(p, s, "utf8")
console.log("v11b part1 ok", s.length)
