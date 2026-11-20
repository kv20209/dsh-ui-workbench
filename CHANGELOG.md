# 变更日志

## v0.11.0 补记
- 左栏新增「图层」页签：页面/元素树、点行选中并跨页定位、◉/◌ 编辑隐藏、🔒 锁定（仍可选中改属性）、拖到别的页面＝移过去，页签支持 × 关闭与「＋ 新建页面」。

## v0.11.0（2026-11-13）
- CR-06 #1 动效时长/延迟：右栏动效卡改为数字输入（100–4000ms、延迟 0–3000ms），改完立刻预览。
- CR-06 #3 页面栏：页签显示当前页名 + × 删除；尾部改为「＋ 新建页面」；与尺寸预设间加分隔。
- CR-06 #7 条件跳转 v1：元素「点一下就跳 / 点满 N 次再跳」；页面「进入 N 秒后跳到某页」；导出运行时按列表顺序命中第一条，跳页=替换当前页。
- 待办：弹窗（CR-06 #2）、图层树与拖入拖出（CR-05）、合并为类目（CR-04）。


## v0.11.0 追加（预设 + 弹窗）
- 预设按「页面 / 弹窗」两组分类展示，9 张卡（数据看板、登录页、列表页、设置页、表单页、个人中心、确认弹窗、表单弹窗、提示弹窗），每张都填了真实元素（原来只有登录页是真实的）。
- 弹窗（画布覆盖层）：顶栏「＋ 新建弹窗」→ 进入弹窗编辑（顶部横幅可返回）；弹窗不进页面页签；弹窗元素进图层树。
- 元素「点击行为」新增「打开弹窗」，可选目标弹窗；导出时弹窗写成 display:none 的 section，点击后按覆盖层弹出，Esc / 点遮罩关闭。
- 修复：预设点击报 docRef is not defined（presetEls 改为接收画布宽高）。

## v0.11.0 追加（预设补全）
- 预设新增「详情页」：订单详情版式（标题/返回、封面图、客户·时间·金额、备注、处理记录、商品明细表格、底部「打印订单 / 标记已发货」），共 14 个元素。
- 页面类预设改为「新开一页再放入」：点卡片自动新建同名页面（900×640），不再叠加到当前页把已有元素盖住；弹窗类预设仍放进当前弹窗画布。
- 弹窗横幅改为单行显示（「弹窗「弹窗 1」 返回页面」），不再挤压页面页签。

## v0.11.0 追加（自定义预设）
- 预设页签顶部新增「＋ 把当前画布存为预设」：把当前页所有元素（含位置/样式/文字）存成一张「我的预设」卡，尺寸与元素数一并记录。
- 「我的预设」分组：卡片可「放入当前画布」（整批元素带新 id 放入，可继续拖改）、「改名」、「覆盖」（用当前画布内容替换该预设）、「删除」（二次确认）。
- 预设随项目文档一起保存（切页面、刷新都不丢）；内置 10 张预设不受影响。
- 修复：自定义预设点击后只放入 1 个元素（addElement 未识别 my: 前缀，落到默认矩形）。

## v0.11.0 追加（导出弹窗可点开）
- 导出 HTML 的弹窗画布补上 data-modal 标记，openModal 同时兼容 data-page 兜底：导出页里点「打开弹窗」按钮能真正弹出。
- 导出页默认展示第一个普通页（此前若正在编辑弹窗，导出后会白屏）。
- 导出弹层改为屏幕居中、遮罩覆盖整屏，Esc / 点遮罩关闭。
- 导出清单 JSON 的 pages 增加 modal 字段，便于外部区分页面与弹窗。

## v0.11.0 追加（文字换行）
- 文字元素支持多行：画布双击进入编辑后 Enter 换行、Ctrl/Cmd+Enter 或点空白提交、Esc 取消；右栏「内容」改为多行输入框。
- 文字样式 white-space 由 nowrap 改为 pre-wrap（word-break: break-word），长句与多行都会折行。
- 提交时按内容高度自动加高元素（scrollHeight+8），不再被固定高度裁掉；导出页同样折行。

