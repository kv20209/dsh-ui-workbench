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
| 02-TABS.js | 466 | TABS, ANIMS, ANIM_CSS, ANIM_MAP, ANIM_CATS, esc, animCardHtml, animPanelHtml … |
| 03-list.js | 261 | list, h, W, H, out, mk, bar, title … |
| 04-items.js | 271 | items, good, out, out, out |
| 05-KIND.js | 272 | KIND, SHAPE_CLIP, kindOf, innerHTML, seq, newId, el, initialDoc … |
| 06-shapeClip.js | 263 | shapeClip, THEME_DEF, layoutIn, buttonStateCss, SHADOWS, elStyle, FX_NAMES, fxDefault … |
| 07-hex2hsv.js | 317 | hex2hsv, hsv2hex, fxSpawn, exportCss, cssText, fxCanvasHtml, elHtml, pageHtmlOf … |
| 08-fxScript.js | 311 | fxScript, EXPORT_JS, pagesHtml, linksOf, FxCanvas |
| 09-fxBurst.js | 414 | fxBurst, draw |
| 10-ColorPicker.js | 1204 | ColorPicker, UiStudioPanel |
| 11-cur.js | 851 | cur, id, g, cur, it, base |
| 12-lb.js | 263 | lb, st, cur0, kh0, cw, cx, mw, n … |
| 13-cw3.js | 350 | cw3, cx3, n, v, n, v, u, v |
| 14-one.js | 2595 | one, nm, moving, rest, ti, tp, at, id0 … |
| 15-UiStudioIcon.js | 93 | UiStudioIcon, inject, apply |
