# src/（client.js 源码）

DSH 只加载一个 `plugin/client.js`，所以这里存源码片段：`scripts/build.mjs` 按文件名顺序拼接成 `plugin/client.js`。

```
node scripts/build.mjs          # 拼接生成 plugin/client.js
node scripts/build.mjs --check  # 只校验 src/ 与 client.js 是否一致
node scripts/verify.mjs         # 静态 + 可选 --live 验收
```

| 文件 | 行数 | 顶端定义（前 8 个） |
| --- | --- | --- |
| 01-React.js | 524 | React, lastGrpClick, h, PANEL_ID, NS, FALLBACK, STORE_KEY, WA … |
| 02-TABS.js | 184 | TABS, ANIMS, ANIM_CSS, ANIM_MAP, ANIM_CATS, esc, animCardHtml, animPanelHtml |
| 03-cw.js | 282 | cw, cx, cy, hit, W, H, mk, mid |
| 04-list.js | 179 | list, h, W, H, out, mk, bar, title … |
| 05-h.js | 353 | h, mine, ok, items, good, out, out, out |
| 06-KIND.js | 140 | KIND, SHAPE_CLIP, kindOf, innerHTML, seq, newId, el, initialDoc |
| 07-pageSnap.js | 132 | pageSnap, syncPages, withPage, migrateEls, readStore, polyPoints |
| 08-shapeClip.js | 124 | shapeClip, THEME_DEF, layoutIn, buttonStateCss |
| 09-SHADOWS.js | 120 | SHADOWS, elStyle, FX_NAMES, fxDefault, elFxDefault, rgba |
| 10-hsv2rgb.js | 202 | hsv2rgb, rgb2hex, hex2hsv, hsv2hex, fxSpawn, exportCss, cssText, fxCanvasHtml … |
| 11-specOf.js | 134 | specOf, readmeMd |
| 12-fxScript.js | 141 | fxScript, EXPORT_JS |
| 13-pagesHtml.js | 170 | pagesHtml, linksOf, FxCanvas |
| 14-fxBurst.js | 414 | fxBurst, draw |
| 15-ColorPicker.js | 1204 | ColorPicker, UiStudioPanel |
| 16-cur.js | 851 | cur, id, g, cur, it, base |
| 17-lb.js | 172 | lb, st, cur0, kh0 |
| 18-cw.js | 132 | cw, cx, mw, n, gap, cw2, cw3, cx3 … |
| 19-n.js | 170 | n, v, u |
| 20-v.js | 139 | v |
| 21-one.js | 127 | one, nm, moving, rest, ti, tp, at |
| 22-id0.js | 2468 | id0, msel, gid, tgt, rect, mid, nearMid, above … |
| 23-UiStudioIcon.js | 93 | UiStudioIcon, inject, apply |