## v0.11.0 追加（我的类目 / CR-04）
- 「组件」页签底部新增「我的类目」：Shift 多选 → 「绑定成一个整体」→ 点「＋ 存下选中的整体」并命名，即把整组存进类目；之后在任意页面点该卡片「放入画布 →」即可整组复用（自动新 id，可继续拖动/编辑）。
- 类目卡显示「N 个零件 · W×H」；数据随项目文档保存（doc.cats），切页/刷新不丢。
- 解绑：选中整体后右键菜单「解绑（拆回单个）」、快捷键 Ctrl+Shift+G，或图层行操作里的「解绑」。
- 修复：saveAsCat/putCat 原先定义在模块作用域，点击时报 `ReferenceError: docRef is not defined`；已移入组件作用域（与 bindSelection 同层）。
## v0.11.0 · 页签溢出滚动条（2026-11-14）

- 顶部页签条改为横向可滚动：`.uis-pages` 用 `overflow-x:auto`，页签 `flex:0 0 auto` 不再被压扁。
- 因浏览器是 overlay 滚动条（不占位、headless 下不可见），改为自绘：`.uis-ptrack` 挂在 `.uis-top` 上（绝对定位、不参与滚动尺寸），`sync()` 按 `scrollWidth > clientWidth + 1` 决定显示；未溢出时轨道隐藏、滑块宽度归零。
- 滑块 5px 圆角、`#4a5670`，hover/拖拽变 `#4f7cff`；支持拖动改 `scrollLeft`；`ResizeObserver` + `MutationObserver` + 400ms 兜底定时器保证增删页签后立即同步。
- 页签多时顶栏加 `.tight`（隐藏品牌副文字），避免品牌区被压到 198px。
- 验收：`ui-preview/test-tabs2.mjs` —— 3 页签 `overflow:false, trackOn:false`；13 页签 `overflow:true, trackOn:true, thumbW:92`，可滚到 `max:632`。图 `shots/59-v11-pagetabs-scroll.png`、`shots/59b-v11-pagetabs-bar.png`。

## v0.11.0 · 连点 N 次再跳（2026-11-14）

- 「点击跳转」新增「什么时候跳」：点一次 / 连点 N 次；后者可设 `累计点满` 2–20 次（默认 3）。
- 画布元素徽标显示 `N×`；导出写 `data-link-on="clicks"` 与 `data-link-n`，运行时按元素 id 累计，未达次数不跳。
- 验收脚本 `ui-preview/test-clicks3.mjs`：设 3 次 → 导出 → 打开导出页真鼠标连点：`click 1 → p1 / click 2 → p1 / click 3 → p2`，`switched:true`；导出属性 `[{on:'clicks',n:'3',mode:'page',target:'p2'}]`。
- 图 `shots/60-v11-nclick-rule.png`（规则设置）、`61-v11-nclick-before.png`（初始页）、`62-v11-nclick-after.png`（第 3 次点击后切页）。
## v0.11.0 · 预设卡片紧凑化（2026-11-15）

- 预设卡片从「76px 高、说明两行、动作常显」改为「65px、两列、说明单行省略、动作 hover 才出现」：`.uis-pgrid` 用 `minmax(0,1fr)` 双列（修掉 nowrap 撑破导致变单列的问题）、`.uis-pcard` 加 `min-width:0`、标题 12px、说明 10px 单行 `text-overflow:ellipsis`、`i` 动作行默认 `opacity:0` hover 才显形、卡片底色改 180° 微渐变、hover 加轻投影。
- 悬停整张卡片可看完整名称+说明（`title` 属性）。
- 效果：20 张预设从「需要滚动 3 屏」压到「14 张页面预设一屏可见」，卡片尺寸 107×65。图 `shots/65-v11-presets-compact.png`、`shots/65b-v11-presets-panel.png`。
## v0.11.0 · 从整体里移出元素更好找（2026-11-15）

- 「移出整体」投放区从图层列表最底部移到页头正下方，并改为吸顶（`position:sticky`），元素多时不用滚到底也能看到；文案改「↩ 拖到这里 = 移出整体（组里的成员）」，悬停高亮。
- 组内成员行尾的 `⇤` 图标改成文字胶囊「移出」，点击区从 3px 扩到带底色的 17px 小按钮。
- 两条路都走 `layDetach()`（把 `layParent` 置空），实测点「移出」后 toast「已把 1 个元素移出组」，该行回到列表顶层、按钮消失。
- 图 `shots/66-v11-layers-detach.png`、`shots/66b-v11-layers-panel.png`、`shots/67-v11-detached.png`。

