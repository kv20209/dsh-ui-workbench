/**
 * UI 工作台（dsh-ui-studio）客户端半边 —— 0.2.0 / P1
 *
 * P1 范围（对照边界 v1.0 的验收清单）：
 *   - 画布上的元素能点选、能拖动、能用八个控点改大小；
 *   - 拖动时吸附画布边/中心线与其他元素边缘，并显示参考线；
 *   - 右侧 X/Y/W/H 与选中元素双向联动（改数字即改位置尺寸）；
 *   - 撤销/重做（最多 50 步）、Delete 删除、方向键微调；
 *   - 自动保存到 localStorage，刷新不丢，状态条显示保存时间；
 *   - 左栏组件/形状/装饰点击即往画布加元素。
 *
 * 仍未接（P2 起）：颜色/文字/形状参数编辑、按钮四态、动效、主题色、导出。
 * 这些按钮点了只给一句明确提示，不会假装做了。
 */
window.__ModuleLoader__.load({
  id: 'dsh-ui-studio',
  factory: (require) => {
    var React = require('react')
    var lastGrpClick = { id: '', t: 0 }
    var h = React.createElement
    var PANEL_ID = 'ui-studio'
    var NS = 'dsh-ui-studio'
    var FALLBACK = { 'sidebar.panel': 'UI 工作台' }
    var STORE_KEY = 'dsh-ui-studio:doc:v1'
    var WA = 900
    var HA = 640

    var CSS = `
.uis .uis-left{flex:0 0 auto;width:240px;min-width:200px}
.uis .uis-right{flex:0 0 auto;width:300px;min-width:260px}

.uis.is-compact .uis-left{min-width:180px}
.uis.is-compact .uis-right{min-width:230px}
.uis.is-compact .uis-tabs{padding:0 6px}
.uis.is-compact .uis-tab{padding:0 6px;font-size:11px}
.uis.is-compact .uis-pills{gap:4px}
.uis.is-compact .uis-pill{height:24px;padding:0 6px;font-size:10.5px}
.uis.is-compact .uis-top{padding:0 8px;gap:6px}
.uis.is-compact .uis-brand small{display:none}
.uis.is-compact .uis-sect{padding:8px 0 10px}
.uis.is-compact .uis-pgrid{grid-template-columns:1fr}
.uis.is-compact .uis-stage{padding:10px 12px}
.uis-drow{display:flex;align-items:center;gap:6px}
.uis-drow .uis-fld{flex:1;margin:0}
.uis-drop{margin-left:6px;width:26px;height:26px;border-radius:7px;border:1px solid #2a3446;background:#1b2230;color:#c3ccdb;font-size:13px;line-height:1;cursor:pointer}
.uis-drop:hover{border-color:#4f7cff;color:#fff;background:#212b3c}
.uis-drop:active{transform:translateY(1px)}
.uis-num{cursor:ns-resize}
.uis-canvas .uis-el[data-kind="shape"] *{pointer-events:none}
.uis-canvas .uis-el:hover{outline:1px dashed rgba(79,124,255,.55);outline-offset:0}
.uis-canvas{overflow:hidden}
  .e-ctext{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:6px;font-size:13px;color:#243044;white-space:pre-wrap;text-align:center}
  .uis-ask-wrap{position:fixed;inset:0;z-index:240;background:rgba(6,10,16,.45);display:flex;align-items:flex-start;justify-content:center;padding-top:18vh}
  .uis-ask{background:#151b26;border:1px solid #2a3446;border-radius:12px;width:300px;box-shadow:0 20px 60px rgba(0,0,0,.55);overflow:hidden}
  .uis-ask-h{padding:12px 14px 0;font-size:12.5px;font-weight:600;color:#e7edf7}
  .uis-ask-t{font-size:10.5px;color:#7b8496;padding:4px 14px 10px}
  .uis-ask-i{display:block;width:calc(100% - 28px);margin:0 14px;height:30px;border-radius:7px;border:1px solid #2a3446;background:#0f141d;color:#e7edf7;padding:0 8px;font-size:12px;outline:none;font-family:inherit;box-sizing:border-box}
  .uis-ask-i:focus{border-color:#4f7cff}
  .uis-ask-f{display:flex;justify-content:flex-end;gap:8px;padding:12px 14px 14px}
  .uis-ask-b{height:28px;min-width:64px;padding:0 12px;border-radius:7px;border:1px solid #2a3446;background:#1b2230;color:#cfd6e4;font-size:12px;font-family:inherit;cursor:pointer}
  .uis-ask-b:hover{background:#232c3d}
  .uis-ask-b.pri{background:#2f5df0;border-color:#2f5df0;color:#fff}
  .uis-ask-b.pri:hover{background:#3b68f5}

.uis{position:relative;height:100%;min-height:0;display:flex;flex-direction:column;background:#15181f;color:#e7eaf2;font:13px/1.5 system-ui,-apple-system,"Microsoft YaHei",sans-serif;overflow:hidden}
.uis *{box-sizing:border-box}
.uis-top{position:relative;min-height:50px;flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:7px 12px;border-bottom:1px solid #242b38;background:#171b23}
.uis-brand{display:flex;align-items:center;gap:8px;min-width:0}
.uis-logo{width:26px;height:26px;flex:0 0 auto;border-radius:8px;background:linear-gradient(135deg,#4f7cff,#8f6bff);display:grid;place-items:center;color:#fff;font-size:12px;font-weight:700;letter-spacing:.5px}
.uis-brandtext{display:flex;flex-direction:column;line-height:1.25;min-width:0}
.uis-brandtext b{font-size:13px;font-weight:600;white-space:nowrap}
.uis-brandtext span{font-size:11px;color:#7b8496;white-space:nowrap}
.uis-pills{display:flex;gap:6px;margin-left:6px;overflow:hidden}
.uis-pill{height:26px;padding:0 10px;border-radius:7px;border:1px solid #2b3342;background:#1c2230;color:#aeb6c6;font-size:12px;display:flex;align-items:center;gap:6px;white-space:nowrap;cursor:pointer;flex:0 0 auto}
.uis-pill:hover{border-color:#3a4557}
.uis-pill.on{border-color:#3f5bd0;background:#212b4a;color:#c9d4f5}
.uis-pages{display:flex;align-items:center;gap:6px;flex:1 1 360px;min-width:260px;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;scrollbar-width:none;-ms-overflow-style:none}
.uis-pages::-webkit-scrollbar{height:0;width:0}
.uis-pages::-webkit-scrollbar-track{background:transparent}
.uis-pages::-webkit-scrollbar-thumb{background:#39445a;border-radius:3px}
.uis-pages::-webkit-scrollbar-thumb:hover{background:#4f7cff}
.uis-top>.uis-btn{flex:0 0 auto}
.uis-top>.uis-padd{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.uis-top>.uis-pills{order:10;flex:1 0 100%;min-width:0;overflow-x:auto;scrollbar-width:none;-ms-overflow-style:none}
.uis-top>.uis-spacer{display:none}
.uis-top>.uis-pills::-webkit-scrollbar{height:0;width:0}
.uis-brand{flex:0 0 auto}
.uis-pages{position:relative;padding-bottom:4px}
.uis-ptrack{display:none!important;position:absolute;left:0;width:0;bottom:1px;height:5px;border-radius:3px;background:rgba(255,255,255,.08);display:none}
.uis-ptrack.on{display:block}
.uis-pthumb{position:absolute;left:0;top:0;height:5px;border-radius:3px;background:#4a5670;cursor:pointer;transition:background .15s}
.uis-ptrack:hover .uis-pthumb{background:#4f7cff}
.uis-ptrack.drag .uis-pthumb{background:#4f7cff}
.uis-top.tight .uis-brandtext span{display:none}
.uis-top.tight .uis-brandtext b{font-size:12px}
.uis-pagetab{height:26px;padding:0 10px;border-radius:7px;border:1px solid #2b3342;background:#1c2230;color:#9aa4b6;font-size:12px;display:flex;align-items:center;cursor:pointer;white-space:nowrap;flex:0 0 auto}
.uis-pagetab:hover{border-color:#3a4557;color:#e7eaf2}
.uis-pagetab.on{background:#2a3550;border-color:#4f7cff;color:#dce6fb}
.uis-pagetab.add{padding:0 8px;color:#8d97a8;font-size:14px}
.uis-pagetab .x{margin-left:6px;font-size:12px;line-height:1;opacity:.45;border-radius:4px;padding:1px 3px}
.uis-pagetab:hover .x,.uis-pagetab.on .x{opacity:.9}
.uis-pagetab .x:hover{background:#3a2020;color:#ffb3b3}
.uis-pagetab.modal{border-style:dashed;border-color:#6b4dff;color:#c9bcff}
.uis-pagetab.modal.on{background:#2a2350;border-style:solid}
.uis-modalbanner{display:flex;align-items:center;gap:8px;height:26px;padding:0 10px;border-radius:7px;border:1px solid #6b4dff;background:#231d3d;color:#dcd4ff;font-size:12px;flex:0 0 auto;white-space:nowrap;max-width:230px;overflow:hidden}
.uis-modalbanner .back{margin-left:auto;cursor:pointer;color:#a99cff}
.uis-modalbanner .back:hover{color:#fff}
.uis-mini4{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.uis-mini5{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
.uis-mini4 div,.uis-mini5 div{height:26px;padding:0 6px;border-radius:7px;border:1px solid #2a3446;background:#1b2230;display:grid;place-items:center;font-size:11px;color:#c3ccdb;cursor:pointer;transition:background .12s,border-color .12s,color .12s}
.uis-mini4 div:hover,.uis-mini5 div:hover{background:#212b3c;border-color:#4f7cff;color:#fff}
.uis-mini4 div.on,.uis-mini5 div.on{background:#2f5fd0;border-color:#2f5fd0;color:#fff;font-weight:600}
.uis-mini5 div{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px}

.uis-sel{width:100%;height:26px;border-radius:7px;border:1px solid #2b3446;background:#0f1520;color:#dfe6f3;font-size:12px;padding:0 6px;margin-top:6px}
.uis-chk{display:flex;align-items:center;gap:6px;color:#9aa4b6;font-size:12px;margin-top:8px;cursor:pointer}
.uis-chk input{accent-color:#4f7cff}
.uis-pill em{font-style:normal;color:#6b7488}
.uis-spacer{flex:1}
.uis-btn{height:28px;padding:0 12px;border-radius:7px;border:1px solid #2b3342;background:#1c2230;color:#cfd6e4;font-size:12px;display:flex;align-items:center;gap:6px;white-space:nowrap;cursor:pointer;user-select:none}
.uis-btn:hover{border-color:#3a4557;color:#e7eaf2}
.uis-btn.off{opacity:.42;cursor:not-allowed}
.uis-btn.primary{background:linear-gradient(135deg,#3f6bff,#6b4dff);border-color:transparent;color:#fff}
.uis-btn.primary:hover{filter:brightness(1.06)}
.uis-body{flex:1;display:flex;min-height:0}
.uis-left{width:264px;flex:0 0 264px;border-right:1px solid #242b38;display:flex;flex-direction:column;min-height:0;background:#151a22}
.uis-preh{display:flex;align-items:center;gap:8px;padding:10px 10px 2px;flex-wrap:wrap}
.uis-preh .uis-pbtn.sm{height:26px;padding:0 10px;font-size:12px}
.uis-preh i{font-style:normal;font-size:11px;color:#6f7a8d}
.uis-pcard.mine{position:relative}
.uis-pops{display:flex;gap:8px;margin-top:2px}
.uis-pops a{font-size:11px;color:#8ea0ff;cursor:pointer}
.uis-pops a:hover{color:#c7d2ff;text-decoration:underline}
.uis-pops a.del{color:#ff8f8f}
.uis-mineempty{margin:6px 0;padding:9px 10px;border:1px dashed #3a4557;border-radius:8px;color:#9fb0c8;font-size:11.5px;text-align:center;cursor:pointer}
.uis-mineempty:hover{border-color:#4f7cff;color:#cfe0ff}
.uis-sub{display:flex;align-items:baseline;gap:6px;padding:12px 10px 0;font-size:12px;font-weight:600;color:#dbe3f2}
.uis-sub i{font-style:normal;font-weight:400;font-size:10.5px;color:#6f7a8d}
.uis-pgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;padding:8px 10px 10px}
  .uis-pcard{display:flex;flex-direction:column;gap:2px;align-items:flex-start;text-align:left;min-height:0;padding:8px 9px 7px;border-radius:9px;border:1px solid #2a3242;background:linear-gradient(180deg,#1c2231,#191f29);color:#cfd6e4;font-family:inherit;cursor:pointer;min-width:0;transition:border-color .12s,background .12s,transform .08s}
  .uis-pcard:hover{border-color:#4f7cff;background:#1e2634;box-shadow:0 2px 10px rgba(0,0,0,.25)}.uis-pcard:active{transform:scale(.985)}
  .uis-pcard b{font-size:12px;line-height:16px;color:#e7edf7;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .uis-pcard small{font-size:10px;color:#828da6;line-height:14px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .uis-pcard i{font-style:normal;font-size:10px;color:#7f9bff;margin-top:1px;opacity:0;transition:opacity .12s}.uis-pcard:hover i{opacity:1}
  .uis-tabs{display:flex;gap:4px;padding:8px 10px;border-bottom:1px solid #242b38;flex:0 0 auto}
.uis-tab{flex:1;height:28px;border-radius:7px;font-size:12px;color:#9aa4b6;display:grid;place-items:center;cursor:pointer;user-select:none}
.uis-tab:hover{background:#1c222d;color:#cfd6e4}
.uis-tab.on{background:#232b3c;color:#e7eaf2}
.uis-lhead{display:flex;justify-content:space-between;align-items:center;padding:8px 12px 4px;font-size:11px;color:#7d8798}
.uis-lpage{display:flex;align-items:center;gap:8px;height:26px;margin:2px 8px;padding:0 8px;border-radius:6px;background:#1b212b;font-size:12px;color:#cfd6e4;cursor:pointer}
.uis-lpage:hover{background:#222a37}
.uis-lpage.other{background:transparent;border:1px dashed #2b3342}
.uis-lpname{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.uis-lcnt{font-size:10.5px;color:#7d8798;font-style:normal}
.uis-lrow{display:flex;align-items:center;gap:6px;height:24px;margin:1px 8px;padding:0 6px;border-radius:5px;font-size:11.5px;color:#b7c0cf;cursor:pointer;user-select:none}
.uis-lrow:hover{background:#1e2531}
.uis-lrow.on{background:#25314a;color:#e7eaf2}
.uis-lrow.hide{opacity:.45}
.uis-lrow.msel{background:#1d2a44}
.uis-lrow.kid{padding-left:22px;font-size:11px;color:#9aa5b8}
.uis-lrow.kid .uis-lico:before{background:#7d8798;width:4px;height:4px}
.uis-lrow.drop{outline:1px solid #4f7cff;outline-offset:-1px}
.uis-marq{position:absolute;border:1px solid #4f7cff;background:rgba(79,124,255,.14);pointer-events:none;z-index:7}
.uis-lico{width:18px;display:flex;justify-content:center;flex:0 0 18px}
.uis-lico:before{content:'';width:6px;height:6px;border-radius:2px;background:#4f7cff;opacity:.75}
    .uis-lname{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.uis-lbdg{font-style:normal;font-size:9.5px;padding:0 3px;border-radius:3px;background:#243049;color:#9fb0ff}
.uis-lbdg.n{background:#3a2c1c;color:#e0b26a}
.uis-lyi{font-style:normal;font-size:11px;color:#6d778a;padding:0 2px}
.uis-lyi:hover{color:#cfd6e4}
.uis-lyi.off{color:#4a5261}
.uis-lyi.lock{color:#e0b26a}
.uis-lempty{padding:10px 12px;font-size:11px;color:#5f6878}
.uis-lsub{padding:10px 12px 4px;font-size:10.5px;color:#5f6878}
.uis-lscroll{position:relative}
.uis-lhelp{position:absolute;top:6px;right:8px;right:10px;bottom:8px;z-index:3}
.uis-lhelp summary{list-style:none;width:20px;height:20px;border-radius:50%;border:1px solid #2a3442;background:#1b2230;color:#8f9bb0;font-size:11px;display:grid;place-items:center;cursor:pointer}
.uis-lhelp summary::-webkit-details-marker{display:none}
.uis-lhelp summary:hover{border-color:#4f7cff;color:#cfe0ff}
.uis-lhelp-c{position:absolute;right:0;top:26px;width:228px;padding:10px 12px;border-radius:9px;border:1px solid #2a3442;background:#161c27;color:#9aa4b6;font-size:10.5px;line-height:1.75;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.uis-ltype{width:14px;text-align:center;color:#6f7a8d;font-size:10px;flex:0 0 14px}
.uis-dropzone{position:sticky;top:0;z-index:3;margin:6px 10px 4px;height:24px;border:1px dashed #33405a;border-radius:7px;display:grid;place-items:center;font-size:10.5px;color:#7d879b;background:#151a22}.uis-dropzone:hover{border-color:#4f7cff;color:#a9b8ff}
.uis-lnote{padding:10px 12px;font-size:10.5px;color:#5b6474;line-height:1.7}
.uis-el.is-hidden{opacity:.15;pointer-events:none}
.uis-lrow.grp{background:#1c2333;border-radius:6px;height:26px;margin:1px 0;box-shadow:inset 2px 0 0 #4f7cff}
.uis-lico.fold{width:13px;height:11px;border-radius:2px;background:#c9a227;position:relative}
.uis-lico.fold:after{content:'';position:absolute;left:1px;top:-3px;width:6px;height:3px;border-radius:1px;background:#c9a227}
.uis-ltri{margin-left:auto;padding:0 4px;color:#9fb0c8;font-size:10px;cursor:pointer;line-height:1}
.uis-ltri:hover{color:#fff}
.uis-lgx.txt{flex:0 0 auto;padding:0 5px;height:17px;line-height:17px;border-radius:4px;background:#232c40;color:#9db0d8;font-size:10.5px;font-style:normal;margin-left:4px;cursor:pointer}.uis-lgx.txt:hover{background:#2f3d5e;color:#cfe0ff}.uis-lgx{padding:0 3px;font-size:12px;padding:0 3px;color:#6c7890;font-size:12px;cursor:pointer}
.uis-lgx:hover{color:#ff7a7a}
.uis-laybar{position:sticky;bottom:0;display:flex;gap:6px;padding:8px 2px 0;background:linear-gradient(rgba(21,26,35,0),#151a23 38%)}
.uis-laybar button{flex:1;min-width:0;height:26px;padding:0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:7px;border:1px solid #2a3242;background:#1b2230;color:#cfd6e4;font-size:11px;font-family:inherit;cursor:pointer}
.uis-laybar button:hover{background:#25314a}
.uis-laybar button:disabled{opacity:.38;cursor:default}
.uis-menu{position:fixed;z-index:60;min-width:200px;background:#1b2230;border:1px solid #2c3547;border-radius:10px;padding:6px;box-shadow:0 14px 34px rgba(0,0,0,.45)}
.uis-menu .mi{height:26px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 9px;border-radius:6px;font-size:12px;color:#cfd6e4;cursor:pointer;white-space:nowrap}
.uis-menu .mi:hover{background:#25314a;color:#fff}
.uis-menu .mi.dis{opacity:.36;pointer-events:none}
.uis-menu .mi em{font-style:normal;font-size:11px;color:#69718a}
.uis-menu .sep{height:1px;background:#2a3242;margin:5px 4px}
.uis-menu .mt{font-size:10px;color:#5d6679;padding:2px 9px 4px}
.uis-lscroll{flex:1;overflow-y:auto;overflow-x:hidden;padding:10px 12px 18px}
.uis-lfoot{flex:0 0 auto;padding:2px 12px 10px;border-top:1px solid #222a37}
.uis-lfoot .uis-h{margin:8px 0 6px}
.uis-h{font-size:11px;color:#7b8496;margin:12px 0 6px;display:flex;justify-content:space-between;align-items:center}
.uis-h:first-child{margin-top:2px}
.uis-h small{color:#5f6878;font-size:10px}
.uis-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.uis-grid.s3{grid-template-columns:repeat(3,1fr);gap:6px}
.uis-comp.sm{height:60px;gap:4px;font-size:11px;padding:0 2px}
.uis-comp.sm .uis-glyph{width:26px;height:18px}
.uis-comp.sm .uis-glyph.round{width:18px;height:18px}
.uis-comp.sm .uis-glyph.oval{width:26px;height:16px}
.uis-csub{font-style:normal;font-size:10px;color:#5d6679;margin-top:-2px}
.uis-comp{height:74px;border-radius:9px;border:1px solid #2a3242;background:#1a202b;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;color:#aeb6c6;font-size:12px;cursor:pointer;user-select:none}
.uis-comp:hover{border-color:#3a4557}
.uis-comp.on{border-color:#3f5bd0;background:#1e2740;color:#dfe6fb}
.uis-glyph{width:34px;height:22px;border-radius:4px;background:#39404e}
.uis-glyph.round{border-radius:50%;width:24px;height:24px}
.uis-glyph.oval{border-radius:50%;width:34px;height:20px}
.uis-glyph.text{background:none;color:#9aa4b6;font-size:18px;line-height:22px;text-align:center;font-weight:600}
.uis-glyph.img{border:1px dashed #4a5364;background:#222834;position:relative}
.uis-glyph.slot{border:1px dashed #d9a441;background:rgba(217,164,65,.08)}
.uis-chip{height:26px;border-radius:999px;border:1px solid #2a3242;background:#1a202b;color:#aeb6c6;font-size:11px;padding:0 10px;display:inline-flex;align-items:center;margin:0 6px 6px 0;cursor:pointer;user-select:none}
.uis-chip.on{border-color:#3f5bd0;background:#212b4a;color:#c9d4f5}
.uis-chip:hover{border-color:#3a4557;color:#e7eaf2}
.uis-chip.star{color:#e0b45c}
.uis-search{height:30px;border-radius:7px;border:1px solid #2a3242;background:#1a202b;padding:0 10px;font-size:12px;display:flex;align-items:center;gap:8px;color:#7b8496}
.uis-card2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.uis-anim{position:relative;height:66px;border-radius:9px;border:1px solid #2a3242;background:#1a202b;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:11px;color:#aeb6c6;cursor:pointer}
.uis-anim:hover{border-color:#3a4557}
.uis-anim em.star{position:absolute;right:6px;top:5px;font-style:normal;font-size:11px;color:#5d6579;line-height:1}
.uis-anim em.star.on{color:#e0b45c}
.uis-chips{display:flex;flex-wrap:wrap;gap:6px}
/* CR-17 控件统一：三态 + 统一尺寸 */
.uis-btn:active,.uis-wbtn:active,.uis-pbtn:active,.uis-sbtn:active,.uis-laybar button:active,.uis-mini div:active,.uis-mini2 div:active,.uis-mini3 div:active,.uis-fxg div:active,.uis-chip:active{transform:translateY(1px)}
.uis-btn:focus-visible,.uis-wbtn:focus-visible,.uis-pbtn:focus-visible,.uis-sbtn:focus-visible,.uis-laybar button:focus-visible,.uis-mini div:focus-visible{outline:2px solid #4f7cff;outline-offset:1px}
.uis-btn[disabled],.uis-wbtn[disabled],.uis-pbtn[disabled],.uis-sbtn[disabled],.uis-laybar button[disabled],.uis-chip.off{opacity:.42;cursor:not-allowed;filter:saturate(.5)}
.uis-laybar button:hover:not([disabled]){border-color:#4f7cff;color:#fff}
.uis-mini div.on,.uis-mini2 div.on,.uis-mini3 div.on{box-shadow:0 0 0 1px rgba(79,124,255,.35) inset}
.uis-card{margin:10px 12px;padding:12px;border-radius:10px;border:1px solid #2a3442;background:#171d28}
.uis-card-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:11.5px;color:#c9d3e3}
.uis-card-h small{color:#5f6878;font-size:10px}
.uis-gm{border:1px solid #2a3446;border-radius:9px;background:#1b2230;margin:0 0 8px}
.uis-gm-h{display:flex;align-items:center;gap:6px;height:30px;padding:0 8px;font-size:11px;color:#8f9bb0;cursor:pointer}
.uis-gm-h b{color:#cfe0ff;font-weight:600}
.uis-gm-h .ar{margin-left:auto;color:#6c778a}
.uis-gm[open] .ar,.uis-gm.open .ar{transform:rotate(180deg)}
.uis-gm-b{display:none;padding:2px 6px 6px}
.uis-gm.open .uis-gm-b{display:block}
.uis-gm-o{display:block;padding:5px 8px;border-radius:6px;font-size:11.5px;color:#aeb8c8;cursor:pointer;line-height:1.5}
.uis-gm-o span{display:block;color:#6c778a;font-size:10px;margin-top:1px}
.uis-gm-o:hover{background:#222b3a;color:#e7eaf2}
.uis-gm-o.on{background:rgba(79,124,255,.16);color:#cfe0ff}
.uis-pbtn{margin-top:8px;width:100%;height:30px;border-radius:7px;border:1px solid #3f6bff;background:#2f5df0;color:#fff;font-size:12px;font-family:inherit;cursor:pointer}
.uis-pbtn:hover{background:#3a68ff}
.uis-pbtn:active{transform:translateY(1px)}
.uis-sbtn{margin-top:6px;width:100%;height:28px;border-radius:7px;border:1px solid #2f3a4d;background:#1b2230;color:#cfd6e4;font-size:11.5px;font-family:inherit;cursor:pointer}
.uis-sbtn:hover{border-color:#4f7cff;color:#fff}
.uis-aitools{display:flex;gap:8px;margin-top:8px}
.uis-aitools button{flex:1;min-width:0;height:28px;border-radius:7px;border:1px solid #2f3a4d;background:#1b2230;color:#cfd6e4;font-size:11.5px;font-family:inherit;cursor:pointer}
.uis-aitools button:hover{border-color:#4f7cff;color:#fff}
.uis-aitools button:active{transform:translateY(1px)}
.uis-aitools button:disabled{opacity:.42;cursor:default}
.uis-aitools button:focus-visible{outline:2px solid #4f7cff;outline-offset:1px}
.uis-ares{margin-top:8px;padding:8px;border-radius:8px;border:1px solid #2a3446;background:#161c27;color:#9aa4b6;font-size:10.5px;line-height:1.7;max-height:170px;overflow:auto}
.uis-ares:empty{display:none}
.uis-ares b{color:#dbe4f2;font-weight:600}
.uis-ares .ok{color:#1aa06a}
.uis-ares .bad{color:#e0533d}
.uis-ares .wait{color:#d98a1a}
.uis-ares .it{margin-top:6px}
.uis-ares .it:first-child{margin-top:0}
.uis-ares .models{color:#7d8798;word-break:break-word}
.uis-aichip{display:inline-block;margin:3px 4px 0 0;padding:0 6px;height:18px;line-height:18px;border-radius:5px;border:1px solid #2f3a4d;background:#1b2230;color:#9db0ff;font-size:10px;cursor:pointer;font-style:normal}
.uis-aichip:hover{border-color:#4f7cff;color:#cfe0ff}
.uis-acc{margin:12px;border-radius:10px;border:1px solid #2a3442;background:#151b25}
.uis-acc summary{list-style:none;padding:10px 12px;display:flex;justify-content:space-between;cursor:pointer;font-size:11.5px;color:#c9d3e3}
.uis-acc summary::-webkit-details-marker{display:none}
.uis-acc summary small{color:#5f6878;font-size:10px}
.uis-acc-b{padding:0 12px 12px}
.uis-gen{width:100%;box-sizing:border-box;min-height:88px;resize:vertical;border-radius:8px;border:1px solid #2a3446;background:#1b2230;color:#cfd6e4;font-size:12px;line-height:1.6;padding:8px 10px;font-family:inherit;outline:none}
.uis-gen:focus{border-color:#4f7cff}
.uis-gen-in{width:100%;box-sizing:border-box;height:26px;margin:4px 0;border-radius:7px;border:1px solid #2a3446;background:#1b2230;color:#cfd6e4;font-size:11px;padding:0 8px;font-family:inherit;outline:none}
.uis-gen-in:focus{border-color:#4f7cff}
.uis-mine em.star{font-style:normal;color:#5d6579;cursor:pointer}
.uis-mine em.star.on{color:#e0b45c}
.nomotion .uis-el{animation-play-state:paused!important}
.uis-anim .sq{width:22px;height:16px;border-radius:4px;background:linear-gradient(135deg,#4f7cff,#8f6bff)}
.uis-anim b{font-weight:500}
.uis-anim i{font-style:normal;color:#69718a;font-size:10px}
.uis-row{display:flex;align-items:center;justify-content:space-between;gap:8px;height:34px;border-bottom:1px solid #1e2431;font-size:11px;color:#9aa4b6}
.uis-row b{color:#cfd6e4;font-weight:500}
.uis-mine{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px;border-radius:9px;border:1px solid #2a3242;background:#1a202b;margin-bottom:8px}
.uis-mine div{display:flex;flex-direction:column;gap:2px;min-width:0}
.uis-mine b{font-size:12px;font-weight:500;color:#dfe4ee}
.uis-mine span{font-size:10px;color:#69718a}
.uis-mine em{font-style:normal;color:#e0b45c}
.uis-dash{border:1px dashed #2f3a4d;border-radius:9px;height:32px;display:grid;place-items:center;color:#69718a;font-size:11px;margin-top:4px;cursor:pointer}
.uis-stage{flex:1;min-width:0;display:flex;flex-direction:column;background:#0f1218}
.uis.is-pv .uis-left,.uis.is-pv .uis-right{display:none}
.uis.is-pv .uis-canvaswrap{cursor:default}
.uis.is-pv .uis-selbox,.uis.is-pv .uis-ctag,.uis.is-pv .uis-marquee,.uis.is-pv .uis-guides,.uis.is-pv .uis-h{display:none!important}
.uis.is-pv .uis-el{cursor:pointer}
.uis.is-pv .uis-top .uis-btn.edit{opacity:.3;pointer-events:none}
  .uis.is-pv .uis-pages,.uis.is-pv .uis-pills,.uis.is-pv .uis-zoombadge,.uis.is-pv .uis-status,.uis.is-pv .uis-stagebar,.uis.is-pv .uis-top .uis-btn{display:none!important}
  .uis.is-pv .uis-top .uis-btn.pv,.uis.is-pv .uis-top .uis-btn.primary{display:inline-flex!important}
.uis-pvtag{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:80;background:#141a24;border:1px solid #2c3444;color:#9fb0c8;font-size:11px;padding:4px 10px;border-radius:20px}
.uis-stagebar{height:34px;flex:0 0 auto;display:flex;align-items:center;gap:14px;padding:0 14px;border-bottom:1px solid #1d2430;color:#7b8496;font-size:11px;white-space:nowrap;overflow:hidden}
.uis-stagebar b{color:#9aa4b6;font-weight:500}
.uis-canvaswrap{flex:1;min-height:0;overflow:auto;display:flex;align-items:flex-start;justify-content:flex-start;padding:24px}
.uis-canvaswrap > .uis-canvaswrap-in, .uis-canvaswrap > .uis-canvas{margin:auto}
.uis-canvaswrap > .uis-fx{margin:auto}
.uis-canvasbox{position:relative;flex:0 0 auto}
.uis-canvas{background:#fff;border-radius:10px;color:#1c2330;box-shadow:0 18px 44px rgba(0,0,0,.5);transform-origin:top left;position:relative}
.uis-zoombadge .zbtn{cursor:pointer;padding:0 4px;border-radius:4px;color:#cfd6e4}
.uis-zoombadge .zbtn:hover{background:#232b3a;color:#fff}
.uis-canvaswrap{overflow:auto}
.uis-canvaswrap.space-pan{cursor:grab}
.uis-canvaswrap.space-pan:active{cursor:grabbing}
.uis-zoombadge{position:absolute;right:0;bottom:-32px;height:24px;display:flex;align-items:center;gap:8px;padding:0 9px;border-radius:6px;background:#1b2230;border:1px solid #2b3342;color:#9aa4b6;font-size:11px}
.uis-right{width:320px;flex:0 0 320px;overflow-y:auto;overflow-x:hidden;background:#151a22;border-left:1px solid #242b38;padding:0 12px 16px}
.uis-rhead{height:42px;display:flex;align-items:center;justify-content:space-between;color:#dfe4ee;font-size:13px;gap:8px}
.uis-rhead small{color:#69718a;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.uis-sect{padding:10px 0 12px;border-top:1px solid #212836}
.uis-sect h4{margin:0 0 8px;font-size:11px;color:#7b8496;font-weight:500;display:flex;justify-content:space-between;align-items:center;gap:8px}
.uis-sect h4 span{color:#5f6878;font-size:10px;flex:0 0 auto;white-space:nowrap}
.uis-f2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.uis-fld{display:flex;align-items:center;gap:6px;height:28px;border-radius:6px;border:1px solid #2a3242;background:#1a202b;padding:0 8px;color:#cfd6e4;font-size:12px}
.uis-fld span{color:#7b8496;font-size:11px;min-width:10px}
.uis-fld b{margin-left:auto;font-weight:500;color:#9aa4b6;font-size:10px}
.uis-num{width:100%;min-width:0;background:none;border:0;outline:0;color:#dfe4ee;font:inherit;padding:0;text-align:left}
.uis-num:focus{color:#fff}
.uis-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.uis-seg:has(> div:nth-child(5)):not(:has(> div:nth-child(6))){grid-template-columns:repeat(3,1fr)}
.uis-seg>div{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.uis-seg div:active{transform:translateY(1px)}
.uis-seg div{height:28px;padding:0 6px;border-radius:7px;border:1px solid #2a3446;background:#1b2230;display:grid;place-items:center;font-size:11.5px;color:#c3ccdb;cursor:pointer;transition:background .12s ease,border-color .12s ease,color .12s ease,transform .08s ease}
.uis-seg div:hover{background:#212b3c;border-color:#4f7cff;color:#e7eaf2}
.uis-seg div.on{background:#2f5fd0;border-color:#2f5fd0;color:#fff;font-weight:600}
.uis-swatches{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.uis-sw{width:22px;height:22px;border-radius:6px;border:1px solid rgba(255,255,255,.14);cursor:pointer}
.uis-sw.more{background:conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);position:relative}
.uis-cpop{position:fixed;z-index:70;width:200px;background:#1b2230;border:1px solid #2c3547;border-radius:10px;padding:10px;box-shadow:0 14px 34px rgba(0,0,0,.45)}
.uis-cpop .sv{position:relative;width:180px;height:110px;border-radius:6px;cursor:crosshair;overflow:hidden;touch-action:none}
.uis-cpop .sv i{position:absolute;width:11px;height:11px;border:2px solid #fff;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 1px rgba(0,0,0,.55);pointer-events:none}
.uis-cpop .hue{position:relative;width:180px;height:12px;border-radius:6px;margin-top:10px;cursor:pointer;touch-action:none;background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)}
.uis-cpop .hue i{position:absolute;top:-3px;width:8px;height:18px;border-radius:3px;border:2px solid #fff;transform:translateX(-50%);box-shadow:0 0 0 1px rgba(0,0,0,.55);pointer-events:none}
.uis-cpop .row{display:flex;align-items:center;gap:6px;margin-top:10px}
.uis-cpop .prev{width:26px;height:26px;border-radius:6px;border:1px solid rgba(255,255,255,.18);flex:0 0 auto}
.uis-cpop .row .uis-hex{flex:1;min-width:0}
.uis-cpop .recent{display:flex;gap:5px;flex-wrap:wrap;margin-top:9px}
.uis-cpop .recent i{width:20px;height:20px;border-radius:5px;border:1px solid rgba(255,255,255,.14);cursor:pointer}
.uis-theme{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.uis-theme span{height:22px;padding:0 9px;border-radius:999px;border:1px solid #2a3242;background:#1a202b;color:#9aa4b6;font-size:10px;display:inline-flex;align-items:center;gap:5px}
.uis-theme i{width:8px;height:8px;border-radius:50%;display:inline-block}
.uis-animrow{height:30px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-radius:6px;border:1px solid #2a3242;background:#1a202b;padding:0 9px;font-size:11px;color:#cfd6e4;margin-bottom:6px}
.uis-animrow span{color:#69718a;font-size:10px}
.uis-p2{opacity:.72}
.uis-p2 .uis-seg div,.uis-p2 .uis-sw,.uis-p2 .uis-animrow{cursor:pointer}
.uis-status{height:28px;flex:0 0 auto;display:flex;align-items:center;gap:16px;padding:0 14px;border-top:1px solid #242b38;background:#171b23;color:#69718a;font-size:11px;white-space:nowrap;overflow:hidden}
.uis-status .dot{width:6px;height:6px;border-radius:50%;background:#3ecf8e;display:inline-block;margin-right:6px;vertical-align:middle}
.uis-status .dot.dirty{background:#e0b45c}
.uis-status .r{margin-left:auto;display:flex;gap:14px}
.uis-toast{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);max-width:70%;padding:8px 14px;border-radius:8px;background:#232b3c;border:1px solid #38445a;color:#dfe4ee;font-size:12px;box-shadow:0 10px 30px rgba(0,0,0,.45);z-index:9}

/* —— 画布元素 —— */
.uis-el{position:absolute;user-select:none;overflow:hidden;z-index:1;border-radius:var(--elr,0)}
.e-rect{position:absolute;inset:0;background:var(--elbg,#ffffff);border-radius:var(--elr,0)}
.e-div{position:absolute;inset:0;background:var(--elbg,#d8e0ee);border-radius:var(--elr,0)}
.uis-fx{position:absolute;inset:0;z-index:0;pointer-events:none}
.uis-bgimg{position:absolute;inset:0;z-index:0;pointer-events:none;background-repeat:no-repeat;background-position:center;transform-origin:center center}
.uis-bgimg .dim{position:absolute;inset:0;background:#000}
.uis-ctag{position:absolute;z-index:5;height:18px;padding:0 7px 0 6px;border-radius:0 4px 4px 0;background:#2f5df0;color:#fff;font-size:10px;line-height:18px;display:flex;align-items:center;cursor:pointer;white-space:nowrap;opacity:.9}
.uis-ctag:hover{opacity:1}
.uis-modal{position:fixed;inset:0;background:rgba(5,9,16,.62);display:flex;align-items:center;justify-content:center;z-index:60}
.uis-mcard{width:580px;max-width:calc(100vw - 40px);background:#141a24;border:1px solid #27303f;border-radius:14px;padding:18px 20px 16px;color:#e6ecf7;box-shadow:0 24px 64px rgba(0,0,0,.55);font-size:12px;line-height:1.6}
.uis-mcard h3{margin:0 0 4px;font-size:14px}
.uis-mcard .sub{color:#8d97a8;margin-bottom:12px}
.uis-mcard .row{display:flex;align-items:center;gap:8px;margin:6px 0}
.uis-mcard .row b{font-weight:500;color:#c6cede;width:86px;flex:0 0 auto}
.uis-mcard input{flex:1;height:30px;border-radius:8px;border:1px solid #2b3446;background:#0f1520;color:#e6ecf7;padding:0 10px;font-size:12px}
.uis-expopts{display:flex;flex-wrap:wrap;gap:12px}
.uis-expchk{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#c8d2e4;cursor:pointer}
.uis-expchk input{width:13px;height:13px;accent-color:#4f7cff;cursor:pointer}
.uis-expdone{display:flex;align-items:center;gap:8px;margin:8px 0 2px;padding:7px 9px;border:1px solid #2a3442;border-radius:7px;background:#141922;font-size:11.5px;color:#8f9bb3}
.uis-expdone code{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,Consolas,monospace;color:#a9b8ff}
.uis-mcard .list{border:1px solid #232c3b;border-radius:10px;padding:8px 10px;margin:10px 0;background:#111823}
.uis-mcard .list div{display:flex;justify-content:space-between;color:#b9c2d2;line-height:1.9}
.uis-mcard .list i{font-style:normal;color:#6f7a8c}
.uis-mcard .msg{margin:8px 0 2px;color:#8fd0a8;word-break:break-all}
.uis-mcard .msg.err{color:#f08a8a}
.uis-mcard .foot{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.uis-fx canvas{display:block;width:100%;height:100%}
/* CR-22 元素内背景特效：只铺在元素内部，内容在其上层 */
.uis-efx{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;border-radius:inherit}
.uis-efx canvas{display:block;width:100%;height:100%}
.uis-el-body{position:absolute;inset:0}
/* 有元素内特效时：纯填充类子元素的底色让给外层 .uis-el（否则内层不透明底会盖住特效层）。
   只作用于直接子级，避免影响组内成员；矩形/分割线/按钮的文字与描边不受影响。 */
.uis-el.has-efx > .e-rect,
.uis-el.has-efx > .uis-el-body > .e-rect,
.uis-el.has-efx > .e-div,
.uis-el.has-efx > .uis-el-body > .e-div,
.uis-el.has-efx > .e-btn,
.uis-el.has-efx > .uis-el-body > .e-btn{background:transparent}
.uis-el.has-efx[data-kind="button"]{background:var(--elbg,#2f5df0)}
.uis-xrow{display:flex;align-items:center;gap:8px;margin-top:9px;font-size:11px;color:#8d97a9}
.uis-xrow b{margin-left:auto;color:#dfe4ee;font-weight:500;font-family:Consolas,monospace;font-size:11px}
.uis-range{-webkit-appearance:none;appearance:none;flex:1;height:4px;border-radius:2px;background:#2a3242;outline:0;cursor:pointer}
.uis-tglrow{display:flex;gap:6px}
.uis-tgl{flex:1;height:26px;border-radius:7px;border:1px solid #2a3446;background:#1b2230;color:#8f9bb0;font-size:11px;cursor:pointer}
.uis-tgl.on{background:rgba(79,124,255,.16);border-color:#4f7cff;color:#cfe0ff}
.uis-select2{flex:1;min-width:0;height:24px;border-radius:6px;border:1px solid #2a3446;background:#1b2230;color:#c9d3e3;font-size:11px;padding:0 4px;outline:none}
  .uis-select2:focus{border-color:#4f7cff}
  .uis-popwrap{position:fixed;inset:0;z-index:80;pointer-events:none}
  .uis-popback{position:absolute;inset:0;background:rgba(8,12,20,.45);pointer-events:auto}
  .uis-pop{position:absolute;overflow:hidden;pointer-events:auto;background:#fff;border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.45)}
  .uis-pop.drawer{border-radius:0}
  .uis-popx{position:absolute;right:6px;top:4px;width:22px;height:22px;line-height:20px;text-align:center;border-radius:50%;background:rgba(0,0,0,.22);color:#fff;cursor:pointer;font-size:14px;z-index:3}
  .uis-popin{position:absolute;inset:0}
  .uis-popin .uis-el{position:absolute}
  .uis-range::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#4f7cff;cursor:pointer}
.uis-hex{width:80px;background:#141922;border:1px solid #2a3242;border-radius:6px;color:#dfe4ee;font-size:11px;padding:4px 6px;outline:0;font-family:Consolas,monospace}
.uis-hex:focus{border-color:#3f5bd0}
.uis-cpk{width:24px;height:24px;padding:0;border:1px solid rgba(255,255,255,.16);border-radius:6px;background:none;cursor:pointer}
.uis-mini,.uis-mini2,.uis-mini3{display:grid;gap:5px;margin-top:8px}
.uis-mini{grid-template-columns:repeat(4,1fr)}
.uis-mini2{grid-template-columns:repeat(2,1fr)}
.uis-mini3{grid-template-columns:repeat(3,1fr)}
.uis-mini div,.uis-mini2 div,.uis-mini3 div{height:25px;border-radius:6px;border:1px solid #2a3242;background:#1a202b;display:grid;place-items:center;font-size:10.5px;color:#9aa4b6;cursor:pointer;white-space:nowrap;padding:0 2px}
.uis-mini div:hover,.uis-mini2 div:hover,.uis-mini3 div:hover{border-color:#3a4557;color:#e7eaf2}
.uis-mini div.on,.uis-mini2 div.on,.uis-mini3 div.on{background:#202a44;border-color:#3f5bd0;color:#c9d4f5}
.uis-fxg{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:8px}
.uis-fxg div{height:26px;border-radius:6px;border:1px solid #2a3242;background:#1a202b;display:grid;place-items:center;font-size:10px;color:#9aa4b6;cursor:pointer;white-space:nowrap}
.uis-fxg div:hover{border-color:#3a4557;color:#e7eaf2}
.uis-fxg div.on{background:#202a44;border-color:#4f7cff;color:#c9d4f5}
.uis-note{font-size:10.5px;color:#6b7386;line-height:1.7;margin-top:7px}
.uis-tin{flex:1 1 auto;min-width:0;height:28px;border-radius:7px;border:1px solid #2c3444;background:#141a24;color:#e6ebf4;font-size:12px;padding:0 8px;outline:none}
.uis-tin:focus{border-color:#4f7cff}
.uis-catput{font-size:11px;color:#8ea6ff}
        .uis-tin-multi{height:auto;min-height:54px;padding:6px 8px;line-height:1.55;resize:vertical;font-family:inherit}
.uis-edit{position:absolute;z-index:9;border:1px solid #3f6bff;border-radius:4px;background:#fff;color:#101827;padding:0 4px;outline:none;box-shadow:0 3px 14px rgba(0,0,0,.28);font-family:inherit}
.uis-edit i{font-style:normal}
.uis-wbtn{margin-top:8px;height:30px;width:100%;border-radius:7px;border:1px solid #3a4557;background:#1b2331;color:#dbe2ef;font-size:12px;cursor:pointer}
.uis-wbtn:hover{border-color:#4f7cff;color:#fff}
.uis-el.is-sel{outline:1px solid #3f6bff;outline-offset:0}
.uis-el.is-msel{outline:1px dashed #7aa2ff;outline-offset:0}
.uis-el.is-group{background:transparent!important;box-shadow:none!important}
.uis-el.is-kid{pointer-events:none}
.uis-el.is-kid.is-live{pointer-events:auto;cursor:move}
.uis-el.is-kid.is-kid-sel{outline:1px dashed #7aa2ff;outline-offset:1px}
.uis-el.is-group.is-entered{outline:1px dashed #7aa2ff;outline-offset:2px}
.uis-lock{pointer-events:none}
.uis-selbox{position:absolute;pointer-events:none;z-index:6}
.uis-selbox .lbl{position:absolute;left:0;top:-20px;height:18px;padding:0 7px;border-radius:4px;background:#3f6bff;color:#fff;font-size:10px;display:flex;align-items:center;white-space:nowrap}
.uis-hd{position:absolute;pointer-events:auto;z-index:7;background:transparent}
.uis-hd::after{content:"";position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:2px;background:#fff;border:1px solid #3f6bff;box-sizing:border-box}
.uis-hd[data-d="nw"]{left:-11px;top:-11px;width:22px;height:22px;cursor:nwse-resize}
.uis-hd[data-d="n"]{left:22px;right:22px;top:-11px;height:22px;cursor:ns-resize}
.uis-hd[data-d="ne"]{right:-11px;top:-11px;width:22px;height:22px;cursor:nesw-resize}
.uis-hd[data-d="e"]{right:-11px;top:22px;bottom:22px;width:22px;cursor:ew-resize}
.uis-hd[data-d="se"]{right:-11px;bottom:-11px;width:22px;height:22px;cursor:nwse-resize}
.uis-hd[data-d="s"]{left:22px;right:22px;bottom:-11px;height:22px;cursor:ns-resize}
.uis-hd[data-d="sw"]{left:-11px;bottom:-11px;width:22px;height:22px;cursor:nesw-resize}
.uis-hd[data-d="w"]{left:-11px;top:22px;bottom:22px;width:22px;cursor:ew-resize}
.uis-vtxwrap{position:absolute;inset:0;z-index:8;pointer-events:none}
.uis-vtx{position:absolute;border-radius:50%;background:#fff;border:1px solid #3f6bff;box-shadow:0 1px 3px rgba(15,30,70,.25);pointer-events:auto;cursor:grab;z-index:9}
.uis-vtx:active{cursor:grabbing}
.uis-vtx.add{border:1px dashed #7aa2ff;background:rgba(255,255,255,.8);cursor:copy}
.uis-vtx.add:hover{background:#3f6bff;border-color:#3f6bff}
.uis-guide{position:absolute;background:#ff4d94;pointer-events:none;z-index:8}
.uis-guide.v{top:0;bottom:0;width:1px}
.uis-guide.hz{left:0;right:0;height:1px}
.uis-empty{position:absolute;inset:0;display:grid;place-items:center;color:#a9b4c6;font-size:12px}

/* 组合元素内部 */
.e-head{position:absolute;inset:0;display:flex;align-items:center;gap:14px;padding:0 18px;background:linear-gradient(100deg,#2f5df0,#1f46d6);color:#fff;border-radius:inherit}
.e-grip{display:flex;flex-direction:column;gap:3px;width:16px}
.e-grip i{height:2px;border-radius:2px;background:rgba(255,255,255,.75)}
.e-logo{width:24px;height:24px;border-radius:7px;background:rgba(255,255,255,.18);display:grid;place-items:center;font-size:12px;font-weight:700;flex:0 0 auto}
.e-title{font-size:15px;font-weight:600;letter-spacing:.5px;white-space:nowrap}
.e-nav{display:flex;gap:18px;font-size:12px;color:rgba(255,255,255,.78);white-space:nowrap;overflow:hidden}
.e-nav b{color:#fff;font-weight:500;border-bottom:2px solid #fff;padding-bottom:3px}
.e-search{margin-left:auto;height:28px;min-width:150px;border-radius:999px;background:rgba(255,255,255,.16);display:flex;align-items:center;gap:7px;padding:0 12px;font-size:11px;color:rgba(255,255,255,.86);white-space:nowrap;overflow:hidden}
.e-ava{width:26px;height:26px;border-radius:50%;background:#f2b23e;display:grid;place-items:center;font-size:11px;font-weight:600;color:#5a3b00;flex:0 0 auto}
.e-side{position:absolute;inset:0;background:var(--elbg,#fbfcfe);border-right:1px solid #e8ecf3;padding:14px 12px;display:flex;flex-direction:column;gap:4px;border-radius:inherit}
.e-side .it{height:32px;border-radius:8px;display:flex;align-items:center;gap:9px;padding:0 10px;font-size:12px;color:#4a5464;white-space:nowrap}
.e-side .it.on{background:#eaf0ff;color:#2f5df0;font-weight:500}
.e-side .it i{width:12px;height:12px;border-radius:4px;background:#c9d3e4;display:inline-block;flex:0 0 auto}
.e-h2{position:absolute;inset:0;display:flex;align-items:baseline;gap:10px;overflow:hidden}
.e-h2 b{font-size:17px;color:#1c2330;white-space:nowrap}
.e-h2 span{font-size:11px;color:#8b95a7;white-space:nowrap}
.e-stat{position:absolute;inset:0;border:1px solid #e8ecf3;border-radius:10px;padding:11px 13px;background:var(--elbg,#fff);display:flex;flex-direction:column;justify-content:center;gap:2px;overflow:hidden}
.e-stat u{text-decoration:none;font-size:11px;color:#7b8496}
.e-stat b{font-size:21px;letter-spacing:.5px;white-space:nowrap}
.e-stat em{font-style:normal;font-size:11px;color:#22a06b;white-space:nowrap}
.e-stat em.warn{color:#e5533d}
.e-chart{position:absolute;inset:0;border:1px solid #e8ecf3;border-radius:10px;padding:10px 13px 8px;background:var(--elbg,#fff);overflow:hidden}
.e-chart .top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.e-chart .ttl{font-size:12px;color:#4a5464;white-space:nowrap}
.e-chart .lg{display:flex;align-items:center;gap:8px;font-size:11px;color:#7b8496;white-space:nowrap}
.e-chart .lg i{width:8px;height:8px;border-radius:2px;background:#4f7cff;display:inline-block}
.e-chart .lg i.b{background:#a8bcf7}
.e-bars{position:absolute;left:13px;right:13px;bottom:10px;top:44px;display:flex;align-items:flex-end;gap:18px}
.e-bars i{flex:1;background:#6f8df6;border-radius:3px 3px 0 0;min-height:4px}
.e-slot{position:absolute;inset:0;border:1px dashed #d9a441;border-radius:10px;background:rgba(217,164,65,.05);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#b4822c;overflow:hidden}
.e-fit{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
.e-slot b{font-size:12px;font-weight:600;white-space:nowrap}
.e-slot span{font-size:10px;color:#c19b57;white-space:nowrap}
.e-table{position:absolute;inset:0;border:1px solid #e8ecf3;border-radius:10px;overflow:hidden;background:var(--elbg,#fff);display:flex;flex-direction:column}
.e-table .th,.e-table .tr{display:grid;grid-template-columns:1.4fr 1fr 1fr .8fr;align-items:center;gap:8px;padding:0 13px;flex:0 0 auto}
.e-table .th{height:32px;font-size:11px;color:#8b95a7;border-bottom:1px solid #eef1f6}
.e-table .tr{height:34px;font-size:11px;color:#4a5464;border-bottom:1px solid #f2f5f9}
.e-table .tr:last-child{border-bottom:0}
.e-table .tag{height:19px;padding:0 8px;border-radius:999px;background:#e8f7ef;color:#22a06b;display:inline-flex;align-items:center;font-size:10px;width:max-content}
.e-table .tag.run{background:#eef2ff;color:#4f6ef2}
.e-table .lnk{color:#2f5df0;font-size:11px}
.e-btn{position:absolute;inset:0;border-radius:inherit;background:var(--elbg,#2f5df0);color:var(--elcolor,#fff);display:flex;align-items:center;justify-content:center;font-size:var(--elfs,12px);font-weight:500;box-shadow:0 6px 14px rgba(47,93,240,.28);overflow:hidden}
.e-btn .jump{position:absolute;top:-7px;right:-7px;width:16px;height:16px;border-radius:50%;background:#fff;border:1px solid #2f5df0;color:#2f5df0;font-size:9px;display:grid;place-items:center;line-height:1}
.e-text{position:absolute;inset:0;display:flex;align-items:center;justify-content:var(--elalign,flex-start);font-size:var(--elfs,13px);font-weight:var(--elfw,400);line-height:var(--ellh,1.4);color:var(--elcolor,#243044);overflow:hidden;white-space:pre-wrap;word-break:break-word}
`
