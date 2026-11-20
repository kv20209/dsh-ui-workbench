import fs from "node:fs"

const P = "plugin/client.js"
let s = fs.readFileSync(P, "utf8").replace(/^\uFEFF/, "")

function rep(a, b) {
  if (s.includes(a)) { s = s.replace(a, b); return }
  const norm = (t) => t.split("\n").map((l) => l.replace(/^[ \t]+/, "")).join("\n")
  const lines = s.split("\n")
  const al = a.split("\n")
  const target = norm(a)
  for (let i = 0; i + al.length <= lines.length; i++) {
    if (norm(lines.slice(i, i + al.length).join("\n")) === target) {
      lines.splice(i, al.length, ...b.split("\n"))
      s = lines.join("\n")
      return
    }
  }
  throw new Error("missing: " + a.split("\n")[0].slice(0, 80))
}

// 修 bug：withPage 会先用 doc.els 重新快照当前页，把过滤后的 rest 覆盖掉（表现为「复制」而不是「移动」）
rep(
  "  pastRef.current.push(JSON.stringify(docRef.current))\n  setDocSilent(withPage(Object.assign({}, cur, { pages: pages }), cur.pageId))\n  tip('已把「' + moving.name + '」移到另一页')",
  [
    "  var upd = null",
    "  pages.forEach(function (p) { if (p.id === cur.pageId) upd = p })",
    "  if (!upd) return",
    "  pastRef.current.push(JSON.stringify(docRef.current))",
    "  setDocSilent(Object.assign({}, cur, {",
    "    pages: pages,",
    "    els: upd.els || [],",
    "    pageName: upd.name || '画布',",
    "    w: upd.w || WA,",
    "    h: upd.h || HA,",
    "    bg: upd.bg || null,",
    "    bgImg: upd.bgImg || null,",
    "    fx: upd.fx || null,",
    "    auto: upd.auto || null,",
    "  }))",
    "  setDirty(true)",
    "  tip('已把「' + moving.name + '」移到另一页')",
  ].join("\n"),
)

// 行首图标改成小圆点，避免「记记录表」这种首字重复
rep(
  "'<b class=\"uis-lico\">' + esc((e.name || '元素').slice(0, 1)) + '</b>' +",
  "'<b class=\"uis-lico\"></b>' +",
)
rep(
  ".uis-lico{width:16px;height:16px;border-radius:4px;background:#232c3d;display:grid;place-items:center;font-size:10px;color:#9fb0ff;font-weight:400}",
  ".uis-lico{width:18px;display:flex;justify-content:center;flex:0 0 18px}",
)
rep(
  ".uis-lname{flex:1;",
  ".uis-lico:before{content:'';width:6px;height:6px;border-radius:2px;background:#4f7cff;opacity:.75}\n    .uis-lname{flex:1;",
)

fs.writeFileSync(P, s, "utf8")
console.log("v11g patched", s.length)