## v0.11.1 · 导出完善（2026-11-15）

- 规范.json 修正：`version: 1.1`、`requirement: v1.9`、`generator: dsh-ui-studio v0.11.0`，新增 `exportedAt`；整体（group）不再只占 1 行，新增 `groups[]`，子元素坐标已由相对坐标换算成绝对坐标（`children[0].x/y` 可直接用）。
- 说明.md：标题改用当前画布页名（不再写死「数据面板」），新增「页面清单（N 张）」，列出每页尺寸与元素数。
- 导出对话框：新增「包含项」三个开关（preview.png 截图 / 规范.json / 说明.md），可只导 index.html；成功后显示体积统计「N 个文件 · xx KB · N 块画布」。
- 成功后新增「打开文件夹」按钮：宿主侧新路由打开导出目录（Windows 走 `cmd /c start`，macOS/Linux 走 open/xdg-open），失败只在对话框提示，不影响已导出文件。
- 点击行为总表：`modal` 类型的 `to` 由「滚动到元素：」修正为「弹窗：<弹窗名>」（此前与 scroll 分支串了）。
- 导出默认页：按编辑器页面顺序取第一个普通页（弹窗不参与），与编辑器看到的顺序一致。
- 验收脚本：`ui-preview/test-export-v3.mjs`（真实文档：对话框/勾选/体积/打开文件夹/产物校验）、`ui-preview/test-export-fixture.mjs`（3 页 fixture：多行换行 h=47、点按钮开弹窗 modal=1、Esc 关为 0、点「去第二页」切页 display=flex、规范.json 的 pages/links）。
- 图：`shots/69-v11-export-dialog.png`、`70-v11-export-done.png`、`71-v11-export-after.png`、`72-v11-export-fixture.png`、`73-v11-export-page1.png`、`74-v11-export-modal.png`、`75-v11-export-page2.png`。


## v0.11.2 · 导出动效补齐（2026-11-15）

导出包原本就带全部 36 条 `@keyframes uis-*`（`exportCss()` 直接返回全局 `CSS`），元素的内联 `animation-name/duration/delay/timing/fill` 随克隆一起进 `index.html`，点「点击重播」的元素也会写 `data-anim-click`。这次补的是两处「动不起来」的缺口：

- **切回已看过的页面会重播进入动画**：`EXPORT_JS` 的 `show(id)` 以前只切 `display`，动画第一次播完就停在那儿。现在记 `seen[id]`，第二次进入时对页内所有带 `animationName` 的元素 `getAnimations().cancel(); play()` 重播。
- **弹窗里的元素每次打开都重播**：`openModal(id)` 在克隆画布后同样调用重播，不会出现「第一次有动画、之后再开就静止」。
- 新增 `replayAnim(root)` 小函数，逻辑集中在 `EXPORT_JS` 顶部，失败静默（`try/catch`），不影响其它交互。

验收（`ui-preview/test-export-anim.mjs`，3 页 fixture + fadeUp 700ms/延迟 120ms/点击重播）：

- `keyframes fadeUp: true | total kf: 36`
- `t1 anim name/dur/delay: true/true/true`，`data-anim-enter=1`、`data-anim-click=1`
- 切到第二页再切回：`replay currentTime: 342`（动画确实从头播）
- 点元素重播：`{ n: 'uis-fadeUp', t: 122 }`
- 截图：`ui-preview/shots/78-v11-export-anim.png`（重播中，文字半透明）、`79-v11-export-anim-done.png`（播完恢复）

自定义动效说明：编辑器里「新建动效」是基于某个内置动效（base）加名字/时长/缓动，导出时按 base 的 keyframes 播放，不会额外生成新 keyframes；所以自定义动效在导出包里同样能动，只是动作曲线等于它的 base。

## v1.1.4 · 本机探测 / 测试连接 / 生成落新画布（2026-11-15）

