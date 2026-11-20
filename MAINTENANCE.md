# dsh-ui-studio 维护说明

## 目录约定
- `plugin/`：插件本体（index.js 宿主 580 行、client.js 界面 8136 行）
- `docs/`：需求 v1.0（61KB）、边界 v1.0（41KB）、交接、发布检查单、CR-17
- `ui-preview/`：UI 稿与验收脚本/截图
- `archive/scripts/`：一次性补丁与检查脚本（106+ 个），不参与运行
- `_trash-*`：Edge 缓存残留，需管理员权限删除

## 日常操作
- 改动走变更申请：改哪条 / 原因 / 影响 / 替代方案 → 确认 → 升版本 + 写 CHANGELOG
- 改动前 `git status`，改完 `git add -A && git commit`；交付打 tag
- 新增脚本不要放根目录

## 待办（后续）
- 拆分 `plugin/client.js`（8136 行）为 views/ + core/
- 建 `scripts/verify.mjs` 统一验收

## 源码与构建（P1）

- `plugin/client.js` 是**产物**，源码在 `src/`（23 个片段，按顶层语句边界切分）。
- 改前端代码：改 `src/*.js` → `node scripts/build.mjs` → 刷新 DSH 页面。
- `node scripts/build.mjs --check` 校验 src/ 与 client.js 是否一致（CI/提交前跑）。
- `node scripts/split.mjs` 仅用于从 client.js 反向切分（一次性工具）。
- 验收：`node scripts/verify.mjs`（静态 11 项）、`node scripts/verify.mjs --live --port <DSH端口>`（含宿主在线）。
- 项目级验收声明在 `scripts/verify.json`（markers / routes / live / liveOptional）。

## P2 收尾

- src/ 现为 23 个片段（最小 120 行一段），最大片段 22-id0.js（约 2449 行）是图层树的一组函数，其内部函数缩进为 6 空格、与 4 空格边界规则不一致，暂不再切；需要时可人工按「图层操作 / 拖拽 / 面板渲染」拆。

