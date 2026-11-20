import fs from 'node:fs'
const p = 'CHANGELOG.md'
const add = `
## v0.11.1 · 导出完善（2026-11-15）

- 规范.json 修正：\`version: 1.1\`、\`requirement: v1.9\`、\`generator: dsh-ui-studio v0.11.0\`，新增 \`exportedAt\`；整体（group）不再只占 1 行，新增 \`groups[]\`，子元素坐标已由相对坐标换算成绝对坐标（\`children[0].x/y\` 可直接用）。
- 说明.md：标题改用当前画布页名（不再写死「数据面板」），新增「页面清单（N 张）」，列出每页尺寸与元素数。
- 导出对话框：新增「包含项」三个开关（preview.png 截图 / 规范.json / 说明.md），可只导 index.html；成功后显示体积统计「N 个文件 · xx KB · N 块画布」。
- 成功后新增「打开文件夹」按钮：宿主侧新路由打开导出目录（Windows 走 \`cmd /c start\`，macOS/Linux 走 open/xdg-open），失败只在对话框提示，不影响已导出文件。
- 点击行为总表：\`modal\` 类型的 \`to\` 由「滚动到元素：」修正为「弹窗：<弹窗名>」（此前与 scroll 分支串了）。
- 导出默认页：按编辑器页面顺序取第一个普通页（弹窗不参与），与编辑器看到的顺序一致。
- 验收脚本：\`ui-preview/test-export-v3.mjs\`（真实文档：对话框/勾选/体积/打开文件夹/产物校验）、\`ui-preview/test-export-fixture.mjs\`（3 页 fixture：多行换行 h=47、点按钮开弹窗 modal=1、Esc 关为 0、点「去第二页」切页 display=flex、规范.json 的 pages/links）。
- 图：\`shots/69-v11-export-dialog.png\`、\`70-v11-export-done.png\`、\`71-v11-export-after.png\`、\`72-v11-export-fixture.png\`、\`73-v11-export-page1.png\`、\`74-v11-export-modal.png\`、\`75-v11-export-page2.png\`。
`
const cur = fs.readFileSync(p, 'utf8')
if (cur.indexOf('v0.11.1 · 导出完善') >= 0) throw new Error('already added')
fs.writeFileSync(p, cur.replace(/\s*$/, '\n') + add, 'utf8')
console.log('ok', fs.statSync(p).size)