- 生成页「生成方式」卡下新增两枚次按钮：**本机探测**、**测试连接**，下方新增可滚动结果卡（深底、按服务分行、模型为可点胶囊）。
- 宿主新增三条路由：`GET /dsh-ui-studio/ai-status`（DSH 提供方/父会话/可用性）、`POST /dsh-ui-studio/probe`（并发探本机 11434/1234/8080/8000 与已填地址，ollama 回退 `/api/tags`，1.6s 超时）、`POST /dsh-ui-studio/ai-test`（先 GET `/models`，取不到再一次 `max_tokens:1` 的最小对话；由宿主转发避开浏览器 CORS）。
- 测试连接按生成方式分流：DSH → 只查可用性（不消耗额度）；本机免费 → 探测后测首个可用服务；在线 API → 宿主转发测试；自动 → DSH → 本机 → 在线依次尝试。
- 结果卡支持「用这个地址」与模型胶囊，点一下填进接口设置并自动展开；未保存的地址/模型/Key 记在内存草稿里，左栏重渲染不再被默认值冲掉。
- 生成结果改走 `genIntoNewPage()`：同步当前页 → 新建「生成 N」页 → 一次性写入元素 → 切页 → 清撤销栈，替换「点新建 + 260ms 后追加」的竞态实现（期间切页不会再写错画布）。
- 自动模式补上在线回退：本机与 DSH 都不可用时，只要接口设置里有地址+模型就继续走在线 API。
- 其他：DSH 选项副文案从「待接通，会消耗额度」改为「用这台机器的 DSH 账号与模型」；接口设置的 Key 留空保存不再覆盖已存 Key；生成方式标题改用短名（自动 / DSH 模型 / 本机免费 / 在线 API），不再把标题挤成两行；`probeLocal()` 补 8000 端口；`specOf` generator 版本同步 v1.1.4。
- 验收脚本 `ui-preview/test-ai-probe.mjs`（带 `gen` 参数跑完整生成）；截图 `shots/77-app-ai-probe.png`（探测/测通）、`shots/78-app-gen-newpage.png`（生成落到「生成 1」）、`shots/79-app-ai-found.png`（假服务被探测到并填入）。
- 实测：DSH 生成 3 元素落到新页 7.37s、页签 3→4、0 JS 异常；假 OpenAI 服务（8000，2 个模型）被探测到、「测试连接」显示通；`/models` 返回 404 时宿主自动改发最小对话，返回 `via:"chat"`。

## v1.2.0 · 更多形状 / 动效 / 背景特效 + 生成会用上它们（2026-11-15）

- **形状 12 → 22 种**：新增胶囊、半圆、扇形、圆环、十字、四角星、六角星、平行四边形、折角、倒三角、水滴；形状卡、右栏形状切换、`SHAPE_NAME` 同步；圆环用 inset box-shadow 画环、胶囊/半圆/扇形用圆角实现，其余用 clip-path，导出包自动带上。
- **动效 36 → 61 种**（进入 24 / 强调 20 / 循环 17）：新增升起入场、模糊放大、斜切、摇摆、螺旋、弹跳落下、3D 翻页、横向展开、弹性弹入、波纹脉冲、纵向抖动、轻摆、软果冻、横向翻转、蜂鸣、快闪、柔光呼吸、反向旋转、斜向漂浮、钟摆、呼吸缩放、微光扫过、边框流光、竖向扫描、缓慢起伏；全部是 CSS keyframes，导出 `exportCss()` 自动内联。
- **背景特效 16 → 28 种**：新增彩带纸屑、樱花飘落、落叶、彗星划过、闪电、脉冲波纹、六边形网格、漩涡、螺旋光带、火焰、波浪线、星芒闪烁；都在 `draw()` 里新增独立分支，预览与导出共用同一份绘制函数（`fxScript()` 直接序列化）。
- **生成会用上素材**：`/dsh-ui-studio/ai-dsh` 与 `/ai` 的提示词注入真实形状/动效/特效 id 清单，输出结构新增 `page.bg` 与 `page.fx`，元素可带 `props.shape`、`style.anim/animDur/animDelay`；客户端 `normEls()` 校验形状与动效白名单，`genIntoNewPage(els,W,H,label,fx,bg)` 把背景色/背景特效写进新页，提示语列出「N 个形状 / N 个动效 / 背景特效 X」。
- 其他：生成页说明补一句「会自动用上形状、入场动效和背景特效」；动效数量文案改为动态读取 `ANIMS.length`；`specOf` generator 同步 `v1.2.0`；版本 1.1.4 → 1.2.0。
- 验收（`ui-preview/test-v120.mjs`，headless Edge 1500×950，0 JS 异常）：形状卡 22 张；点六角星 + 圆环画布元素 3→5 且渲染正确；动效库进入组 24 张；背景特效 28 个胶囊、点「樱花飘落」后文档 `fx.name=sakura`；真跑一次生成（「带渐变按钮、图标和卡片的登录页，要有点氛围感」）→ 新页「生成 3」，25 个元素、6 个形状、24 个动效、`fx=sakura`、`bg=#f7f9fc`，页签 5→6。
- 截图：`shots/80-app-shapes.png`（22 张形状卡）、`shots/81-app-newshapes.png`（六角星 + 圆环）、`shots/82-app-newfx.png`（樱花飘落）、`shots/83-app-gen-rich.png`（生成页带形状/动效/特效）。

