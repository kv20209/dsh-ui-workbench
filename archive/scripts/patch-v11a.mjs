import fs from "node:fs"
const p = "plugin/client.js"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 80)); s = s.replace(a, b) }

// 1) 动效时长/延迟可改
rep("                h('span', null, (selected.style.animDur || 600) + 'ms'),", [
  "                h('input', { className: 'uis-hex', style: { width: '56px', height: '24px' }, type: 'number', min: 100, max: 4000, step: 50, value: (selected.style.animDur || 600), onChange: function (ev) { var v = Math.max(100, Math.min(4000, Number(ev.target.value) || 600)); stylePatch({ animDur: v }, 'adur') } }),",
  "                h('span', null, 'ms'),",
  "                h('input', { className: 'uis-hex', style: { width: '50px', height: '24px' }, type: 'number', min: 0, max: 3000, step: 50, value: (selected.style.animDelay || 0), onChange: function (ev) { var v = Math.max(0, Math.min(3000, Number(ev.target.value) || 0)); stylePatch({ animDelay: v }, 'adelay') } }),",
  "                h('span', null, '延迟ms'),",
].join("\n"))

// 2) 页面标签栏：当前页带 ×，尾部改成「＋ 新建页面」
rep("                p.name || '画布',\n              )\n            }),", [
  "                [",
  "                  p.name || '画布',",
  "                  p.id === doc.pageId",
  "                    ? h('span', { className: 'x', title: '删除这页（可撤销）', onClick: function (ev) { ev.stopPropagation(); removePage(p.id) } }, '×')",
  "                    : null,",
  "                ],",
  "              )",
  "            }),",
].join("\n"))
rep("            h('div', { className: 'uis-pagetab add', title: '新建画布', onClick: function () { addPage() } }, '+'),",
    "            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 新建页面'),")

fs.writeFileSync(p, s, "utf8")
console.log("patched bytes", s.length)
