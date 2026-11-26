# UI 工作台 · dsh-ui-workbench

在 [DeepSeek Harness](https://www.npmjs.com/package/dsh-ui-workbench) 里直接画界面：拖拽排版、形状/颜色/渐变、图层与整体、动效与背景特效、多画布与弹窗，最后一键导出**可双击打开的独立 HTML 包**（单文件多页，不联网、不依赖任何库）。

A visual UI designer plugin for DSH. Design with drag & drop, then export a self-contained multi-page `index.html` you can open by double-clicking.

---

## 安装

在 DSH 里通过插件市场 / 插件管理器安装：

```
dsh-ui-workbench
```

或指定版本：

```
dsh-ui-workbench@1.3.1
```

安装后在左侧栏出现 **UI 工作台** 入口。若没出现，按 `Ctrl+R` 刷新窗口。

## 能做什么

- **画布编辑**：拖拽、八点缩放、吸附对齐、撤销/重做（50 步）、多选、框选、绑定成整体、图层与图层组
- **样式**：纯色/渐变/透明度、取色器与吸管、文字排版、22 种形状（含折线多边形自由顶点）、边框阴影、主题色引用、按钮四态、背景图
- **动效与特效**：61 条动效（进入时 / 点击时 / 滚动到才播）、28 个背景特效，可挂在整页或单个元素上
- **多画布与弹窗**：一页一个画布，支持弹窗画布、点击跳转（切画布 / 开网址 / 滚动到 / 打开弹窗）
- **导出**：单文件多页 `index.html` + 预览图 + 规范清单，自动打包到独立文件夹
- **AI 生成**：描述一句话，用 DSH 自带模型 / 本机免费服务 / 在线 API 生成可继续拖改的元素

## 目录结构

```
plugin/          插件本体（即 npm 包内容）
docs/            需求、边界、发布清单、视觉规范
ui-preview/      UI 设计稿与验收脚本
src/             早期原型代码
```

插件使用说明见 [plugin/README.md](plugin/README.md)。

## 许可

MIT