## v1.2.1 · 自定义形状改为折线多边形（2026-11-15）

- 形状「自定义多边形」（卡片名 `poly`）改名并升级为**折线多边形**：左栏卡片文案与 glyph 换成不规则折线；右栏形状名同步。
- 选中折线多边形后，画布显示顶点圆点（拖动改形状，实时写入 `props.pts` 百分比坐标）与每条边的中点小圆点（点击加点，最多 16 点）；右键顶点删点（至少保留 3 点）；一次拖动算一步撤销。
- 右栏新增「＋ 加顶点」「变回规则多边形」；无自由顶点时保留「边数 3–8」滑块；有自由顶点时显示顶点数与操作提示。
- `normEls()` 校验生成通道返回的 `props.pts`（数组、数值、0–100 夹取、保留 1 位小数、最多 16 点、≥3 点才保留），`props.sides` 统一夹 3–8。
- 折线顶点与导出共用 `polyPoints()`/`shapeClip()`，导出包自动带同一 clip-path；`specOf` generator 同步 v1.2.1；版本 1.2.0 → 1.2.1。
- 验收（`ui-preview/test-poly.mjs`）：默认 6 顶点 + 6 边中点；拖动顶点 → `pts` 6 点且方向正确；点中点加点 7 点；右键删点 6 点；再拖两点、恢复规则多边形 `pts=null`；0 JS 异常。截图 `shots/84-app-poly-regular.png`、`shots/85-app-poly-freeform.png`。

## v1.2.2 · 缩放手柄框外也能拖（2026-11-15）

- 选中框的缩放热区扩大：四边/四角手柄命中区从 8×8 改为 22×22，四边沿整条边铺开并向框外延伸约 11px（画布 69% 缩放下约 7–8px 屏幕距离）；视觉小方块仍是 8×8，由 `::after` 居中绘制，外观不变。
- 效果：拖动左右/上下边框改大小时，不必把鼠标放进框内，在框外贴着边按下去也能拖；四角同理。
- 实现：`.uis-hd` 改为透明热区 + `::after` 小方块；`[data-d]` 的 n/s/e/w 用内缩 22px 的整条边，四角 22×22；缩放逻辑 `beginGesture(...,'resize',dir)` 未改，撤销仍是一步。
- 验收（`ui-preview/test-resize.mjs`）：右边框外 5px 拖动 宽 160→218；左边框外 5px 拖动 x 580→537、宽 218→261；上边框外 5px 拖动 y 312→283、高 100→129；下边框外 5px 拖动 高 129→155；0 JS 异常。截图 `shots/86-app-resize-outside.png`。
- 版本 1.2.1 → 1.2.2；`specOf` generator 同步。

## v1.2.3 · 元素里面也能加背景特效（2026-11-16）

