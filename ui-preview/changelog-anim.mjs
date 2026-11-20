import fs from 'node:fs'

const f = 'CHANGELOG.md'
let s = fs.readFileSync(f, 'utf8')
if (s.indexOf('v0.11.2 · 导出动效补齐') >= 0) throw new Error('already logged')

const block = `

## v0.11.2 · 导出动效补齐（2026-11-15）

导出包原本就带全部 36 条 \`@keyframes uis-*\`（\`exportCss()\` 直接返回全局 \`CSS\`），元素的内联 \`animation-name/duration/delay/timing/fill\` 随克隆一起进 \`index.html\`，点「点击重播」的元素也会写 \`data-anim-click\`。这次补的是两处「动不起来」的缺口：

- **切回已看过的页面会重播进入动画**：\`EXPORT_JS\` 的 \`show(id)\` 以前只切 \`display\`，动画第一次播完就停在那儿。现在记 \`seen[id]\`，第二次进入时对页内所有带 \`animationName\` 的元素 \`getAnimations().cancel(); play()\` 重播。
- **弹窗里的元素每次打开都重播**：\`openModal(id)\` 在克隆画布后同样调用重播，不会出现「第一次有动画、之后再开就静止」。
- 新增 \`replayAnim(root)\` 小函数，逻辑集中在 \`EXPORT_JS\` 顶部，失败静默（\`try/catch\`），不影响其它交互。

验收（\`ui-preview/test-export-anim.mjs\`，3 页 fixture + fadeUp 700ms/延迟 120ms/点击重播）：

- \`keyframes fadeUp: true | total kf: 36\`
- \`t1 anim name/dur/delay: true/true/true\`，\`data-anim-enter=1\`、\`data-anim-click=1\`
- 切到第二页再切回：\`replay currentTime: 342\`（动画确实从头播）
- 点元素重播：\`{ n: 'uis-fadeUp', t: 122 }\`
- 截图：\`ui-preview/shots/78-v11-export-anim.png\`（重播中，文字半透明）、\`79-v11-export-anim-done.png\`（播完恢复）

自定义动效说明：编辑器里「新建动效」是基于某个内置动效（base）加名字/时长/缓动，导出时按 base 的 keyframes 播放，不会额外生成新 keyframes；所以自定义动效在导出包里同样能动，只是动作曲线等于它的 base。
`
s = s.replace(/\s*$/, '\n') + block
fs.writeFileSync(f, s, 'utf8')
console.log('changelog ok', s.length)
