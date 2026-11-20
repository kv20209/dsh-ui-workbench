import fs from "node:fs"
const pj = "plugin/package.json"
const raw = fs.readFileSync(pj, "utf8").replace(/^\uFEFF/, "")
const j = JSON.parse(raw)
j.version = "0.11.0"
fs.writeFileSync(pj, JSON.stringify(j, null, 2) + "\n", "utf8")
const cp = "CHANGELOG.md"
let c = fs.existsSync(cp) ? fs.readFileSync(cp, "utf8").replace(/^\uFEFF/, "") : "# 变更日志\n"
const entry = [
  "",
  "## v0.11.0（2026-11-13）",
  "- CR-06 #1 动效时长/延迟：右栏动效卡改为数字输入（100–4000ms、延迟 0–3000ms），改完立刻预览。",
  "- CR-06 #3 页面栏：页签显示当前页名 + × 删除；尾部改为「＋ 新建页面」；与尺寸预设间加分隔。",
  "- CR-06 #7 条件跳转 v1：元素「点一下就跳 / 点满 N 次再跳」；页面「进入 N 秒后跳到某页」；导出运行时按列表顺序命中第一条，跳页=替换当前页。",
  "- 待办：弹窗（CR-06 #2）、图层树与拖入拖出（CR-05）、合并为类目（CR-04）。",
].join("\n")
if (!c.includes("## v0.11.0")) c = c.replace(/^# 变更日志[ \t]*\n?/, "# 变更日志\n" + entry + "\n\n")
fs.writeFileSync(cp, c, "utf8")
console.log("version", j.version, "changelog", fs.existsSync(cp))