- 元素（文字/按钮/形状/容器/组/成员）现在可以单独加背景特效：右栏「元素背景特效」区，28 个特效胶囊与整页特效一致，点同一个胶囊即关闭。
- 特效只画在元素内部：按元素边框圆角/形状 `clip-path` 裁剪（六角星里只有星形范围有粒子），文字、图片、按钮文字等内容始终在特效上层。
- 参数：数量（6–120，元素默认 48）、速度、尺寸、浓度、粒子色、跟随鼠标 / 点击爆发；元素默认色改为更深的 `#4263eb`、浓度 85%，小元素上也能看清。
- 实现：元素内新增 `.uis-efx`（绝对定位、`z-index:0`、`pointer-events:none`、`overflow:hidden`、圆角继承）包一层 `canvas.uis-fx-canvas`，内容改为 `.uis-el-body`（`position:absolute;inset:0`）；`el.fx` 存参数，`elFxPatch()` 走 900ms 合并撤销。
- 导出：`elHtml()` 与实时画布克隆都会带上元素 `canvas[data-fx]`；`buildPackage` 的 `hasFx` 把元素特效也算进去；`canvasMarkup()` 按元素 CSS 尺寸重设 canvas 分辨率；`fxScript()` 扫描全部 `canvas.uis-fx-canvas`，元素特效的指针跟随绑到最近的 `.uis-el`。
- 修复：`FxCanvas` 的 canvas 之前没有 `uis-fx-canvas` 类（整页靠 `.uis-fx canvas` 样式），导致元素特效导出后画布 0×0 且脚本扫不到；补上类名后导出画布正常绘制。
- 版本 1.2.2 → 1.2.3；`plugin/package.json` 与 `specOf` generator 同步。
- 验收（headless Edge 1500×950，0 JS 异常）：
  - `ui-preview/test-elfx.mjs`：文字元素点「粒子漂浮」→ `fx={name:'particle',count:48,size:4,color:'#4263eb',op:85}`，canvas 140×26 非透明采样 291→397（在动），子节点顺序 `uis-efx → uis-el-body` 且文字在 body 内；换「网格线」→ `name:'net'`；再点关闭 → `fx:null`、canvas 消失；六角星 + 「流星雨」→ canvas 120×120、采样 582、clip-path 为星形；截图 `shots/87-app-el-fx.png`、`shots/88-app-el-fx-shape.png`。
  - `ui-preview/test-elfx-export.mjs`：导出成功（4 个文件 · 117 KB · 3 块画布），index.html 含 `data-fx` 元素 canvas、`.uis-efx`/`.uis-el-body` 样式与 fxScript；打开导出页后元素 canvas 140×26 非透明采样 821→771（持续动画），截图 `shots/89-app-el-fx-export.png`。

## v1.2.4 · 修复矩形等纯填充元素里的特效被内层底色盖住（2026-11-17）

- 问题：矩形元素加背景特效后看不到粒子。原因是矩形的填充画在元素内部的 .e-rect 上（ackground:var(--elbg)），它位于特效层之上；而元素本身已经画了同一份底色，内层这份属于重复填充。
- 修复：有元素特效时给元素加 has-efx 类，并让 .e-rect / .e-div / .e-btn 这类纯填充子层的底色变透明，交给外层 .uis-el 显示；按钮元素同时把 --elbg（默认 #2f5df0）画到元素本身，文字与描边不受影响。只匹配直接子级，组内成员不受牵连。
- 导出同步：实时画布克隆保留 has-efx 类，elHtml() 也输出该类，导出 CSS 自动带上新规则；导出页与编辑器表现一致。
- 验收（headless Edge 1500×950，0 JS 异常）：矩形 + 粒子 → .e-rect 背景 gba(0,0,0,0)、元素底色仍 #e8eefb、canvas 采样 786→965，截图 shots/90-app-rect-fx.png；按钮 → .e-btn 透明且元素底色 #2f5df0；分割线 → .e-div 透明，截图 shots/91-app-rect-fx-kinds.png；导出（ui-preview/test-elfx-rect.mjs）index.html 含 has-efx 类与规则、data-fx 画布，导出页矩形 canvas 160×100 采样 813→792，截图 shots/92-app-rect-fx-export.png。
- 版本 1.2.3 → 1.2.4；plugin/package.json 与 specOf generator 同步。