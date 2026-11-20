import fs from "node:fs"
const p = "plugin/client.js"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 80)); s = s.replace(a, b) }
// 页面栏与尺寸预设之间加分隔
rep("            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 新建页面'),", [
  "            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 新建页面'),",
  "            h('i', { className: 'uis-vline', style: { margin: '0 10px 0 4px', height: '16px' } }),",
].join("\n"))
fs.writeFileSync(p, s, "utf8")
console.log("separator ok")
