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
