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
  id: 'dsh-ui-workbench',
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

    var TABS = [
      ['pre', '预设'],
  ['comp', '组件'],
      ['anim', '动效库'],
      ['mine', '生成'],
['layer', '图层'],
    ]

    // —— 动效库（FR-8）：61 种内置，全部是 CSS keyframes，导出时原样内联 —— //
    var ANIMS = [
      ['fadeIn', '淡入', 'in', 400, '{from{opacity:0}to{opacity:1}}'],
      ['fadeUp', '上浮淡入', 'in', 420, '{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}'],
      ['fadeDown', '下潜淡入', 'in', 420, '{from{opacity:0;transform:translateY(-18px)}to{opacity:1;transform:none}}'],
      ['fadeLeft', '左滑淡入', 'in', 420, '{from{opacity:0;transform:translateX(22px)}to{opacity:1;transform:none}}'],
      ['fadeRight', '右滑淡入', 'in', 420, '{from{opacity:0;transform:translateX(-22px)}to{opacity:1;transform:none}}'],
      ['zoomIn', '放大进入', 'in', 380, '{from{opacity:0;transform:scale(.86)}to{opacity:1;transform:scale(1)}}'],
      ['zoomOutIn', '缩小进入', 'in', 380, '{from{opacity:0;transform:scale(1.14)}to{opacity:1;transform:scale(1)}}'],
      ['flipX', '水平翻转', 'in', 520, '{from{opacity:0;transform:perspective(600px) rotateY(90deg)}to{opacity:1;transform:perspective(600px) rotateY(0)}}'],
      ['flipY', '垂直翻转', 'in', 520, '{from{opacity:0;transform:perspective(600px) rotateX(90deg)}to{opacity:1;transform:perspective(600px) rotateX(0)}}'],
      ['rotateIn', '旋转进入', 'in', 520, '{from{opacity:0;transform:rotate(-70deg) scale(.9)}to{opacity:1;transform:none}}'],
      ['blurIn', '模糊聚焦', 'in', 560, '{from{opacity:0;filter:blur(10px)}to{opacity:1;filter:blur(0)}}'],
      ['dropIn', '落下进入', 'in', 600, '{from{opacity:0;transform:translateY(-60px)}60%{transform:translateY(6px)}to{opacity:1;transform:none}}'],
      ['rollIn', '滚入', 'in', 620, '{from{opacity:0;transform:translateX(-60px) rotate(-120deg)}to{opacity:1;transform:none}}'],
      ['lightSpeed', '光速进入', 'in', 560, '{from{opacity:0;transform:translateX(120px) skewX(-30deg)}70%{transform:skewX(10deg)}to{opacity:1;transform:none}}'],
      ['jackIn', '弹入', 'in', 640, '{from{opacity:0;transform:scale(.4) rotate(30deg)}to{opacity:1;transform:none}}'],
      ['pulse', '脉冲', 'em', 900, '{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}'],
      ['bounceIn', '弹跳', 'em', 900, '{0%,100%{transform:translateY(0)}30%{transform:translateY(-12px)}55%{transform:translateY(0)}75%{transform:translateY(-5px)}}'],
      ['shake', '抖动', 'em', 600, '{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}'],
      ['swing', '摇摆', 'em', 900, '{0%,100%{transform:rotate(0)}25%{transform:rotate(6deg)}75%{transform:rotate(-6deg)}}'],
      ['wobble', '摇晃', 'em', 900, '{0%,100%{transform:translateX(0) rotate(0)}25%{transform:translateX(-6px) rotate(-3deg)}75%{transform:translateX(6px) rotate(3deg)}}'],
      ['tada', '惊喜', 'em', 900, '{0%,100%{transform:scale(1) rotate(0)}20%{transform:scale(.94) rotate(-4deg)}50%{transform:scale(1.08) rotate(4deg)}80%{transform:scale(.98) rotate(-2deg)}}'],
      ['heartbeat', '心跳', 'em', 1100, '{0%,100%{transform:scale(1)}14%{transform:scale(1.09)}28%{transform:scale(1)}42%{transform:scale(1.07)}}'],
      ['jello', '果冻', 'em', 900, '{0%,100%{transform:skewX(0)}25%{transform:skewX(-8deg)}50%{transform:skewX(6deg)}75%{transform:skewX(-3deg)}}'],
      ['rubber', '橡皮', 'em', 900, '{0%,100%{transform:scale(1,1)}30%{transform:scale(1.14,.86)}60%{transform:scale(.9,1.1)}}'],
      ['flash', '闪烁', 'em', 900, '{0%,100%{opacity:1}50%{opacity:.25}}'],
      ['pop', '弹一下', 'em', 500, '{0%{transform:scale(1)}40%{transform:scale(1.12)}100%{transform:scale(1)}}'],
      ['glowPulse', '光晕', 'em', 1600, '{0%,100%{box-shadow:0 0 0 rgba(79,124,255,0)}50%{box-shadow:0 0 26px rgba(79,124,255,.55)}}'],
      ['float', '漂浮', 'loop', 3200, '{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}'],
      ['drift', '漂移', 'loop', 5200, '{0%,100%{transform:translate(0,0)}33%{transform:translate(6px,-5px)}66%{transform:translate(-5px,4px)}}'],
      ['spinSlow', '慢旋转', 'loop', 6000, '{from{transform:rotate(0)}to{transform:rotate(360deg)}}'],
      ['breathe', '呼吸', 'loop', 2800, '{0%,100%{transform:scale(1);opacity:.92}50%{transform:scale(1.04);opacity:1}}'],
      ['marquee', '跑马灯', 'loop', 4000, '{0%{transform:translateX(0)}100%{transform:translateX(-24px)}}'],
      ['gradientShift', '渐变流动', 'loop', 6000, '{0%{background-position:0% 50%}100%{background-position:200% 50%}}'],
      ['scanline', '扫描线', 'loop', 3000, '{0%{background-position:0 -100%}100%{background-position:0 200%}}'],
      ['blink', '闪烁标', 'loop', 1400, '{0%,100%{opacity:1}50%{opacity:.35}}'],
      ['orbit', '环绕', 'loop', 4200, '{0%{transform:translate(10px,0)}25%{transform:translate(0,10px)}50%{transform:translate(-10px,0)}75%{transform:translate(0,-10px)}100%{transform:translate(10px,0)}}'],
      ['riseIn', '升起入场', 'in', 480, '{from{opacity:0;transform:translateY(44px) scale(.96)}70%{opacity:1}to{opacity:1;transform:none}}'],
      ['zoomBlurIn', '模糊放大入场', 'in', 560, '{from{opacity:0;transform:scale(1.18);filter:blur(8px)}to{opacity:1;transform:scale(1);filter:blur(0)}}'],
      ['skewIn', '斜切入场', 'in', 520, '{from{opacity:0;transform:translateX(-40px) skewX(14deg)}to{opacity:1;transform:none}}'],
      ['swingIn', '摇摆入场', 'in', 620, '{from{opacity:0;transform:rotate(-14deg) translateY(-18px)}60%{transform:rotate(4deg)}to{opacity:1;transform:none}}'],
      ['spiralIn', '螺旋入场', 'in', 640, '{from{opacity:0;transform:rotate(-160deg) scale(.4)}to{opacity:1;transform:rotate(0) scale(1)}}'],
      ['dropBounceIn', '弹跳落下', 'in', 700, '{0%{opacity:0;transform:translateY(-80px)}55%{opacity:1;transform:translateY(8px)}75%{transform:translateY(-4px)}100%{transform:none}}'],
      ['flipIn3D', '3D 翻页', 'in', 640, '{from{opacity:0;transform:perspective(800px) rotateX(72deg) translateY(-20px)}to{opacity:1;transform:none}}'],
      ['stretchIn', '横向展开', 'in', 520, '{from{opacity:.2;transform:scaleX(.2);transform-origin:left center}to{opacity:1;transform:scaleX(1)}}'],
      ['popIn', '弹性弹入', 'in', 600, '{0%{opacity:0;transform:scale(.5)}55%{opacity:1;transform:scale(1.06)}75%{transform:scale(.98)}100%{transform:scale(1)}}'],
      ['pulseRing', '波纹脉冲', 'em', 1400, '{0%{box-shadow:0 0 0 0 rgba(79,124,255,.45)}70%{box-shadow:0 0 0 16px rgba(79,124,255,0)}100%{box-shadow:0 0 0 0 rgba(79,124,255,0)}}'],
      ['shakeY', '纵向抖动', 'em', 700, '{0%,100%{transform:translateY(0)}20%{transform:translateY(-5px)}40%{transform:translateY(5px)}60%{transform:translateY(-3px)}80%{transform:translateY(3px)}}'],
      ['swingSoft', '轻摆', 'em', 1200, '{0%,100%{transform:rotate(0)}30%{transform:rotate(3deg)}70%{transform:rotate(-3deg)}}'],
      ['jellySoft', '软果冻', 'em', 1000, '{0%,100%{transform:scale(1,1)}25%{transform:scale(1.06,.94)}55%{transform:scale(.95,1.05)}80%{transform:scale(1.02,.98)}}'],
      ['flipXEm', '横向翻转', 'em', 900, '{0%,100%{transform:perspective(600px) rotateY(0)}50%{transform:perspective(600px) rotateY(180deg)}}'],
      ['buzz', '蜂鸣颤动', 'em', 360, '{0%,100%{transform:translate(0,0)}25%{transform:translate(1.6px,-1.2px)}50%{transform:translate(-1.4px,1.2px)}75%{transform:translate(1.2px,1.4px)}}'],
      ['flashFast', '快闪', 'em', 600, '{0%,100%{opacity:1}25%{opacity:.15}50%{opacity:1}75%{opacity:.15}}'],
      ['glowSoft', '柔光呼吸', 'em', 2200, '{0%,100%{text-shadow:0 0 0 rgba(122,162,255,0)}50%{text-shadow:0 0 14px rgba(122,162,255,.65)}}'],
      ['spinRev', '反向旋转', 'loop', 7000, '{from{transform:rotate(0)}to{transform:rotate(-360deg)}}'],
      ['floatDiag', '斜向漂浮', 'loop', 4200, '{0%,100%{transform:translate(0,0)}50%{transform:translate(8px,-10px)}}'],
      ['pendulum', '钟摆', 'loop', 2600, '{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}'],
      ['zoomLoop', '呼吸缩放', 'loop', 3000, '{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}'],
      ['shimmer', '微光扫过', 'loop', 2600, '{0%{filter:brightness(1)}50%{filter:brightness(1.35)}100%{filter:brightness(1)}}'],
      ['borderRun', '边框流光', 'loop', 3400, '{0%{box-shadow:0 0 0 1px rgba(122,162,255,.15)}50%{box-shadow:0 0 0 2px rgba(122,162,255,.55)}100%{box-shadow:0 0 0 1px rgba(122,162,255,.15)}}'],
      ['scanY', '竖向扫描', 'loop', 3200, '{0%{background-position:0 -100%}100%{background-position:0 200%}}'],
      ['bobSlow', '缓慢起伏', 'loop', 4800, '{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}'],
    ]

    var ANIM_CSS = ANIMS.map(function (a) {
      return '@keyframes uis-' + a[0] + a[4]
    }).join('\n') + '\n.uis-anim-demo{animation-duration:1s;animation-iteration-count:infinite;animation-timing-function:ease-in-out}'

    var ANIM_MAP = {}
    ANIMS.forEach(function (a) { ANIM_MAP[a[0]] = { id: a[0], name: a[1], cat: a[2], dur: a[3] } })
    var ANIM_CATS = [
      ['in', '进入类'],
      ['em', '强调类'],
      ['loop', '循环类'],
    ]
    CSS += '\n' + ANIM_CSS

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
      })
    }

    function animCardHtml(id, name, dur, cat, favs) {
      var star = favs.indexOf(id) >= 0 ? '★' : '☆'
      return (
        '<div class="uis-anim" data-anim="' + esc(id) + '">' +
        '<em class="star' + (star === '★' ? ' on' : '') + '" data-fav="' + esc(id) + '">' + star + '</em>' +
        '<div class="sq uis-anim-demo" style="animation-name:uis-' + esc(id) + '"></div>' +
        '<b>' + esc(name) + '</b><i>' + dur + 'ms</i></div>'
      )
    }

    function animPanelHtml(o) {
      var q = String(o.q || '').trim()
      var favs = o.favs || []
      var recent = o.recent || []
      var expanded = o.expanded || {}
      var h = []
      if (favs.length) {
        h.push('<div class="uis-h">收藏<small>' + favs.length + '</small></div><div class="uis-chips">')
        favs.forEach(function (id) {
          var an = ANIM_MAP[id]
          if (an) h.push('<span class="uis-chip star on" data-anim="' + esc(id) + '">★ ' + esc(an.name) + '</span>')
        })
        h.push('</div>')
      }
      if (recent.length) {
        h.push('<div class="uis-h">最近使用</div><div class="uis-chips">')
        recent.slice(0, 8).forEach(function (id) {
          var an = ANIM_MAP[id]
          if (an) h.push('<span class="uis-chip" data-anim="' + esc(id) + '">' + esc(an.name) + '</span>')
        })
        h.push('</div>')
      }
      h.push('<div class="uis-dash" data-newanim="1">+ 新建动效（从模板改参数）</div>')
      ANIM_CATS.forEach(function (c) {
        var list = ANIMS.filter(function (a) {
          return a[2] === c[0] && (!q || a[1].indexOf(q) >= 0 || a[0].toLowerCase().indexOf(q.toLowerCase()) >= 0)
        })
        if (!list.length) return
        var open = !!expanded[c[0]] || !!q
        var show = open ? list : list.slice(0, 8)
        h.push('<div class="uis-h">' + c[1] + '<small>' + list.length + ' 个</small></div><div class="uis-card2">')
        show.forEach(function (a) { h.push(animCardHtml(a[0], a[1], a[3], a[2], favs)) })
        h.push('</div>')
        if (list.length > 8) {
          h.push('<div class="uis-dash" data-cat="' + c[0] + '">' + (open ? '收起 ▲' : '展开全部 ' + list.length + ' 个 ▾') + '</div>')
        }
      })
      if (!ANIMS.some(function (a) { return !q || a[1].indexOf(q) >= 0 })) {
        h.push('<div class="uis-note" style="margin-top:12px">没找到「' + esc(q) + '」，换个词试试，或到「我的」新建一个。</div>')
      }
      h.push('<div class="uis-note" style="margin-top:14px">点卡片即应用到选中元素；点 ☆ 收藏。循环类动效会自动一直播放。</div>')
      return h.join('\n')
    }

  var PRESET_GROUPS = [
    ['页面', '整页骨架，放进当前画布后可直接拖改'],
    ['弹窗', '画布上的小确认窗'],
  ]
  var PRESETS = [
    ['dashboard', '数据看板', '顶栏 + 三张统计卡 + 图表 + 表格', '页面'],
    ['detail', '详情页', '大标题 + 左右两栏信息', '页面'],
    ['report', '报表页', '筛选行 + 图表 + 排行榜', '页面'],
    ['list', '列表页', '标题 + 工具栏 + 多行记录', '页面'],
    ['grid', '卡片列表', '两列卡片自选', '页面'],
    ['login', '登录页', '居中卡片 + 输入 + 主按钮', '页面'],
    ['form', '表单页', '分区 + 多行输入 + 提交', '页面'],
    ['settings', '设置页', '开关行 + 说明 + 保存', '页面'],
    ['profile', '个人中心', '头像 + 信息卡 + 操作行', '页面'],
    ['empty', '空状态页', '图标 + 一句话 + 主按钮', '页面'],
    ['pricing', '价格页', '三列套餐 + 推荐标', '页面'],
    ['mobile', '手机竖版', '390 宽的顶栏 + 列表', '页面',
['m-confirm', '确认弹窗', '标题 + 一句话 + 两个按钮', '弹窗'],
['m-form', '表单弹窗', '三个输入 + 提交', '弹窗'],
['m-toast', '轻提示', '一句话提示条', '弹窗']],
  ]
  var PRESET_ACCENT = {
  dashboard: '#2f5fd0', report: '#1aa06a', detail: '#7a5cf0', list: '#2f7fd0',
  grid: '#d97a1a', login: '#2f5fd0', form: '#3f8fd0', settings: '#5b6b86',
  profile: '#c2557a', empty: '#8d99ad', pricing: '#d9a441', mobile: '#2f9fd0',
}
function presetAccent(key) { return PRESET_ACCENT[key] || '#2f5fd0' }
function accentEls(list, key) {
  var acc = presetAccent(key)
  list.forEach(function (e) {
    if (e.kind === 'button') {
      e.style = Object.assign({}, e.style || {}, { bg: acc, color: '#ffffff', fillMode: 'solid' })
    }
    if (e.kind === 'chart' && e.style) e.style.accent = acc
    if (e.kind === 'h2' && e.style) e.style.accent = acc
  })
  var hasChart = list.some(function (e) { return e.kind === 'chart' })
  if (!hasChart) {
    var cw = 200, ch = 74
    var cx = Math.max(12, Math.round((list._w || 900) - cw - 24))
    var cy = Math.max(12, Math.round((list._h || 640) - ch - 96))
    var hit = list.some(function (e) {
      return !(e.x + e.w <= cx || e.x >= cx + cw || e.y + e.h <= cy || e.y >= cy + ch)
    })
    if (!hit) {
      var chartEl = el('chart', { title: '趋势' }, { x: cx, y: cy, w: cw, h: ch })
      chartEl.style = Object.assign({}, chartEl.style || {}, { accent: acc })
      chartEl.name = '迷你趋势图'
      list = list.concat([chartEl])
    }
  }
  return list
}
function presetEls(key, canvasW, canvasH) {
    var W = canvasW || 900
    var H = canvasH || 640
    var mk = function (kind, props, box, style, name) {
      var e = el(kind, props, box)
      if (style) e.style = Object.assign({}, e.style || {}, style)
      if (name) e.name = name
      return e
    }
    var mid = function (w) { return Math.round((W - w) / 2) }
    if (key === 'login') {
      return [
        mk('rect', {}, { x: mid(320), y: 80, w: 320, h: 300 }, { bg: '#ffffff', radius: 12 }, '登录卡片'),
        mk('text', { text: '欢迎回来' }, { x: mid(320) + 32, y: 108, w: 256, h: 30 }, { fs: 18, fw: 700 }, '标题'),
        mk('text', { text: '登录后继续管理你的项目' }, { x: mid(320) + 32, y: 136, w: 256, h: 20 }, { color: '#8d99ad', fs: 12 }, '副标题'),
        mk('rect', {}, { x: mid(320) + 32, y: 172, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '账号框'),
        mk('rect', {}, { x: mid(320) + 32, y: 214, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '密码框'),
        mk('button', { text: '登 录' }, { x: mid(320) + 32, y: 266, w: 256, h: 36 }, {}, '登录按钮'),
        mk('text', { text: '还没有账号？点这里注册' }, { x: mid(320) + 32, y: 314, w: 256, h: 20 }, { color: '#2f5fd0', fs: 12 }, '注册提示'),
      ]
    }
    if (key === 'dashboard') {
      return [
        mk('head', {}, { x: 0, y: 0, w: W, h: 56 }, {}, '顶栏'),
        mk('side', {}, { x: 0, y: 56, w: 168, h: Math.max(200, H - 56) }, {}, '侧栏'),
        mk('h2', { title: '经营概览', sub: '更新于 02:40' }, { x: 186, y: 76, w: 300, h: 26 }, {}, '区块标题'),
        mk('stat', { label: '活跃用户', value: '12,480', hint: '+ 8.2% 环比昨日' }, { x: 186, y: 112, w: 224, h: 92 }, {}, '统计卡-用户'),
        mk('stat', { label: '新增订单', value: '3,206', hint: '+ 3.4% 环比昨日' }, { x: 422, y: 112, w: 224, h: 92 }, {}, '统计卡-订单'),
        mk('stat', { label: '失败率', value: '0.42%', hint: '- 0.11% 环比昨日' }, { x: 658, y: 112, w: 224, h: 92 }, {}, '统计卡-失败率'),
        mk('chart', { title: '近 7 日趋势' }, { x: 186, y: 220, w: 384, h: 196 }, {}, '趋势图'),
        mk('rect', { text: '插槽：报表区' }, { x: 586, y: 220, w: 296, h: 196 }, { bg: '#f7f9fd', radius: 10 }, '报表占位'),
        mk('table', { title: '最近记录' }, { x: 186, y: 432, w: Math.max(320, W - 186 - 24), h: 160 }, {}, '记录表'),
      ]
    }
    if (key === 'list') {
      return [
        mk('h2', { title: '订单列表', sub: '共 128 条' }, { x: 24, y: 24, w: 300, h: 26 }, {}, '标题'),
        mk('rect', {}, { x: 24, y: 64, w: 260, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '搜索框'),
        mk('text', { text: '搜索订单号 / 手机号' }, { x: 40, y: 72, w: 220, h: 18 }, { color: '#8d99ad', fs: 12 }, '搜索提示'),
        mk('button', { text: '新建订单' }, { x: W - 124, y: 64, w: 100, h: 34 }, {}, '新建按钮'),
        mk('table', { title: '全部订单' }, { x: 24, y: 116, w: Math.max(320, W - 48), h: 320 }, {}, '数据表格'),
        mk('text', { text: '第 1 / 12 页' }, { x: 24, y: 456, w: 200, h: 20 }, { color: '#8d99ad', fs: 12 }, '分页'),
        mk('button', { text: '导出 CSV' }, { x: W - 124, y: 452, w: 100, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '导出按钮'),
      ]
    }
    if (key === 'settings') {
      return [
        mk('h2', { title: '设置', sub: '改动立即保存' }, { x: 24, y: 24, w: 300, h: 26 }, {}, '标题'),
        mk('text', { text: '通知' }, { x: 24, y: 76, w: 120, h: 22 }, { fs: 13, fw: 600 }, '分组-通知'),
        mk('text', { text: '新消息提醒' }, { x: 24, y: 108, w: 200, h: 22 }, {}, '行-新消息'),
        mk('button', { text: '已开启' }, { x: W - 104, y: 104, w: 80, h: 28 }, { bg: '#e7f6ec', color: '#1c8b46' }, '开关-新消息'),
        mk('text', { text: '声音提示' }, { x: 24, y: 148, w: 200, h: 22 }, {}, '行-声音'),
        mk('button', { text: '已关闭' }, { x: W - 104, y: 144, w: 80, h: 28 }, { bg: '#f2f4f8', color: '#8d99ad' }, '开关-声音'),
        mk('text', { text: '隐私' }, { x: 24, y: 196, w: 120, h: 22 }, { fs: 13, fw: 600 }, '分组-隐私'),
        mk('text', { text: '允许手机号被搜索到' }, { x: 24, y: 228, w: 240, h: 22 }, {}, '行-手机号'),
        mk('button', { text: '已关闭' }, { x: W - 104, y: 224, w: 80, h: 28 }, { bg: '#f2f4f8', color: '#8d99ad' }, '开关-手机号'),
        mk('button', { text: '保存设置' }, { x: 24, y: 276, w: 120, h: 36 }, {}, '保存按钮'),
      ]
    }
    if (key === 'form') {
      return [
        mk('h2', { title: '提交表单', sub: '带 * 为必填' }, { x: 24, y: 24, w: 300, h: 26 }, {}, '标题'),
        mk('text', { text: '联系人 *' }, { x: 24, y: 68, w: 120, h: 20 }, { fs: 12, color: '#5b6779' }, '标签-联系人'),
        mk('rect', {}, { x: 24, y: 90, w: 320, h: 34 }, { bg: '#ffffff', radius: 8 }, '输入-联系人'),
        mk('text', { text: '手机号 *' }, { x: 24, y: 136, w: 120, h: 20 }, { fs: 12, color: '#5b6779' }, '标签-手机号'),
        mk('rect', {}, { x: 24, y: 158, w: 320, h: 34 }, { bg: '#ffffff', radius: 8 }, '输入-手机号'),
        mk('text', { text: '备注' }, { x: 24, y: 204, w: 120, h: 20 }, { fs: 12, color: '#5b6779' }, '标签-备注'),
        mk('rect', {}, { x: 24, y: 226, w: 460, h: 76 }, { bg: '#ffffff', radius: 8 }, '输入-备注'),
        mk('button', { text: '提交' }, { x: 24, y: 320, w: 120, h: 36 }, {}, '提交按钮'),
        mk('button', { text: '取消' }, { x: 156, y: 320, w: 96, h: 36 }, { bg: '#eef1f6', color: '#5b6779' }, '取消按钮'),
      ]
    }
    if (key === 'detail') {
      return [
        mk('h2', { title: '订单详情', sub: '订单号 #20240318-0042' }, { x: 24, y: 20, w: 320, h: 26 }, {}, '标题'),
        mk('button', { text: '← 返回列表' }, { x: W - 130, y: 22, w: 106, h: 30 }, { bg: '#eef1f6', color: '#5b6779' }, '返回按钮'),
        mk('rect', { text: '封面图' }, { x: 24, y: 64, w: 300, h: 180 }, { bg: '#eef2fb', radius: 10 }, '封面图'),
        mk('text', { text: '客户：李四 · 138****2200' }, { x: 344, y: 66, w: 320, h: 22 }, { fs: 13, color: '#5b6779' }, '元信息-客户'),
        mk('text', { text: '下单时间：2024-03-18 14:22' }, { x: 344, y: 94, w: 320, h: 22 }, { fs: 13, color: '#5b6779' }, '元信息-时间'),
        mk('text', { text: '金额：¥ 1,280.00' }, { x: 344, y: 122, w: 320, h: 24 }, { fs: 15, fw: 700 }, '金额'),
        mk('text', { text: '备注' }, { x: 344, y: 158, w: 120, h: 20 }, { fs: 12, color: '#8d99ad' }, '备注标题'),
        mk('text', { text: '客户要求周末送达，提前电话联系。' }, { x: 344, y: 180, w: 420, h: 22 }, {}, '备注内容'),
        mk('divider', {}, { x: 24, y: 264, w: Math.max(320, W - 48), h: 2 }, {}, '分隔线'),
        mk('text', { text: '处理记录' }, { x: 24, y: 282, w: 160, h: 22 }, { fs: 13, fw: 600 }, '记录标题'),
        mk('text', { text: '03-18 14:22 下单成功 · 03-18 15:04 仓库已接单 · 03-19 09:10 已发货' }, { x: 24, y: 310, w: Math.max(320, W - 48), h: 22 }, { color: '#5b6779', fs: 12 }, '记录内容'),
        mk('table', { title: '商品明细' }, { x: 24, y: 344, w: Math.max(320, W - 48), h: 200 }, {}, '商品表格'),
        mk('button', { text: '打印订单' }, { x: 24, y: Math.max(560, H - 64), w: 120, h: 36 }, { bg: '#eef1f6', color: '#5b6779' }, '打印按钮'),
        mk('button', { text: '标记已发货' }, { x: 156, y: Math.max(560, H - 64), w: 132, h: 36 }, {}, '主按钮'),
      ]
    }
    if (key === 'profile') {
      return [
        mk('head', {}, { x: 0, y: 0, w: W, h: 56 }, {}, '顶栏'),
        mk('shape', { shape: 'round' }, { x: 24, y: 84, w: 72, h: 72 }, { fillMode: 'solid', bg: '#c7d6ff' }, '头像'),
        mk('text', { text: '张小鱼' }, { x: 112, y: 90, w: 200, h: 26 }, { fs: 17, fw: 700 }, '姓名'),
        mk('text', { text: '产品设计 · 加入 2023 年' }, { x: 112, y: 120, w: 260, h: 20 }, { color: '#8d99ad', fs: 12 }, '简介'),
        mk('stat', { label: '项目数', value: '18', hint: '本月 +3' }, { x: 24, y: 180, w: 200, h: 88 }, {}, '信息卡-项目'),
        mk('stat', { label: '完成任务', value: '246', hint: '完成率 92%' }, { x: 236, y: 180, w: 200, h: 88 }, {}, '信息卡-任务'),
        mk('stat', { label: '被赞', value: '1,024', hint: '本周 +56' }, { x: 448, y: 180, w: 200, h: 88 }, {}, '信息卡-赞'),
        mk('button', { text: '编辑资料' }, { x: 24, y: 292, w: 120, h: 34 }, {}, '编辑按钮'),
        mk('button', { text: '退出登录' }, { x: 156, y: 292, w: 120, h: 34 }, { bg: '#fdeceb', color: '#c0392b' }, '退出按钮'),
      ]
    }
    if (key === 'm-confirm') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 0 }, '弹窗底'),
        mk('text', { text: '确认删除？' }, { x: 20, y: 20, w: W - 40, h: 26 }, { fs: 15, fw: 700 }, '弹窗标题'),
        mk('text', { text: '删除后不可恢复，确定要删除这条记录吗？' }, { x: 20, y: 56, w: W - 40, h: 40 }, { color: '#5b6779', fs: 12 }, '说明'),
        mk('button', { text: '取消' }, { x: W - 200, y: H - 52, w: 80, h: 32 }, { bg: '#eef1f6', color: '#5b6779' }, '取消按钮'),
        mk('button', { text: '确定删除' }, { x: W - 108, y: H - 52, w: 88, h: 32 }, { bg: '#e5533d', color: '#ffffff' }, '确定按钮'),
      ]
    }
    if (key === 'm-form') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 0 }, '弹窗底'),
        mk('text', { text: '填写信息' }, { x: 20, y: 18, w: W - 40, h: 24 }, { fs: 15, fw: 700 }, '弹窗标题'),
        mk('rect', {}, { x: 20, y: 56, w: W - 40, h: 32 }, { bg: '#f2f5fb', radius: 8 }, '输入-1'),
        mk('rect', {}, { x: 20, y: 96, w: W - 40, h: 32 }, { bg: '#f2f5fb', radius: 8 }, '输入-2'),
        mk('button', { text: '提交' }, { x: W - 108, y: H - 50, w: 88, h: 32 }, {}, '提交按钮'),
      ]
    }
    if (key === 'm-toast') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#1f2937', radius: 0 }, '提示底'),
        mk('shape', { shape: 'round' }, { x: 20, y: Math.round(H / 2) - 12, w: 24, h: 24 }, { fillMode: 'solid', bg: '#34d399' }, '状态点'),
        mk('text', { text: '已保存' }, { x: 56, y: Math.round(H / 2) - 10, w: W - 80, h: 24 }, { fs: 13, fw: 600, color: '#ffffff' }, '提示文案'),
      ]
    }
    if (key === 'ecom') {
      var cards = []
      var cw = 268
      var ch = 168
      var gx = 24
      var gy = 166
      for (var i = 0; i < 6; i++) {
        var cx = gx + (i % 3) * (cw + 18)
        var cy = gy + Math.floor(i / 3) * (ch + 18)
        cards.push(mk('rect', {}, { x: cx, y: cy, w: cw, h: ch }, { bg: '#ffffff', radius: 10 }, '商品卡-' + (i + 1)))
        cards.push(mk('rect', {}, { x: cx + 10, y: cy + 10, w: cw - 20, h: 92 }, { bg: '#eef2fb', radius: 8 }, '商品图-' + (i + 1)))
        cards.push(mk('text', { text: '商品名称 ' + (i + 1) }, { x: cx + 12, y: cy + 110, w: cw - 24, h: 20 }, { fs: 13, fw: 600 }, '品名-' + (i + 1)))
        cards.push(mk('text', { text: '¥ ' + (68 + i * 20) + '.00' }, { x: cx + 12, y: cy + 134, w: 120, h: 22 }, { fs: 14, fw: 700, color: '#d1483b' }, '价格-' + (i + 1)))
      }
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶栏'),
        mk('text', { text: '商城 · 商品管理' }, { x: 24, y: 16, w: 300, h: 24 }, { color: '#ffffff', fs: 16, fw: 600 }, '顶栏标题'),
        mk('h2', { title: '全部商品', sub: '共 128 件' }, { x: 24, y: 74, w: 240, h: 26 }, {}, '标题'),
        mk('rect', {}, { x: 24, y: 112, w: 260, h: 32 }, { bg: '#f2f5fb', radius: 8 }, '搜索框'),
        mk('button', { text: '全部' }, { x: 300, y: 112, w: 64, h: 32 }, {}, '筛选-全部'),
        mk('button', { text: '热销' }, { x: 372, y: 112, w: 64, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '筛选-热销'),
        mk('button', { text: '新品' }, { x: 444, y: 112, w: 64, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '筛选-新品'),
      ].concat(cards).concat([
        mk('text', { text: '第 1 / 12 页' }, { x: 24, y: gy + 2 * (ch + 18) + 8, w: 200, h: 20 }, { color: '#8d99ad', fs: 12 }, '分页'),
        mk('button', { text: '下一页 →' }, { x: W - 124, y: gy + 2 * (ch + 18) + 2, w: 100, h: 30, }, { bg: '#e8eefc', color: '#2f5fd0' }, '翻页按钮'),
      ])
    }
    if (key === 'pricing') {
      var tiers = ['基础版', '专业版', '团队版']
      var prices = ['¥ 0', '¥ 49', '¥ 199']
      var feats = ['1 个项目', '5 个项目 · 数据看板', '无限项目 · 团队协作']
      var out = [mk('h2', { title: '选择适合你的方案', sub: '随时升级或降级' }, { x: 24, y: 24, w: 420, h: 26 }, {}, '标题')]
      for (var j = 0; j < 3; j++) {
        var px = 24 + j * 292
        var on = j === 1
        out.push(mk('rect', {}, { x: px, y: 76, w: 268, h: 300 }, { bg: on ? '#eef3ff' : '#ffffff', radius: 12 }, '价格卡-' + tiers[j]))
        out.push(mk('text', { text: tiers[j] }, { x: px + 20, y: 96, w: 200, h: 22 }, { fs: 14, fw: 600 }, '档名-' + j))
        out.push(mk('text', { text: prices[j] }, { x: px + 20, y: 126, w: 200, h: 36 }, { fs: 26, fw: 700 }, '价格-' + j))
        out.push(mk('text', { text: feats[j] }, { x: px + 20, y: 176, w: 228, h: 40 }, { fs: 12, color: '#5b6779' }, '特性-' + j))
        out.push(mk('button', { text: on ? '立即升级' : '选择此方案' }, { x: px + 20, y: 320, w: 228, h: 36 }, on ? {} : { bg: '#eef1f6', color: '#5b6779' }, '行动-' + j))
      }
      out.push(mk('text', { text: '常见问题：可以随时取消？可以，本月内取消按天退款。' }, { x: 24, y: 396, w: Math.max(320, W - 48), h: 22 }, { color: '#8d99ad', fs: 12 }, 'FAQ'))
      return out
    }
    if (key === 'article') {
      return [
        mk('h2', { title: '如何把重复的界面做成可复用模板', sub: '2024-03-18 · 8 分钟阅读' }, { x: 24, y: 20, w: Math.max(320, W - 48), h: 26 }, {}, '标题'),
        mk('rect', { text: '封面图' }, { x: 24, y: 64, w: Math.max(320, W - 48), h: 160 }, { bg: '#eef2fb', radius: 10 }, '封面'),
        mk('text', { text: '做界面最浪费时间的不是画，而是每次从零画。把常见结构抽成模板，能省下大量重复劳动。' }, { x: 24, y: 244, w: Math.max(320, W - 48), h: 44 }, { fs: 13 }, '正文一'),
        mk('text', { text: '模板要满足两点：一是结构稳定，二是内容可替换。结构稳定才好放，内容可替换才不用每次改样式。' }, { x: 24, y: 298, w: Math.max(320, W - 48), h: 44 }, { fs: 13 }, '正文二'),
        mk('divider', {}, { x: 24, y: 356, w: Math.max(320, W - 48), h: 2 }, {}, '分隔线'),
        mk('text', { text: '评论（12）' }, { x: 24, y: 372, w: 200, h: 22 }, { fs: 13, fw: 600 }, '评论标题'),
        mk('rect', {}, { x: 24, y: 400, w: Math.max(280, W - 200), h: 64 }, { bg: '#f7f9fd', radius: 8 }, '评论输入'),
        mk('button', { text: '发表评论' }, { x: W - 132, y: 428, w: 108, h: 32 }, {}, '评论按钮'),
      ]
    }
    if (key === 'kanban') {
      var cols = ['待办', '进行中', '已完成']
      var kb = [mk('head', {}, { x: 0, y: 0, w: W, h: 56 }, {}, '顶栏'), mk('h2', { title: '迭代看板', sub: '本周 12 张卡' }, { x: 24, y: 74, w: 240, h: 26 }, {}, '标题')]
      for (var k = 0; k < 3; k++) {
        var kx = 24 + k * 288
        kb.push(mk('rect', {}, { x: kx, y: 116, w: 264, h: 380 }, { bg: '#f7f9fd', radius: 10 }, '列-' + cols[k]))
        kb.push(mk('text', { text: cols[k] }, { x: kx + 14, y: 130, w: 160, h: 22 }, { fs: 13, fw: 600 }, '列名-' + k))
        for (var m = 0; m < 3; m++) {
          var my = 162 + m * 96
          kb.push(mk('rect', {}, { x: kx + 12, y: my, w: 240, h: 80 }, { bg: '#ffffff', radius: 8 }, '卡-' + k + '-' + m))
          kb.push(mk('text', { text: '任务 ' + (k * 3 + m + 1) }, { x: kx + 24, y: my + 12, w: 210, h: 20 }, { fs: 12, fw: 600 }, '卡名-' + k + '-' + m))
          kb.push(mk('text', { text: '负责人 张小鱼 · 截止 03-2' + (k + m) }, { x: kx + 24, y: my + 38, w: 210, h: 20 }, { fs: 11, color: '#8d99ad' }, '卡副-' + k + '-' + m))
        }
      }
      return kb
    }
    if (key === 'pay') {
      return [
        mk('h2', { title: '确认支付', sub: '订单 #20240318-0042' }, { x: 24, y: 24, w: 320, h: 26 }, {}, '标题'),
        mk('text', { text: '应付金额' }, { x: 24, y: 72, w: 200, h: 20 }, { fs: 12, color: '#8d99ad' }, '金额标签'),
        mk('text', { text: '¥ 1,280.00' }, { x: 24, y: 94, w: 300, h: 40 }, { fs: 28, fw: 700 }, '金额'),
        mk('rect', {}, { x: 24, y: 152, w: Math.max(300, W - 48), h: 56 }, { bg: '#ffffff', radius: 8 }, '支付方式-微信'),
        mk('text', { text: '微信支付' }, { x: 44, y: 168, w: 200, h: 24 }, { fs: 13, fw: 600 }, '方式名-微信'),
        mk('shape', { shape: 'round' }, { x: W - 56, y: 168, w: 20, h: 20 }, { fillMode: 'solid', bg: '#2f5fd0' }, '选中-微信'),
        mk('rect', {}, { x: 24, y: 216, w: Math.max(300, W - 48), h: 56 }, { bg: '#ffffff', radius: 8 }, '支付方式-支付宝'),
        mk('text', { text: '支付宝' }, { x: 44, y: 232, w: 200, h: 24 }, { fs: 13, fw: 600 }, '方式名-支付宝'),
        mk('rect', {}, { x: 24, y: 280, w: Math.max(300, W - 48), h: 56 }, { bg: '#ffffff', radius: 8 }, '支付方式-银行卡'),
        mk('text', { text: '银行卡' }, { x: 44, y: 296, w: 200, h: 24 }, { fs: 13, fw: 600 }, '方式名-卡'),
        mk('button', { text: '确认支付 ¥1,280.00' }, { x: 24, y: 364, w: 260, h: 40 }, {}, '确认按钮'),
      ]
    }
    if (key === 'empty') {
      return [
        mk('shape', { shape: 'round' }, { x: mid(96), y: 160, w: 96, h: 96 }, { fillMode: 'solid', bg: '#e8eefc' }, '空图标'),
        mk('text', { text: '还没有内容' }, { x: mid(360), y: 280, w: 360, h: 28 }, { fs: 17, fw: 700, align: 'center' }, '空标题'),
        mk('text', { text: '新建第一条记录后，这里就会显示数据。' }, { x: mid(420), y: 314, w: 420, h: 22 }, { fs: 12, color: '#8d99ad', align: 'center' }, '空说明'),
        mk('button', { text: '＋ 新建', }, { x: mid(140), y: 356, w: 140, h: 38 }, {}, '空按钮'),
      ]
    }
    if (key === 'search') {
      var rows = []
      for (var r = 0; r < 4; r++) {
        rows.push(mk('rect', {}, { x: 200, y: 118 + r * 76, w: Math.max(300, W - 224), h: 64 }, { bg: '#ffffff', radius: 8 }, '结果-' + (r + 1)))
        rows.push(mk('text', { text: '搜索结果标题 ' + (r + 1) }, { x: 216, y: 128 + r * 76, w: 380, h: 20 }, { fs: 13, fw: 600 }, '结果标题-' + (r + 1)))
        rows.push(mk('text', { text: '这里是摘要文字，说明这条结果讲了什么。' }, { x: 216, y: 152 + r * 76, w: 460, h: 20 }, { fs: 11, color: '#8d99ad' }, '结果摘要-' + (r + 1)))
      }
      return [
        mk('h2', { title: '搜索', sub: '找到 128 条结果' }, { x: 24, y: 24, w: 260, h: 26 }, {}, '标题'),
        mk('rect', {}, { x: 24, y: 66, w: Math.max(300, W - 48), h: 36 }, { bg: '#f2f5fb', radius: 8 }, '搜索框'),
        mk('text', { text: '输入关键词后回车' }, { x: 40, y: 76, w: 300, h: 18 }, { color: '#8d99ad', fs: 12 }, '搜索提示'),
        mk('rect', {}, { x: 24, y: 118, w: 160, h: 300 }, { bg: '#f7f9fd', radius: 10 }, '筛选栏'),
        mk('text', { text: '分类' }, { x: 40, y: 132, w: 120, h: 20 }, { fs: 12, fw: 600 }, '筛选标题'),
        mk('text', { text: '全部 / 文档 / 图片 / 视频' }, { x: 40, y: 160, w: 130, h: 80 }, { fs: 12, color: '#5b6779' }, '筛选项'),
      ].concat(rows)
    }
    if (key === 'm-pay') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 12 }, '弹窗底'),
        mk('text', { text: '确认支付' }, { x: 20, y: 18, w: W - 40, h: 26 }, { fs: 15, fw: 700 }, '标题'),
        mk('text', { text: '¥ 1,280.00' }, { x: 20, y: 56, w: W - 40, h: 38 }, { fs: 24, fw: 700 }, '金额'),
        mk('text', { text: '微信支付 · 项目协作专业版（年付）' }, { x: 20, y: 100, w: W - 40, h: 22 }, { fs: 12, color: '#8d99ad' }, '说明'),
        mk('button', { text: '取消' }, { x: 20, y: H - 56, w: 96, h: 34 }, { bg: '#eef1f6', color: '#5b6779' }, '取消'),
        mk('button', { text: '确认支付' }, { x: W - 136, y: H - 56, w: 116, h: 34 }, {}, '确认'),
      ]
    }
    if (key === 'm-warn') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 12 }, '弹窗底'),
        mk('text', { text: '此操作有风险' }, { x: 20, y: 18, w: W - 40, h: 26 }, { fs: 15, fw: 700, color: '#c0392b' }, '标题'),
        mk('text', { text: '继续后会清空该画布上的所有元素，且无法撤销。建议先导出备份。' }, { x: 20, y: 56, w: W - 40, h: 56 }, { fs: 12, color: '#5b6779' }, '说明'),
        mk('button', { text: '取消' }, { x: 20, y: H - 56, w: 96, h: 34 }, { bg: '#eef1f6', color: '#5b6779' }, '取消'),
        mk('button', { text: '仍然继续' }, { x: W - 136, y: H - 56, w: 116, h: 34 }, { bg: '#c0392b', color: '#ffffff' }, '危险按钮'),
      ]
    }
    if (key === 'm-success') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 12 }, '弹窗底'),
        mk('shape', { shape: 'round' }, { x: Math.round(W / 2) - 24, y: 20, w: 48, h: 48 }, { fillMode: 'solid', bg: '#34d399' }, '成功图标'),
        mk('text', { text: '支付成功' }, { x: 20, y: 84, w: W - 40, h: 26 }, { fs: 15, fw: 700, align: 'center' }, '标题'),
        mk('text', { text: '已发送收据到你的邮箱，可随时在订单里查看。' }, { x: 20, y: 114, w: W - 40, h: 40 }, { fs: 12, color: '#8d99ad', align: 'center' }, '说明'),
        mk('button', { text: '完成' }, { x: Math.round(W / 2) - 60, y: H - 58, w: 120, h: 36 }, {}, '完成按钮'),
      ]
    }
    return [
      mk('rect', {}, { x: 0, y: 0, w: W, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶部栏'),
      mk('text', { text: '页面标题' }, { x: 16, y: 14, w: 240, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '标题'),
      mk('text', { text: '这里是一段说明文字，双击可直接改。' }, { x: 16, y: 72, w: 400, h: 20 }, {}, '说明'),
      mk('button', { text: '主要操作' }, { x: 16, y: 104, w: 110, h: 32 }, {}, '主按钮'),
      mk('button', { text: '次要操作' }, { x: 136, y: 104, w: 110, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '次按钮'),
    ]
  }
  function catEsc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }

  function catPanelHtml(doc) {
    var list = (doc && doc.cats) || []
    var h = []
    h.push('<div class="uis-sub" style="margin-top:14px">我的类目<i>整组复用：把一个整体存下来，别的页面一点就能放回去</i></div>')
    h.push('<div class="uis-preh"><button class="uis-pbtn sm" data-cat-act="save">＋ 存下选中的整体</button><i>先 Shift 多选 → 绑定成一个整体</i></div>')
    if (!list.length) h.push('<div class="uis-note">还没有类目。选中多个元素、点「绑定成一个整体」后，点上面的按钮就会出现在这里。</div>')
    else {
      h.push('<div class="uis-pgrid">')
      list.forEach(function (it) {
        var kids = (it.el && it.el.props && it.el.props.kids) || []
        h.push('<div class="uis-pcard" data-cat-act="put" data-cat="' + it.id + '"><b>' + catEsc(it.name) + '</b><span>' + kids.length + ' 个零件 · ' + it.w + '×' + it.h + '</span><span class="uis-catput">放入画布 →</span></div>')
      })
      h.push('</div>')
    }
    return h.join('')
  }

  

  

  function buildPreset(key) {
    var W = docRef.current.w
    var H = docRef.current.h
    var out = []
    var mk = function (kind, props, box, style, name) {
      var e = el(kind, props, box)
      if (style) e.style = Object.assign({}, e.style || {}, style)
      if (name) e.name = name
      out.push(e)
      return e
    }
    var bar = function (h) { mk('rect', {}, { x: 0, y: 0, w: W, h: h }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶部栏') }
    var title = function (t, y) { mk('text', { text: t }, { x: 16, y: y, w: Math.min(W - 32, 420), h: 28 }, { fs: 16, fw: 600 }, '标题') }
    var card = function (x, y, w, h, name) { mk('rect', {}, { x: x, y: y, w: w, h: h }, { bg: '#ffffff', radius: 10 }, name || '卡片') }
    if (key === 'login') {
      card(Math.round(W / 2) - 160, 70, 320, 300, '登录卡片')
      mk('text', { text: '欢迎回来' }, { x: Math.round(W / 2) - 128, y: 96, w: 256, h: 30 }, { fs: 18, fw: 700 }, '标题')
      mk('rect', {}, { x: Math.round(W / 2) - 128, y: 144, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '账号框')
      mk('rect', {}, { x: Math.round(W / 2) - 128, y: 188, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '密码框')
      mk('button', { text: '登 录' }, { x: Math.round(W / 2) - 128, y: 238, w: 256, h: 36 }, {}, '登录按钮')
      mk('text', { text: '忘记密码？' }, { x: Math.round(W / 2) - 128, y: 286, w: 120, h: 18 }, { fs: 11, color: '#2f5fd0' }, '辅助链接')
      return out
    }
    if (key === 'mobile') {
      mk('rect', {}, { x: 0, y: 0, w: 390, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '手机顶栏')
      mk('text', { text: '首页' }, { x: 16, y: 14, w: 120, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '标题')
      for (var i = 0; i < 5; i++) mk('rect', {}, { x: 12, y: 72 + i * 56, w: 366, h: 48 }, { bg: '#f5f8ff', radius: 8 }, '列表项 ' + (i + 1))
      return out
    }
    if (key === 'empty') {
      mk('shape', { shape: 'round' }, { x: Math.round(W / 2) - 36, y: 120, w: 72, h: 72 }, { bg: '#e8eefc', fillMode: 'solid' }, '空状态图标')
      mk('text', { text: '这里还没有内容' }, { x: Math.round(W / 2) - 110, y: 210, w: 220, h: 24 }, { fs: 14, fw: 600, align: 'center' }, '主文案')
      mk('text', { text: '点下面按钮新建一条' }, { x: Math.round(W / 2) - 110, y: 240, w: 220, h: 20 }, { fs: 11, color: '#8d99ad', align: 'center' }, '副文案')
      mk('button', { text: '新建' }, { x: Math.round(W / 2) - 50, y: 274, w: 100, h: 32 }, {}, '主按钮')
      return out
    }
    if (key === 'pricing') {
      title('选择套餐', 24)
      var xs = [16, Math.round(W / 2) - 110, W - 236]
      xs.forEach(function (x, i) {
        card(x, 80, 220, 300, '套餐 ' + (i + 1))
        mk('text', { text: ['基础', '标准', '专业'][i] }, { x: x + 20, y: 100, w: 180, h: 24 }, { fs: 14, fw: 600 }, '套餐名')
        mk('text', { text: ['¥9', '¥29', '¥59'][i] + ' / 月' }, { x: x + 20, y: 132, w: 180, h: 30 }, { fs: 22, fw: 700, color: '#2f5fd0' }, '价格')
        mk('text', { text: '包含基础功能与在线支持', w: 0 }, { x: x + 20, y: 176, w: 180, h: 36 }, { fs: 11, color: '#7b8496' }, '说明')
        mk('button', { text: i === 1 ? '立即升级' : '选择' }, { x: x + 20, y: 330, w: 180, h: 32 }, {}, '购买按钮')
      })
      return out
    }
    if (key === 'settings') {
      title('设置', 20)
      for (var j = 0; j < 4; j++) {
        var y = 64 + j * 64
        mk('text', { text: ['消息通知', '自动保存', '夜间模式', '声音提示'][j] }, { x: 16, y: y + 12, w: 240, h: 22 }, { fs: 13 }, '设置项')
        mk('text', { text: '打开后将在后台生效' }, { x: 16, y: y + 34, w: 240, h: 18 }, { fs: 10.5, color: '#8d99ad' }, '说明')
        mk('rect', {}, { x: W - 76, y: y + 14, w: 44, h: 24 }, { bg: j % 2 === 0 ? '#2f5fd0' : '#d8e0ee', radius: 12 }, '开关')
      }
      mk('button', { text: '保存设置' }, { x: 16, y: 64 + 4 * 64 + 8, w: 120, h: 32 }, {}, '保存按钮')
      return out
    }
    if (key === 'form') {
      title('新建记录', 20)
      var labels = ['名称', '类型', '负责人', '备注']
      labels.forEach(function (lb, k) {
        var y = 64 + k * 62
        mk('text', { text: lb }, { x: 16, y: y, w: 80, h: 18 }, { fs: 11, color: '#7b8496' }, '字段名')
        mk('rect', {}, { x: 16, y: y + 20, w: Math.min(W - 32, 480), h: k === 3 ? 56 : 30 }, { bg: '#f2f5fb', radius: 7 }, '输入框')
      })
      mk('button', { text: '提交' }, { x: 16, y: 64 + 4 * 62 + 40, w: 100, h: 32 }, {}, '提交按钮')
      mk('button', { text: '取消' }, { x: 128, y: 64 + 4 * 62 + 40, w: 100, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '取消按钮')
      return out
    }
    if (key === 'profile') {
      mk('shape', { shape: 'round' }, { x: Math.round(W / 2) - 36, y: 32, w: 72, h: 72 }, { bg: '#c9d6f5', fillMode: 'solid' }, '头像')
      mk('text', { text: '用户昵称' }, { x: Math.round(W / 2) - 80, y: 118, w: 160, h: 26 }, { fs: 16, fw: 600, align: 'center' }, '昵称')
      mk('text', { text: '产品设计 · 上海' }, { x: Math.round(W / 2) - 80, y: 146, w: 160, h: 18 }, { fs: 11, color: '#8d99ad', align: 'center' }, '简介')
      card(16, 186, W - 32, 120, '信息卡')
      mk('text', { text: '邮箱　user@example.com' }, { x: 36, y: 206, w: 380, h: 20 }, { fs: 12 }, '信息 1')
      mk('text', { text: '加入时间　2026-01-08' }, { x: 36, y: 234, w: 380, h: 20 }, { fs: 12 }, '信息 2')
      mk('button', { text: '编辑资料' }, { x: 16, y: 322, w: 110, h: 32 }, {}, '主按钮')
      mk('button', { text: '退出登录' }, { x: 138, y: 322, w: 110, h: 32 }, { bg: '#fdeaea', color: '#e0533d' }, '危险按钮')
      return out
    }
    if (key === 'detail') {
      bar(56)
      mk('text', { text: '订单 #2026-0081' }, { x: 16, y: 14, w: 320, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '页面标题')
      card(16, 76, Math.round(W / 2) - 28, 220, '基本信息')
      card(Math.round(W / 2) + 12, 76, Math.round(W / 2) - 28, 220, '金额与状态')
      ;['下单时间', '付款方式', '收货地址', '备注'].forEach(function (lb, k) {
        mk('text', { text: lb + '　—' }, { x: 32, y: 96 + k * 44, w: 300, h: 20 }, { fs: 12 }, lb)
      })
      mk('text', { text: '合计  ¥ 1,280.00' }, { x: Math.round(W / 2) + 28, y: 100, w: 260, h: 26 }, { fs: 16, fw: 700 }, '合计')
      mk('button', { text: '确认收货' }, { x: Math.round(W / 2) + 12, y: 320, w: 120, h: 32 }, {}, '主操作')
      return out
    }
    if (key === 'report') {
      title('经营报表', 20)
      mk('rect', {}, { x: 16, y: 56, w: 96, h: 26 }, { bg: '#f2f5fb', radius: 7 }, '筛选：近 7 天')
      mk('rect', {}, { x: 122, y: 56, w: 96, h: 26 }, { bg: '#f2f5fb', radius: 7 }, '筛选：全部渠道')
      card(16, 96, W - 32, 200, '趋势图')
      mk('text', { text: '近 7 日趋势' }, { x: 32, y: 110, w: 200, h: 20 }, { fs: 12, fw: 600 }, '图表标题')
      for (var b = 0; b < 7; b++) mk('rect', {}, { x: 44 + b * 64, y: 230 - (30 + (b % 4) * 26), w: 34, h: 30 + (b % 4) * 26 }, { bg: '#4f7cff', radius: 4 }, '柱 ' + (b + 1))
      card(16, 308, W - 32, 140, '排行榜')
      for (var r = 0; r < 3; r++) mk('text', { text: (r + 1) + '　商品名称 ' + (r + 1) }, { x: 32, y: 324 + r * 32, w: 320, h: 20 }, { fs: 12 }, '排行 ' + (r + 1))
      return out
    }
    if (key === 'list') {
      title('记录列表', 20)
      mk('rect', {}, { x: 16, y: 56, w: 150, h: 26 }, { bg: '#f2f5fb', radius: 7 }, '搜索框')
      mk('button', { text: '新建' }, { x: W - 96, y: 56, w: 80, h: 26 }, {}, '新建按钮')
      mk('rect', {}, { x: 16, y: 96, w: W - 32, h: 34 }, { bg: '#f7f9fd', radius: 6 }, '表头')
      ;['名称', '状态', '时间', '操作'].forEach(function (t, k) {
        mk('text', { text: t }, { x: 28 + k * Math.round((W - 60) / 4), y: 104, w: 80, h: 18 }, { fs: 10.5, color: '#8d99ad' }, '表头 ' + t)
      })
      for (var row = 0; row < 5; row++) {
        var ry = 136 + row * 40
        mk('rect', {}, { x: 16, y: ry, w: W - 32, h: 36 }, { bg: row % 2 ? '#fbfcfe' : '#ffffff', radius: 5 }, '行 ' + (row + 1))
        mk('text', { text: '数据同步 / 记录 ' + (row + 1) }, { x: 28, y: ry + 9, w: 240, h: 18 }, { fs: 12 }, '名称 ' + (row + 1))
        mk('text', { text: row % 3 === 0 ? '进行中' : '成功' }, { x: 28 + Math.round((W - 60) / 4), y: ry + 9, w: 80, h: 18 }, { fs: 11, color: row % 3 === 0 ? '#3f6bff' : '#1aa06a' }, '状态 ' + (row + 1))
        mk('text', { text: '02:' + (10 + row) }, { x: 28 + 2 * Math.round((W - 60) / 4), y: ry + 9, w: 80, h: 18 }, { fs: 11, color: '#7b8496' }, '时间 ' + (row + 1))
      }
      return out
    }
    if (key === 'grid') {
      title('素材库', 20)
      var cols = 3
      var cw = Math.round((W - 32 - (cols - 1) * 12) / cols)
      for (var g = 0; g < 6; g++) {
        var gx = 16 + (g % cols) * (cw + 12)
        var gy = 60 + Math.floor(g / cols) * (cw * 0.72 + 40)
        card(gx, gy, cw, Math.round(cw * 0.72) + 26, '卡片 ' + (g + 1))
        mk('text', { text: '卡片标题 ' + (g + 1) }, { x: gx + 12, y: gy + Math.round(cw * 0.72) - 18, w: cw - 24, h: 20 }, { fs: 12, fw: 600 }, '卡片标题')
      }
      return out
    }
    // dashboard 默认
    bar(56)
    mk('text', { text: '数据总览' }, { x: 16, y: 14, w: 240, h: 28 }, { color: '#ffffff', fs: 16, fw: 600 }, '页面标题')
    for (var s = 0; s < 3; s++) {
      var sx = 16 + s * Math.round((W - 32 - 24) / 3 + 12)
      card(sx, 76, Math.round((W - 32 - 24) / 3), 92, '统计卡 ' + (s + 1))
      mk('text', { text: ['活跃用户', '新增订单', '失败率'][s] }, { x: sx + 14, y: 90, w: 120, h: 18 }, { fs: 11, color: '#7b8496' }, '标签')
      mk('text', { text: ['12,480', '3,206', '0.42%'][s] }, { x: sx + 14, y: 112, w: 160, h: 30 }, { fs: 20, fw: 700 }, '数值')
    }
    card(16, 184, W - 32, 200, '趋势图')
    mk('text', { text: '近 7 日趋势' }, { x: 32, y: 198, w: 200, h: 20 }, { fs: 12, fw: 600 }, '图表标题')
    for (var q = 0; q < 7; q++) mk('rect', {}, { x: 60 + q * Math.round((W - 140) / 7), y: 340 - (24 + (q % 4) * 22), w: 34, h: 24 + (q % 4) * 22 }, { bg: '#4f7cff', radius: 4 }, '柱 ' + (q + 1))
    return out
  }
  function presetPanelHtml(doc) {
    var h = []
    var mine = (doc && doc.presets) || []
    h.push('<div class="uis-preh"><button class="uis-pbtn sm" data-preset-act="save">＋ 把当前画布存为预设</button><i>只存元素，存在本项目里；改完可再点「覆盖」</i></div>')
    PRESET_GROUPS.forEach(function (g) {
      h.push('<div class="uis-sub">' + g[0] + '<i>' + g[1] + '</i></div>')
      h.push('<div class="uis-pgrid">')
      PRESETS.forEach(function (it) {
        if (it[3] !== g[0]) return
        h.push('<button class="uis-pcard" data-add="preset:' + it[0] + '" title="' + catEsc(it[1] + ' — ' + it[2]) + '"><b>' + it[1] + '</b><small>' + it[2] + '</small><i>放入当前画布</i></button>')
      })
      h.push('</div>')
    })
    h.push('<div class="uis-sub">我的预设<i>自己存的，可改名 / 覆盖 / 删除</i></div>')
    if (!mine.length) h.push('<div class="uis-note">还没有自定义预设：点上面「把当前画布存为预设」，就会在这里多一张卡。</div>')
    else {
      h.push('<div class="uis-pgrid">')
      mine.forEach(function (it) {
        h.push('<div class="uis-pcard mine" data-add="my:' + it.id + '"><b>' + it.name + '</b><small>' + (it.els || []).length + ' 个元素 · ' + (it.w || 0) + '×' + (it.h || 0) + '</small><i>放入当前画布</i>'
          + '<span class="uis-pops"><a data-preset-act="rename" data-pid="' + it.id + '">改名</a><a data-preset-act="update" data-pid="' + it.id + '">覆盖</a><a class="del" data-preset-act="del" data-pid="' + it.id + '">删除</a></span></div>')
      })
      h.push('</div>')
    }
    h.push('<div class="uis-note">点卡片＝整套元素放到当前画布（可继续拖改）。弹窗类预设请先点顶栏「＋ 新建弹窗」再进来点。</div>')
    return h.join('')
  }

  var AI_DEF = { url: 'http://127.0.0.1:11434/v1', model: 'qwen2.5', key: '' }
var GEN_LABEL = { auto: '自动（DSH→本机→在线）', dsh: 'DSH 模型', local: '本机免费', api: '在线 API' }
var GEN_SHORT = { auto: '自动', dsh: 'DSH 模型', local: '本机免费', api: '在线 API' }
function genMode() { try { return localStorage.getItem('dsh-ui-studio:genmode:v1') || 'auto' } catch (e) { return 'auto' } }
function probeLocal() {
  var bases = ['http://127.0.0.1:11434/v1', 'http://127.0.0.1:1234/v1', 'http://127.0.0.1:8080/v1', 'http://127.0.0.1:8000/v1']
  function one(u) {
    return new Promise(function (res) {
      var t = setTimeout(function () { res('') }, 1200)
      fetch(u + '/models').then(function (r) { clearTimeout(t); res(r && r.ok ? u : '') }).catch(function () { clearTimeout(t); res('') })
    })
  }
  return bases.reduce(function (p, u) {
    return p.then(function (hit) { return hit ? hit : one(u) })
  }, Promise.resolve(''))
}
  function aiCfgTop() {
    try { return Object.assign({}, AI_DEF, JSON.parse(localStorage.getItem('dsh-ui-studio:ai:v1') || '{}')) } catch (e) { return Object.assign({}, AI_DEF) }
  }

  // 「本机探测 / 测试连接」的结果卡状态：放在模块级，左栏因文档变化重渲染也不丢。
  var AI_RES = { probe: null, test: null, busy: '' }
  // 接口设置的「未保存草稿」：左栏一旦重渲染（例如弹 tip），输入框会用草稿值还原，避免刚填的地址/模型被重置。
  var AI_DRAFT = { url: null, model: null, key: null }
  var AI_ACC_OPEN = false

  function aiVal(k) {
    return AI_DRAFT[k] != null ? AI_DRAFT[k] : (aiCfgTop()[k] || '')
  }

  function aiEsc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }

  function aiModelChips(models, base) {
    return (models || []).slice(0, 12).map(function (m) {
      return '<i class="uis-aichip" data-ai-fill="model" data-ai-val="' + aiEsc(m) + '" data-ai-base="' + aiEsc(base || '') + '" title="填入这个模型名">' + aiEsc(m) + '</i>'
    }).join('')
  }

  function aiDshLine(dsh) {
    if (!dsh) return ''
    var ok = !!(dsh.available && dsh.provider && dsh.hasParent)
    return '<div class="it">DSH 模型：' + (ok
      ? '<span class="ok">就绪（提供方 ' + aiEsc(dsh.provider) + '）</span>'
      : '<span class="bad">不可用</span> <span class="models">' + aiEsc(dsh.reason || '') + '</span>') + '</div>'
  }

  function aiProbeHtml(r) {
    if (!r) return ''
    if (r.error) return '<b>本机探测</b> <span class="bad">失败</span><div class="models">' + aiEsc(r.error) + '</div>'
    var items = r.items || []
    var good = items.filter(function (x) { return x.ok })
    var out = '<b>本机探测</b> <span class="' + (good.length ? 'ok' : 'bad') + '">' + (good.length ? '找到 ' + good.length + ' 个可用服务' : '没找到本机免费服务') + '</span>'
    items.slice().sort(function (a, b) { return (b.ok ? 1 : 0) - (a.ok ? 1 : 0) }).forEach(function (x) {
      out += '<div class="it">' + (x.ok ? '<span class="ok">●</span>' : '<span class="bad">○</span>') + ' <b>' + aiEsc(x.name) + '</b> <span class="models">' + aiEsc(x.base) + (x.ms ? ' · ' + x.ms + 'ms' : '') + '</span>'
      if (x.ok) {
        out += '<div><i class="uis-aichip" data-ai-fill="url" data-ai-val="' + aiEsc(x.base) + '" title="把接口地址填进设置">用这个地址</i><span class="models">' + (x.count || 0) + ' 个模型</span></div>'
        if (x.models && x.models.length) out += '<div class="models">' + aiModelChips(x.models, x.base) + '</div>'
      } else if (x.error) {
        out += '<span class="models"> ' + aiEsc(x.error) + '</span>'
      }
      out += '</div>'
    })
    return out + aiDshLine(r.dsh)
  }

  function aiTestHtml(r) {
    if (!r) return ''
    if (r.error) return '<b>测试连接</b> <span class="bad">失败</span><div class="models">' + aiEsc(r.error) + '</div>'
    var out = '<b>测试连接</b> <span class="' + (r.ok ? 'ok' : 'bad') + '">' + (r.ok ? '通' : '不通') + '</span>' + (r.ms ? ' <span class="models">' + r.ms + 'ms</span>' : '')
    if (r.message) out += '<div>' + aiEsc(r.message) + '</div>'
    if (r.target) out += '<div class="models">目标：' + aiEsc(r.target) + '</div>'
    if (r.models && r.models.length) out += '<div class="models">模型（' + r.models.length + '）：' + aiEsc(r.models.slice(0, 8).join('、')) + (r.models.length > 8 ? ' …' : '') + '</div>'
    return out
  }

  function aiResultHtml() {
    var out = ''
    if (AI_RES.busy) out += '<div class="wait">' + aiEsc(AI_RES.busy) + '</div>'
    if (AI_RES.probe) out += '<div class="it">' + aiProbeHtml(AI_RES.probe) + '</div>'
    if (AI_RES.test) out += '<div class="it">' + aiTestHtml(AI_RES.test) + '</div>'
    if (!out) out = '<span class="models">点「本机探测」看这台机器有没有 ollama / LM Studio；点「测试连接」验证当前选中的通道是否真能用。结果会显示在这里。</span>'
    return out
  }

  function minePanelHtml(o) {
      return [
        '<div class="uis-card">',
        '<div class="uis-card-h"><b>描述你要的界面</b><small>AI 生成</small></div>',
        '<textarea class="uis-gen" data-gen-prompt rows="5" placeholder="例如：后台数据看板，顶部搜索栏和三张统计卡，中间一个表格，右下导出按钮"></textarea>',
        '<div class="uis-gm" data-gm-root="1">' +
'<div class="uis-gm-h" data-gm-toggle="1">生成方式：<b>' + (GEN_SHORT[genMode()] || genMode()) + '</b><span class="ar">▾</span></div>' +
'<div class="uis-gm-b">' +
'<div class="uis-gm-o' + (genMode() === 'auto' ? ' on' : '') + '" data-gm="auto">自动<span>DSH 额度不可用时自动换免费</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'dsh' ? ' on' : '') + '" data-gm="dsh">DSH 模型<span>用这台机器的 DSH 账号与模型</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'local' ? ' on' : '') + '" data-gm="local">本机免费<span>自动探测 ollama / LM Studio</span></div>' +
'<div class="uis-gm-o' + (genMode() === 'api' ? ' on' : '') + '" data-gm="api">在线 API<span>用下面接口设置里的地址与 Key</span></div>' +
'</div></div>' +
'<button class="uis-pbtn" data-gen="go">生成新画布</button>',
        '<div class="uis-aitools">' +
'<button type="button" data-ai-probe="1" title="探测本机 11434 / 1234 / 8080 / 8000 有没有免费模型服务">本机探测</button>' +
'<button type="button" data-ai-test="1" title="按当前生成方式实际测一次连接">测试连接</button>' +
'</div>',
        '<div class="uis-ares" data-ai-result="1">' + aiResultHtml() + '</div>',
        '<div class="uis-note">点「生成」会新建一块画布并放入结果；生成出来的是可继续拖改的普通元素。会自动用上形状、入场动效和背景特效（DSH 与本机通道都支持）。</div>',
        '</div>',
        '<details class="uis-acc"' + (AI_ACC_OPEN ? ' open' : '') + '><summary><b>接口设置</b><small>只存本机</small></summary>',
        '<div class="uis-acc-b">',
        '<div class="uis-note">OpenAI 兼容接口。本地 ollama 填 http://127.0.0.1:11434/v1，模型如 qwen2.5，Key 可留空。</div>',
        '<div class="uis-note" data-ai-help="1"><b>怎么填</b><br>' +
        '本地（免费）：先运行 ollama serve，地址填 http://127.0.0.1:11434/v1，模型填 qwen2.5，Key 留空。<br>' +
        '在线：地址填服务商的 https://…/v1，模型填对应名字，Key 填你的。<br>' +
        '两份配置都只存在本机浏览器，不会上传；没填时点「生成新画布」会提示缺哪一项。</div>',
        '<input class="uis-gen-in" data-ai="url" value="' + aiEsc(aiVal('url')) + '" placeholder="接口地址（含 /v1）" />',
        '<input class="uis-gen-in" data-ai="model" value="' + aiEsc(aiVal('model')) + '" placeholder="模型名" />',
        '<input class="uis-gen-in" data-ai="key" type="password" value="' + aiEsc(AI_DRAFT.key || '') + '" placeholder="API Key（本地模型可留空；已存过则留空沿用）" />',
        '<button class="uis-sbtn" data-ai-save="1">保存接口设置</button>',
        '</div></details>',
      ]
    }
      function layerPanelHtml(o) {
        var doc = o.doc
        var selId = o.sel
        var multi = o.multi || []
        var esc = function (v) {
          return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
          })
        }
        var badge = function (e) {
          var st = e.style || {}
          var lk = st.link || {}
          var out = ''
          if (lk.mode === 'page') out += '<i class="uis-lbdg p" title="点击跳页">↗</i>'
          if (lk.mode === 'url') out += '<i class="uis-lbdg u" title="打开网址">⌁</i>'
          if (lk.mode === 'scroll') out += '<i class="uis-lbdg s" title="滚动到元素">⇣</i>'
          if (lk.on === 'clicks') out += '<i class="uis-lbdg n" title="点满次数才生效">' + (lk.n || 3) + '×</i>'
          return out
        }
        var cur = null
        ;(doc.pages || []).forEach(function (p) { if (p.id === doc.pageId) cur = p })
        var rowEl = function (e, pageId, isKid, dep) {
          var st = e.style || {}
          var lk = st.link || {}
          var to = ''
          if (lk.mode === 'page' && lk.page) {
            var nm = lk.page
            ;(doc.pages || []).forEach(function (p) { if (p.id === lk.page) nm = p.name })
            to = ' → ' + nm
          }
          return (
            '<div class="uis-lrow el' +
              (e.id === selId ? ' on' : '') +
              (multi.indexOf(e.id) >= 0 ? ' msel' : '') +
              (isKid ? ' kid' : '') +
              (st.hidden ? ' hide' : '') +
              '" style="padding-left:' + (8 + (dep || 0) * 12) + 'px" data-lay-el="' + e.id + '" data-lay-ren="' + e.id + '" data-lay-page="' + pageId + '" draggable="true" title="' + esc((e.name || '元素') + to) + '">' +
              '<i class="uis-lyi' + (st.hidden ? ' off' : '') + '" data-lay-act="eye" data-lay-id="' + e.id + '" title="编辑时隐藏（导出照常显示）">' + (st.hidden ? '◌' : '◉') + '</i>' +
              '<i class="uis-ltype">' + ({ text: 'T', button: '▭', image: '▣', container: '▢', shape: '◆', divider: '─', frame: '▧', badge: '◷', chip: '⬚', group: '▤', head: '▬', side: '▮', h2: 'H', stat: '▦', chart: '▥', table: '▤', slot: '▯' }[e.kind] || '•') + '</i>' + '<b class="uis-lico"></b>' +
              '<span class="uis-lname">' + esc(e.name || '元素') + '</span>' +
              badge(e) +
              (isKid ? '<i class="uis-lgx txt" data-lay-act="ugroup" data-lay-id="' + e.id + '" title="把这个元素移出整体">移出</i>' : '') +
            '</div>'
          )
        }
        // 当前页以顶层 doc.els 为准（页面快照 pages[cur].els 只在切页时同步，直接读会拿到旧名字/旧顺序）
        var curEls = doc.els || []
      var DROPZONE_HTML = '<div class="uis-dropzone" data-lay-drop="1">↩ 拖到这里 = 移出整体（组里的成员）</div>'
        var html = '<div class="uis-lhead">画布 ' + (doc.w || 0) + ' × ' + (doc.h || 0) + '<span>' + curEls.length + ' 个元素</span></div>'
        html += '<details class="uis-lhelp"><summary title="操作说明">?</summary><div class="uis-lhelp-c">点行＝选中；Shift 点行＝多选；双击＝改名；拖到别的行上方/下方＝调层级；拖到组上＝放进组；拖到元素中间＝绑定成整体；点组行＝全选组内元素；点组右边三角＝展开/收缩；× 删组（元素释放回列表，不删元素）。</div></details>'
        html += '<div class="uis-lpage" data-lay-page="' + (doc.pageId || '') + '">' +
          '<span class="uis-lpname">' + esc(doc.pageName || '画布') + '</span><i class="uis-lcnt">' + curEls.length + '</i></div>' + DROPZONE_HTML
        var grps = doc.layGroups || []
        var gMap = {}
        grps.forEach(function (g) { gMap[g.id] = g })
        var gKids = {}
        curEls.forEach(function (e) {
          var p = e.layParent && gMap[e.layParent] ? e.layParent : ''
          if (!gKids[p]) gKids[p] = []
          gKids[p].push(e)
        })
        var gz = {}
        grps.forEach(function (g) {
          var best = 999
          curEls.forEach(function (e, i) { if (e.layParent === g.id && i < best) best = i })
          gz[g.id] = best
        })
        var rowsOf = function (pid, dep) {
          var out = ''
          var items = []
          ;(gKids[pid] || []).forEach(function (e) { items.push({ z: curEls.indexOf(e), el: e }) })
          grps.forEach(function (g) {
            var gp = g.parent || null
            var want = pid === '' ? null : pid
            if (gp === want) items.push({ z: gz[g.id], grp: g })
          })
          items.sort(function (a, b) { return b.z - a.z })
          items.forEach(function (it) {
            if (it.grp) {
              var g = it.grp
              var n = (gKids[g.id] || []).length
              out +=
                '<div class="uis-lrow grp' + (((o && o.grpSel) === g.id) ? ' on' : '') + '" data-lay-grp="' + g.id + '" data-lay-ren="' + g.id + '" data-lay-page="' + (doc.pageId || '') + '" draggable="true" title="组：点行＝全选组内元素；点右边三角＝展开/收缩；双击＝改名；拖到组上＝放进去">' +
                '<b class="uis-lico fold"></b>' +
                '<span class="uis-lname">' + esc(g.name || '组') + '</span>' +
                '<i class="uis-lcnt">' + n + '</i>' +
                '<i class="uis-ltri" data-lay-act="tgl" data-lay-id="' + g.id + '" title="展开 / 收缩">' + (g.open === false ? '▶' : '▼') + '</i>' +
                '<i class="uis-lgx" data-lay-act="gdel" data-lay-id="' + g.id + '" title="删除组（元素释放回列表）">×</i>' +
                '</div>'
              if (g.open !== false) out += rowsOf(g.id, dep + 1)
            } else {
              var e2 = it.el
              out += rowEl(e2, doc.pageId, dep > 0, dep)
              if (e2.kind === 'group' && e2.props && e2.props.kids) {
                e2.props.kids.slice().reverse().forEach(function (k) { out += rowEl(k, doc.pageId, true, dep + 1) })
              }
            }
          })
          return out
        }
        html += rowsOf('', 0)
        if (!curEls.length) html += '<div class="uis-lempty">这页还没有元素</div>'
        var others = (doc.pages || []).filter(function (p) { return p.id !== doc.pageId && !p.modal })
        if (others.length) {
          html += '<div class="uis-lsub">其他页面（把元素拖上去＝移到那页）</div>'
          others.forEach(function (p) {
            html += '<div class="uis-lpage other" data-lay-page="' + p.id + '"><span class="uis-lpname">' + esc(p.name || '画布') + '</span><i class="uis-lcnt">' + ((p.els || []).length) + '</i></div>'
          })
        }
        var selEl = null
        curEls.forEach(function (e) { if (e.id === selId) selEl = e })
        var canBind = multi.length >= 2
        var canUnbind = !!(selEl && selEl.kind === 'group')
        html += '<div class="uis-laybar">' +
          '<button data-lay-act="mkgrp">新建组</button>' +
          '<button data-lay-act="bind"' + (canBind ? '' : ' disabled') + '>绑定</button>' +
          '<button data-lay-act="unbind"' + (canUnbind ? '' : ' disabled') + '>解绑</button>' +
          '<button data-lay-act="del"' + (selEl || multi.length ? '' : ' disabled') + '>删除</button>' +
          '</div>'
        return html
      }

var LEFT = {
      comp: `
<div class="uis-h">添加元素<small>点击即加入画布</small></div>
<div class="uis-grid">
  <div class="uis-comp" data-add="rect"><div class="uis-glyph"></div>矩形</div>
  <div class="uis-comp" data-add="text"><div class="uis-glyph text">文</div>文字</div>
  <div class="uis-comp" data-add="button"><div class="uis-glyph" style="background:#4f7cff"></div>按钮</div>
  <div class="uis-comp" data-add="container"><div class="uis-glyph" style="border:1px dashed #4a5364;background:#222834"></div>容器<i class="uis-csub">可放图片 / 文字</i></div>
  <div class="uis-comp" data-add="preset:searchbar"><div class="uis-glyph" style="width:34px;height:16px;border-radius:9px;background:#eef3fb;border:1px solid #cfdaea"></div>搜索栏<i class="uis-csub">可拆成 4 个零件</i></div>
  <div class="uis-comp" data-add="preset:menubtn"><div class="uis-glyph" style="width:26px;height:22px;border-radius:6px;background:#2f5df0;display:grid;place-items:center;color:#fff;font-size:11px;letter-spacing:1px">☰</div>菜单按钮<i class="uis-csub">可绑展开面板</i></div>
</div>
<div class="uis-h">形状<small>共 22 种 · 参数在右栏</small></div>
<div class="uis-grid s3">
  <div class="uis-comp sm" data-add="shape:round"><div class="uis-glyph round"></div>圆形</div>
  <div class="uis-comp sm" data-add="shape:oval"><div class="uis-glyph oval"></div>椭圆</div>
  <div class="uis-comp sm" data-add="shape:tri"><div class="uis-glyph" style="clip-path:polygon(50% 0,100% 100%,0 100%)"></div>三角</div>
  <div class="uis-comp sm" data-add="shape:trap"><div class="uis-glyph" style="clip-path:polygon(20% 0,80% 0,100% 100%,0 100%)"></div>梯形</div>
  <div class="uis-comp sm" data-add="shape:hex"><div class="uis-glyph" style="clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)"></div>六边形</div>
  <div class="uis-comp sm" data-add="shape:pent"><div class="uis-glyph" style="clip-path:polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)"></div>五边形</div>
  <div class="uis-comp sm" data-add="shape:diamond"><div class="uis-glyph" style="clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"></div>菱形</div>
  <div class="uis-comp sm" data-add="shape:star"><div class="uis-glyph" style="clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)"></div>五角星</div>
  <div class="uis-comp sm" data-add="shape:arrow"><div class="uis-glyph" style="clip-path:polygon(0 35%,60% 35%,60% 10%,100% 50%,60% 90%,60% 65%,0 65%)"></div>箭头</div>
          <div class="uis-comp sm" data-add="shape:square"><div class="uis-glyph" style="border-radius:0"></div>方形</div>
          <div class="uis-comp sm" data-add="shape:pill"><div class="uis-glyph" style="border-radius:999px"></div>胶囊</div>
          <div class="uis-comp sm" data-add="shape:half"><div class="uis-glyph" style="border-radius:999px 999px 0 0"></div>半圆</div>
          <div class="uis-comp sm" data-add="shape:quarter"><div class="uis-glyph" style="border-radius:999px 0 0 0"></div>扇形</div>
          <div class="uis-comp sm" data-add="shape:ring"><div class="uis-glyph" style="background:transparent;border-radius:50%;box-shadow:inset 0 0 0 4px #8fb0ff"></div>圆环</div>
          <div class="uis-comp sm" data-add="shape:plus"><div class="uis-glyph" style="clip-path:polygon(34% 0,66% 0,66% 34%,100% 34%,100% 66%,66% 66%,66% 100%,34% 100%,34% 66%,0 66%,0 34%,34% 34%)"></div>十字</div>
          <div class="uis-comp sm" data-add="shape:star4"><div class="uis-glyph" style="clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)"></div>四角星</div>
          <div class="uis-comp sm" data-add="shape:star6"><div class="uis-glyph" style="clip-path:polygon(50% 0,64% 25%,92% 25%,79% 50%,92% 75%,64% 75%,50% 100%,36% 75%,8% 75%,21% 50%,8% 25%,36% 25%)"></div>六角星</div>
          <div class="uis-comp sm" data-add="shape:para"><div class="uis-glyph" style="clip-path:polygon(24% 0,100% 0,76% 100%,0 100%)"></div>平行四边形</div>
          <div class="uis-comp sm" data-add="shape:chevron"><div class="uis-glyph" style="clip-path:polygon(0 0,68% 0,100% 50%,68% 100%,0 100%,32% 50%)"></div>折角</div>
          <div class="uis-comp sm" data-add="shape:triDown"><div class="uis-glyph" style="clip-path:polygon(0 0,100% 0,50% 100%)"></div>倒三角</div>
          <div class="uis-comp sm" data-add="shape:drop"><div class="uis-glyph" style="clip-path:polygon(50% 0,82% 30%,96% 58%,86% 82%,66% 96%,50% 100%,34% 96%,14% 82%,4% 58%,18% 30%)"></div>水滴</div>
          <div class="uis-comp sm" data-add="shape:poly"><div class="uis-glyph" style="clip-path:polygon(12% 26%,48% 0,100% 14%,90% 62%,52% 100%,0 78%)"></div>折线多边形</div>
</div>
<div class="uis-h">装饰<small>点击即加入画布</small></div>
<span class="uis-chip" data-add="frame">边框框</span><span class="uis-chip" data-add="divider">分割线</span><span class="uis-chip" data-add="badge">角标</span><span class="uis-chip" data-add="chip">徽章</span>
<div class="uis-h">排版容器预设<small>选中容器后用</small></div>
<span class="uis-chip" data-align="row">横向排列</span><span class="uis-chip" data-align="col">纵向排列</span><span class="uis-chip" data-align="grid">等分网格</span>
`,
      anim: `
<div class="uis-search">搜索动效，如「淡入」「视差」</div>
<div class="uis-h">收藏</div>
<span class="uis-chip star">★ 慢淡入（自定义）</span><span class="uis-chip star">★ 悬浮浮起</span>
<div class="uis-h">最近使用</div>
<span class="uis-chip">淡入</span><span class="uis-chip">呼吸</span><span class="uis-chip">随滚动淡入</span>
<div class="uis-h">进入类<small>14 / 15</small></div>
<div class="uis-card2">
  <div class="uis-anim"><div class="sq"></div><b>淡入</b><i>400ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>上滑进入</b><i>420ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>放大进入</b><i>380ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>遮罩揭开</b><i>500ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>弹跳进入</b><i>600ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>3D 翻转</b><i>550ms</i></div>
  <div class="uis-anim"><div class="sq"></div><b>打字机</b><i>1.2s</i></div>
  <div class="uis-anim"><div class="sq"></div><b>逐字浮现</b><i>800ms</i></div>
</div>
<div class="uis-dash">展开全部 15 个 ▾</div>
<div class="uis-h">强调 / 循环类<small>9</small></div>
<div class="uis-row"><span>呼吸</span><b>2.4s 循环</b></div>
<div class="uis-row"><span>摇摆</span><b>1.8s 循环</b></div>
<div class="uis-h">数据 / 背景类<small>4</small></div>
<div class="uis-h">滚动联动类<small>4</small></div>
<div class="uis-h">交互状态类<small>2</small></div>
`,
      mine: `
<div class="uis-h">我的动效<small>3 个</small></div>
<div class="uis-mine"><div><b>慢淡入</b><span>基准：淡入 · 800ms · 弹性</span></div><em>★</em></div>
<div class="uis-mine"><div><b>卡片浮起</b><span>组合：悬浮浮起 + 阴影</span></div><em>☆</em></div>
<div class="uis-mine"><div><b>渐亮逐 12s</b><span>基准：渐变流动 · 循环</span></div><em>☆</em></div>
<div class="uis-dash">+ 新建动效（从模板改参数）</div>
<div class="uis-h">导入 / 导出</div>
<div class="uis-fld">动效包 .json<b>导入</b></div>
<div class="uis-fld" style="margin-top:8px">当前库 36 + 3<b>导出</b></div>
`,
    }

    // 元素种类：默认尺寸、默认样式、显示名
    var KIND = {
      group: { name: '整体', w: 200, h: 120, style: { fillMode: 'none' } },
      rect: { name: '矩形', w: 160, h: 100, style: { background: '#e8eefb', borderRadius: 8 } },
      text: { name: '文字', w: 140, h: 26, style: { color: '#243044' }, html: '文字' },
      image: { name: '图片', w: 160, h: 110, style: { background: '#eef2f8', border: '1px dashed #b9c4d6', borderRadius: 8 } },
      button: { name: '按钮', w: 96, h: 34, style: { borderRadius: 8 }, html: '按钮', kindHtml: 'btn' },
      container: { name: '容器', w: 220, h: 140, style: { border: '1px dashed #9fb0c8', background: 'transparent', borderRadius: 10 } },
      slot: { name: '插槽占位', w: 300, h: 196, style: { borderRadius: 10 }, kindHtml: 'slot' },
      shape: { name: '形状', w: 120, h: 120, style: { background: 'var(--elbg,#8fb0ff)' } },
      frame: { name: '边框框', w: 220, h: 140, style: { border: '2px solid #c9d4e6', borderRadius: 10 } },
      divider: { name: '分割线', w: 220, h: 2, style: { background: 'var(--elbg,#d8e0ee)' } },
      badge: { name: '角标', w: 26, h: 26, style: { background: '#e5533d', color: '#fff', borderRadius: 999, fontSize: 11, display: 'grid', placeItems: 'center' }, html: '19' },
      chip: { name: '徽章', w: 64, h: 24, style: { background: '#eef2ff', color: '#3a55c8', borderRadius: 999, fontSize: 11, display: 'grid', placeItems: 'center' }, html: '徽章' },
      head: { name: '标题栏', w: 900, h: 56, style: { borderRadius: 0 }, kindHtml: 'head' },
      side: { name: '侧边导航', w: 168, h: 584, style: { borderRadius: 0 }, kindHtml: 'side' },
      h2: { name: '区块标题', w: 300, h: 26, style: {}, kindHtml: 'h2' },
      stat: { name: '统计卡', w: 224, h: 92, style: {}, kindHtml: 'stat' },
      chart: { name: '柱状图', w: 384, h: 196, style: {}, kindHtml: 'chart' },
      table: { name: '记录表', w: 696, h: 140, style: {}, kindHtml: 'table' },
    }

    var SHAPE_CLIP = {
      round: null,
      oval: null,
      tri: 'polygon(50% 0,100% 100%,0 100%)',
      trap: 'polygon(20% 0,80% 0,100% 100%,0 100%)',
      hex: 'polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)',
      pent: 'polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)',
      diamond: 'polygon(50% 0,100% 50%,50% 100%,0 50%)',
      star: 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)',
      arrow: 'polygon(0 35%,60% 35%,60% 10%,100% 50%,60% 90%,60% 65%,0 65%)',
    }

    function kindOf(el) {
      return el.kind === 'shape' ? 'shape' : el.kind
    }

    function innerHTML(el) {
      var p = el.props || {}
      switch (el.kind) {
        case 'head':
          return '<div class="e-head"><div class="e-grip"><i></i><i></i><i></i></div><div class="e-logo">D</div>'
            + '<div class="e-title">' + (p.title || '数据总览') + '</div>'
            + '<div class="e-nav"><b>概览</b><span>明细</span><span>报表</span><span>设置</span></div>'
            + '<div class="e-search">搜索指标</div><div class="e-ava">管</div></div>'
        case 'side':
          return '<div class="e-side"><div class="it on"><i style="background:#2f5df0"></i>总览</div>'
            + '<div class="it"><i></i>趋势</div><div class="it"><i></i>明细表</div>'
            + '<div class="it"><i></i>导出记录</div><div class="it"><i></i>设置</div></div>'
        case 'h2':
          return '<div class="e-h2"><b>' + (p.title || '今日概览') + '</b><span>' + (p.sub || '更新于 02:40') + '</span></div>'
        case 'stat':
          return '<div class="e-stat"><u>' + (p.label || '活跃用户') + '</u><b>' + (p.value || '12,480') + '</b>'
            + '<em' + (p.warn ? ' class="warn"' : '') + '>' + (p.hint || '+ 8.2% 环比昨日') + '</em></div>'
        case 'chart': {
          var bars = [0.34, 0.52, 0.42, 0.7, 0.56, 0.86, 0.62]
          var barHtml = bars.map(function (v) {
            return '<i style="height:' + Math.round(v * 100) + '%"></i>'
          }).join('')
          return '<div class="e-chart"><div class="top"><div class="ttl">' + (p.title || '近 7 日趋势') + '</div>'
            + '<div class="lg"><i></i>订单<i class="b"></i>访客</div></div><div class="e-bars">' + barHtml + '</div></div>'
        }
        case 'slot':
          return '<div class="e-slot"><b>' + (p.ph || '插槽：报表区') + '</b><span>由使用方填内容 · 可在右栏改说明</span></div>'
        case 'container':
          if ((p.fill || 'none') === 'image' && p.img) {
            return '<img class="e-fit" src="' + p.img + '" alt="">' +
              (p.text ? '<div class="e-ctext">' + p.text + '</div>' : '')
          }
          if (p.text) {
            return '<div class="e-ctext">' + p.text + '</div>'
          }
          if ((p.fill || 'none') === 'slot') {
            return '<div class="e-slot"><b>' + (p.ph || '插槽占位') + '</b><span>由使用方填内容</span></div>'
          }
          return ''
        case 'rect':
          return '<div class="e-rect"></div>'
        case 'divider':
          return '<div class="e-div"></div>'
        case 'table':
          return '<div class="e-table"><div class="th"><span>名称</span><span>状态</span><span>时间</span><span>操作</span></div>'
            + '<div class="tr"><span>数据同步 / 订单</span><span><span class="tag">成功</span></span><span>02:31</span><span class="lnk">查看</span></div>'
            + '<div class="tr"><span>数据同步 / 用户</span><span><span class="tag run">进行中</span></span><span>02:29</span><span class="lnk">查看</span></div>'
            + '<div class="tr"><span>导出报表 / 周报</span><span><span class="tag">成功</span></span><span>02:12</span><span class="lnk">查看</span></div></div>'
        case 'button':
          return '<div class="e-btn">' + (p.text || '按钮') + ((el.style && el.style.link) || el.expand ? '<span class="jump">↗</span>' : '') + '</div>'
        default:
          return el.kind === 'text' || el.kind === 'badge' || el.kind === 'chip'
            ? '<div class="e-text" style="justify-content:center">' + (p.text || KIND[el.kind].html || '') + '</div>'
            : ''
      }
    }

    var seq = 0
    function newId() {
      seq += 1
      return 'el-' + Date.now().toString(36) + '-' + seq
    }

    function el(kind, props, box) {
      var meta = KIND[kind] || KIND.rect
      var e = {
        id: newId(),
        kind: kind,
        name: meta.name,
        x: box && box.x != null ? box.x : 40,
        y: box && box.y != null ? box.y : 40,
        w: box && box.w != null ? box.w : meta.w,
        h: box && box.h != null ? box.h : meta.h,
        style: {},
        props: props || {},
      }
      return e
    }

    function initialDoc() {
      var d = {
        pageId: 'p1',
        pageName: '插件版',
        w: WA,
        h: HA,
        els: [
          el('head', {}, { x: 0, y: 0, w: 900, h: 56 }),
          el('side', {}, { x: 0, y: 56, w: 168, h: 584 }),
          el('h2', { title: '今日概览', sub: '更新于 02:40' }, { x: 186, y: 76, w: 300, h: 26 }),
          el('stat', { label: '活跃用户', value: '12,480', hint: '+ 8.2% 环比昨日' }, { x: 186, y: 112, w: 224, h: 92 }),
          el('stat', { label: '新增订单', value: '3,206', hint: '+ 3.4% 环比昨日' }, { x: 422, y: 112, w: 224, h: 92 }),
          el('stat', { label: '失败率', value: '0.42%', hint: '+ 0.11% 需关注', warn: true }, { x: 658, y: 112, w: 224, h: 92 }),
          el('chart', { title: '近 7 日趋势' }, { x: 186, y: 216, w: 384, h: 196 }),
          el('slot', {}, { x: 582, y: 216, w: 300, h: 196 }),
          el('table', {}, { x: 186, y: 424, w: 696, h: 140 }),
          el('button', { text: '导出报表' }, { x: 796, y: 576, w: 86, h: 32 }),
        ],
      }
      d.pages = [pageSnap(d)]
      return d
    }

    // —— 多画布（FR-1）：顶层字段是「当前画布」，pages[] 存所有画布的快照 ——
    function pageSnap(doc) {
      var __lg = doc.layGroups || []
      return {
        id: doc.pageId,
        name: doc.pageName || '画布',
        w: doc.w,
        h: doc.h,
        els: doc.els || [],
        bg: doc.bg || null,
        bgImg: doc.bgImg || null,
        fx: doc.fx || null,
        auto: doc.auto || null,
        layGroups: __lg,
        modal: !!doc.modal,
        presets: doc.presets || [],
        cats: doc.cats || [],
      }
    }

    function syncPages(doc) {
      var list = Array.isArray(doc.pages) ? doc.pages : []
      var hit = false
      var pages = list.map(function (p) {
        if (p && p.id === doc.pageId) {
          hit = true
          return pageSnap(doc)
        }
        return p
      })
      if (!hit) pages = pages.concat([pageSnap(doc)])
      return Object.assign({}, doc, { pages: pages })
    }

    function withPage(doc, id) {
      var synced = syncPages(doc)
      var target = null
      synced.pages.forEach(function (p) {
        if (p && p.id === id) target = p
      })
      if (!target) return synced
      return Object.assign({}, synced, {
        pageId: target.id,
        pageName: target.name || '画布',
        w: target.w || WA,
        h: target.h || HA,
        els: target.els || [],
        bg: target.bg || null,
        bgImg: target.bgImg || null,
        fx: target.fx || null,
        auto: target.auto || null,
        layGroups: (target.layGroups && target.layGroups.length ? target.layGroups : synced.layGroups || []),
        presets: target.presets || synced.presets || [],
        modal: !!target.modal,
      })
    }

    // CR-08：旧文档里的「图片」「插槽占位」统一迁移成「容器」（fill 决定显示）
    function migrateEls(list) {
      return (list || []).map(function (e) {
        if (!e || typeof e !== 'object') return e
        if (e.kind === 'image') {
          return Object.assign({}, e, {
            kind: 'container',
            props: Object.assign({ fill: 'none', legacy: 'image' }, e.props || {}),
          })
        }
        if (e.style && e.style.animTrigger) {
          var trg = e.style.animTrigger
          var st2 = Object.assign({}, e.style)
          delete st2.animTrigger
          st2.animEnter = trg !== 'click'
          st2.animClick = trg === 'click'
          e = Object.assign({}, e, { style: st2 })
        }
        if (e.kind === 'slot') {
          return Object.assign({}, e, {
            kind: 'container',
            props: Object.assign({ fill: 'slot' }, e.props || {}),
            style: Object.assign({ border: '0' }, e.style || {}),
          })
        }
        return e
      })
    }

    function readStore() {
      try {
        var raw = localStorage.getItem(STORE_KEY)
        if (!raw) return null
        var doc = JSON.parse(raw)
        if (!doc || !Array.isArray(doc.els) || !doc.els.length) return null
        var out = {
          pageId: doc.pageId || 'p1',
          pageName: doc.pageName || '插件版',
          w: doc.w || WA,
          h: doc.h || HA,
          els: migrateEls(doc.els),
          bg: doc.bg || null,
          fx: doc.fx || null,
          bgImg: doc.bgImg || null,
          theme: doc.theme || null,
          pages: Array.isArray(doc.pages) && doc.pages.length
            ? doc.pages.map(function (p) { return Object.assign({}, p, { els: migrateEls(p.els) }) })
            : null,
        }
        return syncPages(out)
      } catch (error) {
        return null
      }
    }

    // 形状：按 props.shape / sides / topRatio / pts 计算裁剪路径
    // 折线多边形：有 props.pts（[[x%,y%],…]）就按自定义顶点连；没有就退回规则 N 边形
    function polyPoints(el) {
      var p = (el && el.props) || {}
      var src = p.pts
      if (Array.isArray(src) && src.length >= 3) {
        return src.map(function (pt) {
          var x = Math.max(0, Math.min(100, Number(pt && pt[0])))
          var y = Math.max(0, Math.min(100, Number(pt && pt[1])))
          return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
        })
      }
      var n = Math.max(3, Math.min(12, Math.round(Number(p.sides) || 6)))
      var out = []
      for (var i = 0; i < n; i++) {
        var a = (-90 + (360 / n) * i) * Math.PI / 180
        out.push([Math.round(50 + 50 * Math.cos(a)), Math.round(50 + 50 * Math.sin(a))])
      }
      return out
    }

    function shapeClip(el) {
      var p = el.props || {}
      var shape = p.shape || 'rect'
      if (shape === 'tri') return 'polygon(50% 0,100% 100%,0 100%)'
      if (shape === 'hex') return 'polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)'
      if (shape === 'pent') return 'polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)'
      if (shape === 'diamond') return 'polygon(50% 0,100% 50%,50% 100%,0 50%)'
      if (shape === 'star') return 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)'
      if (shape === 'arrow') return 'polygon(0 35%,60% 35%,60% 10%,100% 50%,60% 90%,60% 65%,0 65%)'
      if (shape === 'plus') return 'polygon(34% 0,66% 0,66% 34%,100% 34%,100% 66%,66% 66%,66% 100%,34% 100%,34% 66%,0 66%,0 34%,34% 34%)'
      if (shape === 'star4') return 'polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)'
      if (shape === 'star6') return 'polygon(50% 0,64% 25%,92% 25%,79% 50%,92% 75%,64% 75%,50% 100%,36% 75%,8% 75%,21% 50%,8% 25%,36% 25%)'
      if (shape === 'para') return 'polygon(24% 0,100% 0,76% 100%,0 100%)'
      if (shape === 'chevron') return 'polygon(0 0,68% 0,100% 50%,68% 100%,0 100%,32% 50%)'
      if (shape === 'triDown') return 'polygon(0 0,100% 0,50% 100%)'
      if (shape === 'drop') return 'polygon(50% 0,82% 30%,96% 58%,86% 82%,66% 96%,50% 100%,34% 96%,14% 82%,4% 58%,18% 30%)'
      if (shape === 'trap') {
        var t = Math.max(0, Math.min(100, p.topRatio == null ? 66 : p.topRatio))
        var d = Math.round((100 - t) / 2)
        return 'polygon(' + d + '% 0,' + (100 - d) + '% 0,100% 100%,0 100%)'
      }
      if (shape === 'poly') {
        var pp = polyPoints(el)
        return 'polygon(' + pp.map(function (pt) { return pt[0] + '% ' + pt[1] + '%' }).join(',') + ')'
      }
      return ''
    }

    var THEME_DEF = { main: '#2f5fd0', sub: '#4f7cff', bg: '#f6f8fc', text: '#243044' }

    // —— 容器排版（FR-5）：子元素挂在容器上，按 横排/纵排/网格 自动排列 ——
    function layoutIn(els, cid) {
      var c = null
      els.forEach(function (e) { if (e.id === cid) c = e })
      if (!c) return els
      var props = c.props || {}
      var dir = props.dir || 'row'
      var gap = props.gap == null ? 12 : props.gap
      var pad = props.pad == null ? 12 : props.pad
      var kids = els.filter(function (e) { return e.parent === cid })
      if (!kids.length) return els
      var order = kids.slice().sort(function (a, b) {
        if (a.order != null || b.order != null) return (a.order || 0) - (b.order || 0)
        return dir === 'col' ? a.y - b.y : a.x - b.x
      })
      var x0 = c.x + pad
      var y0 = c.y + pad
      var maxW = Math.max(20, c.w - pad * 2)
      var pos = {}
      if (dir === 'grid') {
        var cols = props.cols || Math.max(1, Math.ceil(Math.sqrt(order.length)))
        var cellW = Math.max(20, Math.floor((maxW - gap * (cols - 1)) / cols))
        order.forEach(function (k, i) {
          var r = Math.floor(i / cols)
          var col = i % cols
          pos[k.id] = { x: x0 + col * (cellW + gap), y: y0 + r * (k.h + gap) }
        })
      } else if (dir === 'row') {
        var cur = x0
        var lineY = y0
        var rowH = 0
        order.forEach(function (k) {
          if (props.wrap && cur > x0 && cur + k.w > x0 + maxW) {
            cur = x0
            lineY += rowH + gap
            rowH = 0
          }
          pos[k.id] = { x: cur, y: lineY }
          cur += k.w + gap
          rowH = Math.max(rowH, k.h)
        })
        if (props.align && props.align !== 'start') {
          var maxH = 0
          order.forEach(function (k) { maxH = Math.max(maxH, k.h) })
          order.forEach(function (k) {
            pos[k.id].y += props.align === 'center' ? Math.round((maxH - k.h) / 2) : maxH - k.h
          })
        }
      } else {
        var curY = y0
        order.forEach(function (k) {
          pos[k.id] = { x: x0, y: curY }
          curY += k.h + gap
        })
        if (props.align && props.align !== 'start') {
          var maxW2 = 0
          order.forEach(function (k) { maxW2 = Math.max(maxW2, k.w) })
          order.forEach(function (k) {
            pos[k.id].x += props.align === 'center' ? Math.round((maxW2 - k.w) / 2) : maxW2 - k.w
          })
        }
      }
      return els.map(function (e) {
        return pos[e.id] ? Object.assign({}, e, pos[e.id]) : e
      })
    }

    function buttonStateCss(doc) {
      var out = []
      ;(doc.els || []).forEach(function (e) {
        if (e.kind !== 'button') return
        var s = (e.style && e.style.states) || {}
        var sel = '.uis-el[data-el="' + e.id + '"]'
        ;[['hover', ':hover'], ['active', ':active'], ['disabled', null]].forEach(function (pair) {
          var v = s[pair[0]]
          if (!v) return
          var decl = []
          if (v.bg) decl.push('background:' + v.bg + ' !important')
          if (v.color) decl.push('color:' + v.color + ' !important')
          if (v.scale && v.scale !== 1) decl.push('transform:scale(' + v.scale + ')')
          if (v.shadow) decl.push('box-shadow:' + v.shadow + ' !important')
          if (!decl.length) return
          var targets = []
          if (pair[0] === 'disabled') targets.push(sel + '.is-preview-disabled .e-btn')
          else {
            targets.push(sel + ' .e-btn' + pair[1])
            targets.push(sel + '.is-preview-' + pair[0] + ' .e-btn')
          }
          out.push(targets.join(',') + '{' + decl.join(';') + '}')
        })
      })
      return out.join('\n')
    }

    var SHADOWS = [
      ['none', '无'],
      ['0 4px 10px rgba(0,0,0,.18)', '轻'],
      ['0 10px 24px rgba(0,0,0,.28)', '重'],
    ]

    function elStyle(el, theme) {
      var th = Object.assign({}, THEME_DEF, theme || {})
      var meta = KIND[el.kind] || KIND.rect
      var s = Object.assign({}, meta.style || {})
      var st = el.style || {}
      s.left = el.x + 'px'
      s.top = el.y + 'px'
      s.width = el.w + 'px'
      s.height = el.h + 'px'
      if (st.fillMode === 'grad') {
        s['--elbg'] = 'linear-gradient(' + (st.gradAngle == null ? 135 : st.gradAngle) + 'deg,' + (st.grad1 || th.sub) + ',' + (st.grad2 || '#8f6bff') + ')'
      } else if (st.fillMode === 'none') {
        s['--elbg'] = 'transparent'
      } else if (st.bgVar && th[st.bgVar]) {
        s['--elbg'] = th[st.bgVar]
      } else if (st.bg) {
        s['--elbg'] = st.bg
      }
      if (st.tcolorVar && th[st.tcolorVar]) s['--elcolor'] = th[st.tcolorVar]
      else if (st.color) s['--elcolor'] = st.color
      if (st.fs) s['--elfs'] = st.fs + 'px'
      if (st.fw) s['--elfw'] = String(st.fw)
      if (st.lh) s['--ellh'] = String(st.lh)
      if (st.align) s['--elalign'] = st.align
      if (st.radius != null) { s['--elr'] = st.radius + 'px'; s.borderRadius = st.radius + 'px' }
      if (st.op != null) s.opacity = String(st.op)
      if (st.borderW > 0) {
        s.outline = st.borderW + 'px ' + (st.borderStyle || 'solid') + ' ' + (st.borderColor || '#4f7cff')
        s.outlineOffset = '-1px'
      }
      if (st.shadow) s.boxShadow = st.shadow
      var tf = []
      if (st.rotate) tf.push('rotate(' + st.rotate + 'deg)')
      if (st.flipX) tf.push('scaleX(-1)')
      if (st.flipY) tf.push('scaleY(-1)')
      if (tf.length) s.transform = tf.join(' ')
      if (st.anim && !st._noAnim) {
        var an = ANIM_MAP[st.anim] || (el._animDef || null)
        var base = an ? an.id : st.animBase || st.anim
        s.animationName = 'uis-' + base
        s.animationDuration = (st.animDur || (an && an.dur) || 600) + 'ms'
        s.animationDelay = (st.animDelay || 0) + 'ms'
        s.animationTimingFunction = st.animEase || 'ease'
        s.animationFillMode = 'both'
        var loopIt = (an && an.cat === 'loop') || st.animLoop
        if (st.animScroll) {
          s.animationTimeline = 'view()'
          s.animationRange = 'entry 0% entry 60%'
          s.animationIterationCount = '1'
        } else {
          s.animationIterationCount = st.animClick ? '1' : (loopIt ? 'infinite' : '1')
        }
      }
      if (el.kind === 'container') s.zIndex = '0'
      if (el.kind === 'shape') {
        var shape = (el.props && el.props.shape) || 'rect'
        if (shape === 'square') { s.borderRadius = '0px'; delete s['--elr'] }
        if (shape === 'round' || shape === 'oval') {
          s.borderRadius = '50%'
          s.clipPath = shape === 'round' ? 'circle(50% at 50% 50%)' : 'ellipse(50% 50% at 50% 50%)'
        }
        else if (shape === 'pill') { s.borderRadius = '999px'; delete s['--elr'] }
        else if (shape === 'half') { s.borderRadius = '999px 999px 0 0'; delete s['--elr'] }
        else if (shape === 'quarter') { s.borderRadius = '999px 0 0 0'; delete s['--elr'] }
        else if (shape === 'ring') {
          s.background = 'transparent'
          s.borderRadius = '50%'
          var ringW = Math.max(4, Math.round(Math.min(el.w || 100, el.h || 100) * 0.14))
          s.boxShadow = (st.shadow ? st.shadow + ',' : '') + 'inset 0 0 0 ' + ringW + 'px var(--elbg)'
        }
        else {
          var cp = shapeClip(el)
          if (cp) s.clipPath = cp
          if (st.radius != null) s.borderRadius = st.radius + 'px'
        }
      }
      return s
    }

    // ===== FR-18 背景特效 =====
    var FX_NAMES = [
      ['particle', '粒子漂浮'], ['net', '连线星网'], ['stars', '星空闪烁'], ['meteor', '流星雨'],
      ['snow', '雪花'], ['rain', '雨滴'], ['bubble', '泡泡上浮'], ['firefly', '萤火虫'],
      ['aurora', '极光带'], ['glow', '光斑呼吸'], ['grid', '网格流光'], ['gather', '粒子聚散'],
      ['burst', '点击爆发'], ['matrix', '数字雨'], ['ripple', '波纹涟漪'], ['gradflow', '渐变流动'],
      ['confetti', '彩带纸屑'], ['sakura', '樱花飘落'], ['leaves', '落叶'], ['comet', '彗星划过'],
      ['lightning', '闪电'], ['pulseWave', '脉冲波纹'], ['hexgrid', '六边形网格'], ['vortex', '漩涡'],
      ['dna', '螺旋光带'], ['fire', '火焰'], ['waves', '波浪线'], ['twinkle', '星芒闪烁'],
    ]

    function fxDefault(name) {
      return { name: name || 'particle', count: 72, speed: 60, size: 3, color: '#7aa2ff', op: 60, follow: true, burst: false }
    }

    // CR-22：元素内的背景特效参数（比整页默认更淡一点，避免小元素里挤成一团）
    function elFxDefault(name) {
      var f = fxDefault(name)
      f.count = 48
      f.size = 4
      f.op = 85
      f.color = '#4263eb'
      return f
    }

    function rgba(hex, a) {
      var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '#7aa2ff'))
      var h = m ? m[1] : '7aa2ff'
      var r = parseInt(h.slice(0, 2), 16)
      var g = parseInt(h.slice(2, 4), 16)
      var b = parseInt(h.slice(4, 6), 16)
      return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'
    }

    // ===== 取色器：HSV ↔ HEX（PS 式拖动取色） =====
    function hsv2rgb(h, s, v) {
      h = ((h % 360) + 360) % 360
      var c = v * s
      var x = c * (1 - Math.abs(((h / 60) % 2) - 1))
      var m = v - c
      var r = 0, g = 0, b = 0
      if (h < 60) { r = c; g = x } else if (h < 120) { r = x; g = c }
      else if (h < 180) { g = c; b = x } else if (h < 240) { g = x; b = c }
      else if (h < 300) { r = x; b = c } else { r = c; b = x }
      return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
    }

    function rgb2hex(rgb) {
      return '#' + rgb.map(function (n) {
        var s = Math.max(0, Math.min(255, Math.round(n))).toString(16)
        return s.length < 2 ? '0' + s : s
      }).join('')
    }

    function hex2hsv(hex) {
      var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '#ffffff'))
      var h = m ? m[1] : 'ffffff'
      var r = parseInt(h.slice(0, 2), 16) / 255
      var g = parseInt(h.slice(2, 4), 16) / 255
      var b = parseInt(h.slice(4, 6), 16) / 255
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b)
      var d = mx - mn
      var hh = 0
      if (d) {
        if (mx === r) hh = 60 * (((g - b) / d) % 6)
        else if (mx === g) hh = 60 * ((b - r) / d + 2)
        else hh = 60 * ((r - g) / d + 4)
      }
      if (hh < 0) hh += 360
      return { h: hh, s: mx ? d / mx : 0, v: mx }
    }

    function hsv2hex(h, s, v) { return rgb2hex(hsv2rgb(h, s, v)) }

    function fxSpawn(fx, w, h, init) {      var fall = fx.name === 'rain' || fx.name === 'snow' || fx.name === 'matrix'
      return {
        x: Math.random() * w,
        y: init ? Math.random() * h : (fall ? -14 : h + 14),
        vx: 0,
        vy: 0,
        r: 0.5 + Math.random() * 1.3,
        v: Math.random(),
        ph: Math.random() * 6.28,
        life: 1,
        ch: '01{}[]<>+=*/#'[Math.floor(Math.random() * 13)],
      }
    }

    // —— 导出（FR-11）：把当前画布序列化成 单页 index.html + 素材 + 截图 + 清单 ——
    function exportCss() {
      return CSS
    }

    // CR-10：把一页元素渲染成静态 HTML（预览/导出的展开面板用）
    function cssText(o) {
      var out = ''
      Object.keys(o || {}).forEach(function (k) {
        var v = o[k]
        if (v == null || v === '') return
        var key = k.indexOf('--') === 0 ? k : k.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase() })
        out += key + ':' + v + ';'
      })
      return out
    }

    // CR-22：元素内背景特效的静态标记（导出/预览用；导出时由 fxScript 接管动画）
    function fxCanvasHtml(fx, w, h) {
      if (!fx || !fx.name) return ''
      var json = JSON.stringify(fx).replace(/</g, '\\u003c')
      var cv = '<canvas class="uis-fx-canvas" width="' + Math.max(1, Math.round(w)) + '" height="' + Math.max(1, Math.round(h)) +
        '" data-fx=\'' + json + '\' style="position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none"></canvas>'
      return '<div class="uis-efx" style="position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;border-radius:inherit">' + cv + '</div>'
    }

    function elHtml(e, theme) {
      if (e.kind === 'group') {
        var kids = (e.props && e.props.kids) || []
        return (
          '<div class="uis-el' + (e.fx && e.fx.name ? ' has-efx' : '') + '" style="' + cssText(elStyle(e, theme)) + '">' +
          fxCanvasHtml(e.fx, e.w, e.h) +
          kids.map(function (k) {
            return '<div class="uis-el' + (k.fx && k.fx.name ? ' has-efx' : '') + '" style="' + cssText(elStyle(k, theme)) + '">' + fxCanvasHtml(k.fx, k.w, k.h) + innerHTML(k) + '</div>'
          }).join('') +
          '</div>'
        )
      }
      return '<div class="uis-el' + (e.fx && e.fx.name ? ' has-efx' : '') + '" style="' + cssText(elStyle(e, theme)) + '">' + fxCanvasHtml(e.fx, e.w, e.h) + innerHTML(e) + '</div>'
    }

    function pageHtmlOf(page, theme) {
      return ((page && page.els) || []).map(function (e) { return elHtml(e, theme) }).join('')
    }

    function canvasMarkup(doc, imgSrc) {
      var src = document.querySelector('.uis-canvas')
      var clone = src ? src.cloneNode(true) : document.createElement('div')
      clone.querySelectorAll('.uis-selbox,.uis-ctag,.uis-fx,.uis-guide').forEach(function (n) { n.remove() })
      clone.querySelectorAll('.uis-el').forEach(function (n) {
        var hasEfx = !!n.querySelector('.uis-efx')
        n.className = 'uis-el' + (hasEfx ? ' has-efx' : '')
        if (n.getAttribute('data-kind') === 'container') { n.style.border = '0'; n.style.background = 'transparent' }
      })
      // 元素内特效画布按元素 CSS 尺寸重设分辨率（实时画布带 dpr，导出脚本按 canvas 像素当坐标）
      clone.querySelectorAll('.uis-efx canvas').forEach(function (cv) {
        var host = cv.closest ? cv.closest('.uis-el') : null
        var cw = host ? parseFloat(host.style.width) : 0
        var ch = host ? parseFloat(host.style.height) : 0
        if (cw > 0 && ch > 0) {
          cv.setAttribute('width', String(Math.round(cw)))
          cv.setAttribute('height', String(Math.round(ch)))
        }
      })
      var bi = clone.querySelector('.uis-bgimg')
      if (bi) {
        if (!imgSrc) bi.remove()
        else bi.style.backgroundImage = 'url(' + imgSrc + ')'
      }
      clone.style.position = 'relative'
      clone.style.transform = 'none'
      clone.style.width = doc.w + 'px'
      clone.style.height = doc.h + 'px'
      clone.style.background = doc.bg || '#ffffff'
      var fx = doc.fx
      if (fx && fx.name) {
        var cv = document.createElement('canvas')
        cv.className = 'uis-fx-canvas'
        cv.setAttribute('width', String(doc.w))
        cv.setAttribute('height', String(doc.h))
        cv.setAttribute('data-fx', JSON.stringify(fx))
        clone.insertBefore(cv, clone.firstChild)
      }
      ;(doc.els || []).forEach(function (e) {
        var animN = e.style && e.style.anim
        if (animN) {
          var an2 = ANIM_MAP[animN]
          var abase = an2 ? an2.id : e.style.animBase || animN
          var ael = clone.querySelector('[data-el="' + e.id + '"]')
          if (ael) {
            var enterOn = e.style.animEnter !== false
            var clickOn = !!e.style.animClick
            var scrollOn = !!e.style.animScroll
            ael.setAttribute('data-anim-enter', (enterOn && !scrollOn) ? '1' : '0')
            if (scrollOn) {
              ael.setAttribute('data-anim-scroll', '1')
              ael.setAttribute('data-anim', 'uis-' + abase)
              ael.setAttribute('data-anim-dur', String(e.style.animDur || (an2 && an2.dur) || 600))
              ael.style.animationName = 'uis-' + abase
              ael.style.animationDuration = String(e.style.animDur || (an2 && an2.dur) || 600) + 'ms'
              ael.style.animationFillMode = 'both'
              ael.style.animationTimingFunction = 'ease'
              ael.style.animationTimeline = 'view()'
              ael.style.animationRange = 'entry 0% entry 60%'
              ael.style.animationIterationCount = '1'
            }
            if (clickOn) {
              ael.setAttribute('data-anim-click', '1')
              ael.setAttribute('data-anim', 'uis-' + abase)
              ael.setAttribute('data-anim-dur', String(e.style.animDur || (an2 && an2.dur) || 600))
              ael.style.cursor = 'pointer'
            }
            if (!enterOn) {
              ael.style.animationName = 'none'
              ael.style.animationIterationCount = '1'
            }
          }
        }
        if (e.expand && e.expand.page) {
          var xn = clone.querySelector('[data-el="' + e.id + '"]')
          if (xn) {
            xn.setAttribute('data-expand-page', e.expand.page)
            xn.setAttribute('data-expand-mode', e.expand.mode || 'dropdown')
            xn.setAttribute('data-expand-mask', e.expand.mask === false ? '0' : '1')
            xn.setAttribute('data-expand-in', e.expand.animIn || '')
            xn.setAttribute('data-expand-out', e.expand.animOut || '')
            xn.style.cursor = 'pointer'
          }
        }
        var lk = e.style && e.style.link
        if (!lk || !lk.mode || lk.mode === 'none') return
        var node = clone.querySelector('[data-el="' + e.id + '"]')
        if (!node) return
        node.setAttribute('data-link-mode', lk.mode)
          node.setAttribute('tabindex', '0')
        node.setAttribute(
          'data-link-target',
          lk.mode === 'page' ? lk.page || '' : lk.mode === 'modal' ? lk.modal || '' : lk.mode === 'url' ? lk.url || '' : lk.el || '',
        )
        if (lk.blank) node.setAttribute('data-link-blank', '1')
        if (lk.on === 'clicks') {
          node.setAttribute('data-link-on', 'clicks')
          node.setAttribute('data-link-n', String(lk.n || 3))
        }
        node.style.cursor = 'pointer'
      })
      return clone.outerHTML
    }

    function specOf(doc) {
      var theme = Object.assign({}, THEME_DEF, doc.theme || {})
      var rows = []
      ;(doc.els || []).forEach(function (e) {
        var base = {
          name: e.name,
          kind: e.kind,
          x: e.x, y: e.y, w: e.w, h: e.h,
          parent: e.parent || null,
          bg: (e.style && e.style.bg) || null,
          bgVar: (e.style && e.style.bgVar) || null,
          color: (e.style && e.style.color) || null,
          shape: (e.props && e.props.shape) || null,
          link: (e.style && e.style.link) || null,
        }
        var kids = (e.props && Array.isArray(e.props.kids)) ? e.props.kids : null
        if (kids && kids.length) {
          base.group = true
          base.children = kids.map(function (k) {
            return {
              name: k.name,
              kind: k.kind,
              x: e.x + (k.x || 0),
              y: e.y + (k.y || 0),
              w: k.w, h: k.h,
              bg: (k.style && k.style.bg) || null,
              color: (k.style && k.style.color) || null,
            }
          })
        }
        rows.push(base)
      })
      return {
        version: '1.1',
        generator: 'dsh-ui-studio v1.2.5',
        requirement: 'v1.9',
        exportedAt: new Date().toISOString(),
        canvas: { w: doc.w, h: doc.h, bg: doc.bg || '#ffffff', pages: (doc.pages || []).length || 1 },
        theme: theme,
        elements: rows,
        fx: doc.fx && doc.fx.name ? { name: doc.fx.name, count: doc.fx.count } : null,
        bgImage: doc.bgImg && doc.bgImg.src ? 'assets/bg.png' : null,
      }
    }

    function readmeMd(doc) {
      var spec = specOf(doc)
      var lines = []
      var pageNames = (doc.pages || []).map(function (p) { return p.name }).filter(Boolean)
      var title = pageNames.length ? pageNames[0] : '界面包'
      lines.push('# ' + title + ' · 界面包说明')
      lines.push('')
      lines.push('生成工具：' + spec.generator + '（需求 ' + spec.requirement + '）')
      lines.push('画布尺寸：' + doc.w + ' × ' + doc.h + ' px')
      if (pageNames.length) {
        lines.push('')
        lines.push('## 页面清单（' + pageNames.length + ' 张）')
        lines.push('')
        lines.push('| 页面 | 类型 | 尺寸 |')
        lines.push('| --- | --- | --- |')
        ;(doc.pages || []).forEach(function (p) {
          lines.push('| ' + p.name + ' | ' + (p.modal ? '弹窗' : '页面') + ' | ' + p.w + '×' + p.h + ' |')
        })
      }
      lines.push('')
      lines.push('## 怎么用')
      lines.push('')
      lines.push('双击 `index.html` 即可在浏览器里打开，不需要联网、不依赖任何库。')
      lines.push('')
      lines.push('## 包里有什么')
      lines.push('')
      lines.push('- `index.html` —— 界面本体（单文件）')
      lines.push('- `assets/` —— 背景图等素材（如果用过）')
      lines.push('- `preview.png` —— 画布截图（给同事看效果用）')
      lines.push('- `规范.json` —— 尺寸/颜色/主题色/元素清单（给开发照着写代码用）')
      lines.push('- `说明.md` —— 本文件')
      lines.push('')
      lines.push('## 主题色')
      lines.push('')
      lines.push('| 名称 | 色值 |')
      lines.push('| --- | --- |')
      lines.push('| 主色 | ' + spec.theme.main + ' |')
      lines.push('| 次色 | ' + spec.theme.sub + ' |')
      lines.push('| 背景 | ' + spec.theme.bg + ' |')
      lines.push('| 文字 | ' + spec.theme.text + ' |')
      lines.push('')
      lines.push('## 元素清单（' + spec.elements.length + ' 个）')
      lines.push('')
      lines.push('| 名称 | 类型 | 位置 | 尺寸 |')
      lines.push('| --- | --- | --- | --- |')
      spec.elements.forEach(function (e) {
        lines.push('| ' + e.name + ' | ' + e.kind + ' | ' + e.x + ',' + e.y + ' | ' + e.w + '×' + e.h + ' |')
      })
      lines.push('')
      lines.push('## 已知限制')
      lines.push('')
      lines.push('- 画布卡片的文案是示例内容，改文字请回 UI 工作台。')
      lines.push('- 背景特效（粒子）本轮不导出，只有静态界面。')
      var lks = linksOf(doc)
      lines.push('')
      lines.push('## 点击跳转（' + lks.length + ' 处）')
      lines.push('')
      if (!lks.length) {
        lines.push('本包没有设置点击跳转。')
      } else {
        lines.push('| 所在画布 | 元素 | 行为 | 目标 |')
        lines.push('| --- | --- | --- | --- |')
        lks.forEach(function (r) {
          var mode = r.mode === 'page' ? '切画布' : r.mode === 'url' ? '开网址' : '滚动到'
          lines.push('| ' + r.page + ' | ' + r.element + ' | ' + mode + ' | ' + r.to + ' |')
        })
      }
      return lines.join('\n')
    }

    async function snapPng(doc) {
      var inner = canvasMarkup(doc, doc.bgImg && doc.bgImg.src ? doc.bgImg.src : '')
      var svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + doc.w + '" height="' + doc.h + '">' +
        '<foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">' +
        '<style>' + exportCss() + '</style>' + inner + '</div></foreignObject></svg>'
      var img = new Image()
      img.decoding = 'sync'
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
      if (img.decode) { try { await img.decode() } catch (e) { /* 某些环境不支持 decode，走 onload */ } }
      if (!img.width) await new Promise(function (resolve) { img.onload = resolve; img.onerror = resolve })
      var cv = document.createElement('canvas')
      cv.width = doc.w
      cv.height = doc.h
      cv.getContext('2d').drawImage(img, 0, 0)
      return cv.toDataURL('image/png')
    }

    // —— 导出 FR-18：把特效引擎原样内联（rgba / fxBurst / draw 的源码）+ 一段启动脚本 ——
    function fxScript() {
      var src = [rgba, fxBurst, draw]
        .map(function (f) { return f.toString() })
        .join('\n')
      var boot = [
        '(function(){',
        '  var list = document.querySelectorAll("canvas.uis-fx-canvas");',
        '  for (var i = 0; i < list.length; i++) (function (cv) {',
        '    var fx = {};',
        '    try { fx = JSON.parse(cv.getAttribute("data-fx") || "{}") } catch (err) {}',
        '    if (!fx || !fx.name) return;',
        '    var W = cv.width, H = cv.height, g = cv.getContext("2d");',
        '    var st = { ps: [], burst: [], mouse: { x: -9999, y: -9999 } };',
        '    var n = Math.max(1, Math.min(120, Math.round(fx.count || 40)));',
        '    for (var k = 0; k < n; k++) st.ps.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, r: 0.5 + Math.random() * 1.3, v: Math.random(), ph: Math.random() * 6.28, life: 1, ch: "01{}[]<>+=*/#"[Math.floor(Math.random() * 13)] });',
        '    var host = cv.closest ? (cv.closest(".uis-el") || cv.parentNode) : cv.parentNode;',
        '    var ops = Math.max(0.15, Math.min(1, (fx.op == null ? 60 : fx.op) / 100));',
        '    var fsize = Math.max(1, fx.size || 3);',
        '    var fspeed = Math.max(0, fx.speed == null ? 60 : fx.speed) / 60;',
        '    if (host && fx.follow !== false) host.addEventListener("pointermove", function (e) {',
        '      var r = cv.getBoundingClientRect();',
        '      if (!r.width || !r.height) return;',
        '      st.mouse.x = (e.clientX - r.left) / (r.width / W);',
        '      st.mouse.y = (e.clientY - r.top) / (r.height / H);',
        '    });',
        '    if (host && fx.burst) host.addEventListener("pointerdown", function (e) {',
        '      var r = cv.getBoundingClientRect();',
        '      if (!r.width || !r.height) return;',
        '      fxBurst(st, fx, (e.clientX - r.left) / (r.width / W), (e.clientY - r.top) / (r.height / H));',
        '    });',
        '    var last = 0;',
        '    function frame(ts) {',
        '      if (ts - last < 33) { requestAnimationFrame(frame); return; }',
        '      var dt = Math.min(50, ts - last) / 1000 || 0.016;',
        '      last = ts;',
        '      g.clearRect(0, 0, W, H);',
        '      draw(g, st, fx, W, H, ts / 1000, dt, { size: fsize, ops: ops, speed: fspeed, col: fx.color || "#7aa2ff", mouse: st.mouse });',
        '      requestAnimationFrame(frame);',
        '    }',
        '    requestAnimationFrame(frame);',
        '  })(list[i]);',
        '})();',
      ].join('\n')
      return src + '\n' + boot
    }

    var EXPORT_JS = [
      '(function(){',
      '  var autoTimer=0;',
      '  var hit={};',
      '  var seen={};',
      '  function replayAnim(root){',
      '    if(!root||!root.querySelectorAll)return;',
      '    var els=root.querySelectorAll(".uis-el");',
      '    for(var i=0;i<els.length;i++){',
      '      var el=els[i];',
      '      var nm=el.style.animationName;',
      '      if(!nm||nm==="none")continue;',
      '      try{var as=el.getAnimations();for(var j=0;j<as.length;j++){as[j].cancel();as[j].play()}}catch(_){ }',
      '    }',
      '  }',
      '  function show(id){',
      "    var list=document.querySelectorAll('.uis-page');",
      "    for(var i=0;i<list.length;i++){list[i].style.display=list[i].getAttribute('data-page')===id?'flex':'none'}",
      '    clearTimeout(autoTimer);',
      "    var sec=document.querySelector('[data-page=\"'+id+'\"]');",
      '    if(!sec)return;',
      '    if(seen[id]){replayAnim(sec)}else{seen[id]=1}',
      "    var s=parseInt(sec.getAttribute('data-auto-sec')||'0',10)||0;",
      "    var to=sec.getAttribute('data-auto-to')||'';",
      '    if(s>0&&to){autoTimer=setTimeout(function(){show(to)},s*1000)}',
      '  }',
      '  function openModal(id){',
      '    var sec=document.querySelector(\'[data-modal="\'+id+\'"]\')||document.querySelector(\'[data-page="\'+id+\'"]\');',
      '    if(!sec)return false;',
      '    closePop();',
      '    var w=parseInt(sec.getAttribute("data-pw")||"360",10)||360;',
      '    var h=parseInt(sec.getAttribute("data-ph")||"220",10)||220;',
      '    var wrap=document.createElement("div");wrap.className="uis-popwrap sheet";',
      '    var bk=document.createElement("div");bk.className="uis-popback";bk.onclick=closePop;wrap.appendChild(bk);',
      '    var box=document.createElement("div");box.className="uis-pop";',
      '    box.style.width=w+"px";box.style.minHeight=h+"px";box.style.background=sec.getAttribute("data-pbg")||"#fff";',
      '    var cv=sec.querySelector(".uis-canvas");',
      '    if(cv){replayAnim(cv)}',
      '    if(cv){var cl=cv.cloneNode(true);cl.style.margin="0";cl.style.position="relative";box.appendChild(cl);}',
      '    var xb=document.createElement("div");xb.className="uis-popx";xb.textContent="\\u00d7";xb.onclick=function(){closePop()};box.appendChild(xb);',
      '    wrap.appendChild(box);document.body.appendChild(wrap);pop=wrap;popBtn=null;return true;',
      '  }',
      '  var pop=null,popBtn=null;',
      '  function closePop(){if(!pop)return;if(pop.parentNode)pop.parentNode.removeChild(pop);pop=null;popBtn=null;}',
      '  function openPop(btn){',
      '    var pid=btn.getAttribute("data-expand-page");',
      "    var sec=document.querySelector('[data-page=\"'+pid+'\"]');",
      '    if(!sec)return false;',
      '    if(popBtn===btn){closePop();return true;}',
      '    closePop();',
      '    var mode=btn.getAttribute("data-expand-mode")||"dropdown";',
      '    var mask=btn.getAttribute("data-expand-mask")!=="0";',
      '    var w=parseInt(sec.getAttribute("data-pw")||"240",10)||240;',
      '    var h=parseInt(sec.getAttribute("data-ph")||"280",10)||280;',
      '    var bg=sec.getAttribute("data-pbg")||"#fff";',
      '    var wrap=document.createElement("div");wrap.className="uis-popwrap "+mode;',
      '    if(mask){var bk=document.createElement("div");bk.className="uis-popback";bk.onclick=closePop;wrap.appendChild(bk);}',
      '    var box=document.createElement("div");box.className="uis-pop";',
      '    box.style.width=w+"px";box.style.height=(mode==="drawer"?"100%":h+"px");box.style.background=bg;',
      '    var cv=sec.querySelector(".uis-canvas");',
      '    if(cv){var cl=cv.cloneNode(true);cl.style.margin="0";cl.style.animation="none";box.appendChild(cl);}',
      '    var xb=document.createElement("div");xb.className="uis-popx";xb.textContent="\\u00d7";xb.onclick=function(){closePop()};box.appendChild(xb);',
      '    var r=btn.getBoundingClientRect();',
      '    if(mode==="drawer"){box.style.right="0px";box.style.top="0px";}',
      '    else if(mode==="sheet"){box.style.left="50%";box.style.top="50%";box.style.transform="translate(-50%,-50%)";}',
      '    else{var l=Math.min(r.left,Math.max(8,window.innerWidth-w-8));var t=r.bottom+6;if(t+h>window.innerHeight-8)t=Math.max(8,r.top-h-6);box.style.left=l+"px";box.style.top=t+"px";}',
      '    var ain=btn.getAttribute("data-expand-in");',
      '    if(ain){box.style.animationName="uis-"+ain;box.style.animationDuration="420ms";box.style.animationFillMode="both";}',
      '    wrap.appendChild(box);document.body.appendChild(wrap);pop=wrap;popBtn=btn;return true;',
      '  }',
      '  document.addEventListener("keydown",function(e){if(e.key==="Escape")closePop()});',
      "  document.addEventListener('click',function(e){",
      '    var am=e.target;while(am&&am!==document.body&&!am.getAttribute("data-anim")){am=am.parentElement}',
      '    if(am&&am!==document.body&&am.getAttribute){am.style.animation="none";void am.offsetWidth;am.style.animation="";am.style.animationName=am.getAttribute("data-anim");am.style.animationDuration=(am.getAttribute("data-anim-dur")||600)+"ms";am.style.animationFillMode="both";am.style.animationTimingFunction="ease";am.style.animationIterationCount="1";}',
      '    var m=e.target;while(m&&m!==document.body&&!m.getAttribute("data-expand-page")){m=m.parentElement}',
      '    if(m&&m!==document.body&&m.getAttribute){e.preventDefault();if(openPop(m)){return;}}',
      "    var n=e.target;while(n&&n!==document.body&&!n.getAttribute('data-link-mode')){n=n.parentElement}",
      '    if(!n||n===document.body||!n.getAttribute)return;',
      "    var mode=n.getAttribute('data-link-mode');var t=n.getAttribute('data-link-target')||'';",
      '    if(!mode||mode===\'none\')return;',
      '    e.preventDefault();',
      "    if(n.getAttribute('data-link-on')==='clicks'){",
      "      var need=parseInt(n.getAttribute('data-link-n')||'3',10)||3;",
      "      var k=n.getAttribute('data-el')||'x';hit[k]=(hit[k]||0)+1;",
      '      if(hit[k]<need)return;',
      '    }',
      "    if(mode==='page'&&t)show(t);",
      "    else if(mode==='url'&&t)window.open(t,n.getAttribute('data-link-blank')==='1'?'_blank':'_self');",
      "    else if(mode==='modal'&&t)openModal(t);",
      "    else if(mode==='scroll'&&t){var el=document.querySelector('[data-el=\"'+t+'\"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})}",
      '  });',
      "  (function(){var ps=document.querySelectorAll('.uis-page');for(var i=0;i<ps.length;i++){if(ps[i].style.display==='flex'){show(ps[i].getAttribute('data-page'));break}}})();",
      '})();',
    ].join('\n')

    function pagesHtml(synced, shots) {
      return shots
        .map(function (s, i) {
          var isModal = !!s.page.modal
          var firstPage = (synced.pages || []).filter(function (p) { return !p.modal })[0]
          var activeId = (firstPage && firstPage.id) || (synced.pages && synced.pages[0] && synced.pages[0].id) || synced.pageId
          var display = isModal ? 'none' : s.page.id === activeId ? 'flex' : 'none'
          var tag = ' data-page="' + s.page.id + '"' + (isModal ? ' data-modal="' + s.page.id + '"' : '')
          return (
            '<section class="uis-page"' + tag + ' data-pw="' + (s.page.w || 0) + '" data-ph="' + (s.page.h || 0) + '" data-pbg="' + (s.page.bg || '#ffffff') + '" data-auto-sec="' + (((s.page.auto || {}).sec) || 0) + '" data-auto-to="' + (((s.page.auto || {}).to) || '') + '" style="display:' + display + '">' +
            s.markup +
            '</section>'
          )
        })
        .join('\n')
    }

    function linksOf(synced) {
      var rows = []
      ;(synced.pages || []).forEach(function (p) {
        ;(p.els || []).forEach(function (e) {
          var lk = e.style && e.style.link
          if (!lk || !lk.mode || lk.mode === 'none') return
          var to =
            lk.mode === 'page'
              ? (function () {
                  var t = null
                  ;(synced.pages || []).forEach(function (x) { if (x.id === lk.page) t = x.name })
                  return '画布：' + (t || lk.page)
                })()
              : lk.mode === 'url'
              ? lk.url || ''
              : lk.mode === 'modal'
              ? (function () {
                  var t = null
                  ;(synced.pages || []).forEach(function (x) { if (x.id === lk.modal) t = x.name })
                  return '弹窗：' + (t || lk.modal || '')
                })()
              : '滚动到元素：' + (lk.el || '')
          rows.push({ page: p.name || '画布', element: e.name, mode: lk.mode, to: to })
        })
      })
      return rows
    }

    async function buildPackage(doc, shots, opts) {
      var opt = Object.assign({ preview: true, spec: true, readme: true }, opts || {})
      var synced = syncPages(doc)
      var hasBg = !!(synced.bgImg && synced.bgImg.src)
      var hasFx = (synced.pages || []).some(function (p) {
        return (p.fx && p.fx.name) || (p.els || []).some(function (e) {
          if (e.fx && e.fx.name) return true
          var ks = (e.props && e.props.kids) || []
          return ks.some(function (k) { return k.fx && k.fx.name })
        })
      })
      var html =
        '<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
        '<title>界面包</title>\n<style>\n' + exportCss() + '\n' +
        'html,body{margin:0;height:100%;background:#eef2f8}\n' +
        '.uis-canvas{margin:0 auto}\n' +
        '.page-wrap{min-height:100%;display:flex;align-items:center;justify-content:center;padding:24px}\n' +
        '.uis-page{flex-direction:column;align-items:center;gap:10px}\n' +
        '.uis-fx-canvas{position:absolute;left:0;top:0;width:100%;height:100%;z-index:1;pointer-events:none}\n' +
        '.uis-bgimg{z-index:0}\n' +
        '.uis-el{z-index:2}\n' +
'.uis-el{transition:background .15s ease,box-shadow .15s ease,transform .12s ease}\n' +
'.e-btn{transition:filter .12s ease,transform .12s ease}\n' +
'.e-btn:hover{filter:brightness(1.07)}\n' +
'.e-btn:active{transform:translateY(1px)}\n' +
'.uis-el[data-link-mode]{cursor:pointer}\n' +
'.uis-el[data-link-mode]:hover{box-shadow:0 6px 18px rgba(47,95,208,.18)}\n' +
'.uis-el:focus-visible,[data-link-mode]:focus-visible{outline:2px solid #7aa2ff;outline-offset:2px}\n' +
'.uis-page{animation:uis-pgin .22s ease both}\n' +
'@keyframes uis-pgin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}\n' +
'html{scroll-behavior:smooth}\n' +
        '.pg-title{font:12px/1.4 system-ui,-apple-system,"Microsoft YaHei",sans-serif;color:#8d97a8}\n' +
        '.uis-popwrap{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:24px}\n' +
        '.uis-popback{position:absolute;inset:0;background:rgba(8,12,20,.45)}\n' +
        '.uis-pop{position:relative;overflow:hidden;background:#fff;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.4);max-width:96vw;max-height:92vh}\n' +
        '.uis-pop .uis-canvas{margin:0}\n' +
        '.uis-popx{position:absolute;right:6px;top:4px;width:22px;height:22px;line-height:20px;text-align:center;border-radius:50%;background:rgba(0,0,0,.22);color:#fff;cursor:pointer;z-index:5}\n' +
        '</style>\n</head>\n<body>\n<div class="page-wrap">\n' + pagesHtml(synced, shots) + '\n</div>\n' +
        '<script>\n' +
        (hasFx ? fxScript() + '\n' : '') +
        EXPORT_JS + '\n<\/script>\n</body>\n</html>\n'
      var files = [{ path: 'index.html', text: html }]
      if (hasBg) {
        var m = /^data:([^;]+);base64,(.*)$/.exec(synced.bgImg.src)
        if (m) files.push({ path: 'assets/bg.png', base64: m[2] })
      }
      if (opt.preview) {
        var png = await snapPng(doc)
        files.push({ path: 'preview.png', base64: png.replace(/^data:image\/png;base64,/, '') })
      }
      if (opt.spec) {
        files.push({ path: '规范.json', text: JSON.stringify(Object.assign({}, specOf(doc), { links: linksOf(synced), pages: synced.pages.map(function (p) { return { id: p.id, name: p.name, w: p.w, h: p.h, modal: !!p.modal, elements: (p.els || []).length } }) }), null, 2) })
      }
      if (opt.readme) files.push({ path: '说明.md', text: readmeMd(synced) })
      return files
    }

    function FxCanvas(props) {
      var fx = props.fx
      var W = props.w
      var H = props.h
      var scale = props.scale
      var canvasRef = React.useRef(null)
      var stRef = React.useRef({ ps: [], mouse: { x: -9999, y: -9999 }, burst: [] })

      React.useEffect(function () {
        if (!fx || !fx.name) return undefined
        var cv = canvasRef.current
        if (!cv) return undefined
        var dpr = Math.min(2, window.devicePixelRatio || 1)
        cv.width = Math.round(W * dpr)
        cv.height = Math.round(H * dpr)
        var g = cv.getContext('2d')
        if (!g) return undefined
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        var st = stRef.current
        var count = Math.max(4, Math.min(120, Math.round(fx.count || 72)))
        st.ps = []
        for (var i = 0; i < count; i++) st.ps.push(fxSpawn(fx, W, H, true))
        st.burst = []
        var T = 0
        var ops = Math.max(0.15, Math.min(1, (fx.op == null ? 60 : fx.op) / 100))
        var col = fx.color || '#7aa2ff'
        var size = Math.max(1, fx.size || 3)
        var speed = Math.max(0, fx.speed || 60) / 60

        function onMove(e) {
          var rect = cv.getBoundingClientRect()
          st.mouse.x = (e.clientX - rect.left) / scale
          st.mouse.y = (e.clientY - rect.top) / scale
        }
        function onDown(e) {
          var rect = cv.getBoundingClientRect()
          var x = (e.clientX - rect.left) / scale
          var y = (e.clientY - rect.top) / scale
          if (x < 0 || y < 0 || x > W || y > H) return
          if (fx.name === 'burst') fxBurst(st, fx, x, y)
          if (fx.name === 'ripple') st.ripples = (st.ripples || []).concat([{ x: x, y: y, r: 0, a: 1 }])
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerdown', onDown, true)

        var last = 0
        var raf = 0
        function frame(ts) {
          raf = requestAnimationFrame(frame)
          if (ts - last < 1000 / 30) return // 帧率上限 30，低配也稳
          var dt = Math.min(0.05, (ts - (last || ts)) / 1000)
          last = ts
          T += dt
          g.clearRect(0, 0, W, H)
          draw(g, st, fx, W, H, T, dt, { col: col, ops: ops, size: size, speed: speed })
        }
        raf = requestAnimationFrame(frame)
        return function () {
          cancelAnimationFrame(raf)
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerdown', onDown, true)
        }
      }, [fx && fx.name, fx && fx.count, fx && fx.speed, fx && fx.size, fx && fx.color, fx && fx.op, W, H, scale])

      return h('div', { className: props.cls || 'uis-fx' }, h('canvas', { ref: canvasRef, className: 'uis-fx-canvas', 'data-fx': props.fx ? JSON.stringify(props.fx) : undefined }))
    }

    function fxBurst(st, fx, x, y) {
      for (var i = 0; i < 18; i++) {
        var a = Math.random() * 6.28
        var sp = 40 + Math.random() * 90
        st.burst.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, r: 1 + Math.random() * 2 })
      }
    }

    function draw(g, st, fx, W, H, T, dt, o) {
      var n = fx.name
      var i, p
      if (n === 'gradflow') {
        var lg = g.createLinearGradient(0, 0, W, H)
        var hue = Math.round((T * 12) % 60)
        lg.addColorStop(0, rgba(o.col, 0.14 * o.ops))
        lg.addColorStop(0.5, 'hsla(' + (215 + hue) + ',80%,62%,' + (0.22 * o.ops) + ')')
        lg.addColorStop(1, rgba(o.col, 0.1 * o.ops))
        g.fillStyle = lg
        g.fillRect(0, 0, W, H)
        return
      }
      if (n === 'aurora') {
        for (var b = 0; b < 3; b++) {
          g.beginPath()
          var base = H * (0.22 + b * 0.16)
          for (var x = 0; x <= W; x += 24) {
            var y = base + Math.sin(x / 130 + T * 0.8 + b) * 26
            if (x === 0) g.moveTo(x, y)
            else g.lineTo(x, y)
          }
          g.lineTo(W, H)
          g.lineTo(0, H)
          g.closePath()
          var ag = g.createLinearGradient(0, base - 40, 0, base + 120)
          ag.addColorStop(0, rgba(o.col, 0.16 * o.ops))
          ag.addColorStop(1, rgba(o.col, 0))
          g.fillStyle = ag
          g.fill()
        }
        return
      }
      if (n === 'grid') {
        g.strokeStyle = rgba(o.col, 0.16 * o.ops)
        g.lineWidth = 1
        var step = 72
        for (var gx = ((T * 18) % step) - step; gx < W; gx += step) {
          g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, H); g.stroke()
        }
        for (var gy = 0; gy < H; gy += step) {
          g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke()
        }
        var sweepp = (T * 0.18) % 1
        var sw = g.createLinearGradient(0, sweepp * H - 120, 0, sweepp * H + 120)
        sw.addColorStop(0, rgba(o.col, 0))
        sw.addColorStop(0.5, rgba(o.col, 0.2 * o.ops))
        sw.addColorStop(1, rgba(o.col, 0))
        g.fillStyle = sw
        g.fillRect(0, sweepp * H - 120, W, 240)
        return
      }
      if (n === 'glow') {
        for (var k = 0; k < 4; k++) {
          var cxp = W * (0.15 + k * 0.24) + Math.sin(T * 0.5 + k) * 30
          var cyp = H * (0.3 + (k % 2) * 0.35) + Math.cos(T * 0.4 + k) * 24
          var rad = (60 + Math.sin(T * 0.9 + k) * 26) * (o.size / 3)
          var rg = g.createRadialGradient(cxp, cyp, 0, cxp, cyp, rad)
          rg.addColorStop(0, rgba(o.col, 0.22 * o.ops))
          rg.addColorStop(1, rgba(o.col, 0))
          g.fillStyle = rg
          g.beginPath(); g.arc(cxp, cyp, rad, 0, 6.2832); g.fill()
        }
        return
      }
      if (n === 'stars') {
        st.ps.forEach(function (q, idx) {
          var a = (0.25 + 0.55 * Math.abs(Math.sin(T * 1.6 + q.ph))) * o.ops
          g.fillStyle = rgba(o.col, a)
          g.beginPath()
          g.arc(q.x, q.y, 0.8 + (idx % 3) * 0.7, 0, 6.2832)
          g.fill()
        })
        return
      }
      if (n === 'net') {
        st.ps.forEach(function (q) {
          q.x += Math.cos(q.ph + T * 0.3) * 14 * dt * o.speed
          q.y += Math.sin(q.ph + T * 0.27) * 14 * dt * o.speed
          if (q.x < 0) q.x = W; if (q.x > W) q.x = 0
          if (q.y < 0) q.y = H; if (q.y > H) q.y = 0
        })
        g.lineWidth = 1
        for (i = 0; i < st.ps.length; i++) {
          for (var j = i + 1; j < st.ps.length; j++) {
            var dx = st.ps[i].x - st.ps[j].x
            var dy = st.ps[i].y - st.ps[j].y
            var d2 = dx * dx + dy * dy
            if (d2 < 12000) {
              g.strokeStyle = rgba(o.col, (1 - d2 / 12000) * 0.28 * o.ops)
              g.beginPath(); g.moveTo(st.ps[i].x, st.ps[i].y); g.lineTo(st.ps[j].x, st.ps[j].y); g.stroke()
            }
          }
        }
        g.fillStyle = rgba(o.col, 0.7 * o.ops)
        st.ps.forEach(function (q) { g.beginPath(); g.arc(q.x, q.y, 1.6 * (o.size / 3), 0, 6.2832); g.fill() })
        return
      }
      if (n === 'matrix') {
        g.font = Math.round(11 * (o.size / 3)) + 'px Consolas,monospace'
        st.ps.forEach(function (q) {
          q.y += (40 + q.v * 40) * dt * o.speed
          if (q.y > H + 12) { q.y = -12; q.x = Math.random() * W; q.ch = '01{}[]<>+=*/#'[Math.floor(Math.random() * 13)] }
          g.fillStyle = rgba(o.col, 0.55 * o.ops)
          g.fillText(q.ch, q.x, q.y)
        })
        return
      }
      if (n === 'ripple') {
        if (!st.ripples || !st.ripples.length) {
          // 首次进入先铺两圈，避免「刚切过来一片空白」以及采样时 0 像素
          st.ripples = [
            { x: Math.random() * W, y: Math.random() * H, r: 6, a: 1 },
            { x: Math.random() * W, y: Math.random() * H, r: 34, a: 0.8 },
          ]
        }
        st.acc = (st.acc || 0) + dt
        if (st.acc >= 0.5) {
          st.acc = 0
          st.ripples.push({ x: Math.random() * W, y: Math.random() * H, r: 0, a: 1 })
        }
        st.ripples.forEach(function (q) {
          q.r += 90 * dt * o.speed
          q.a -= dt * 0.45
          if (q.a > 0) {
            g.strokeStyle = rgba(o.col, Math.max(0, q.a) * 0.55 * o.ops)
            g.lineWidth = 1.6
            g.beginPath(); g.arc(q.x, q.y, q.r, 0, 6.2832); g.stroke()
          }
        })
        st.ripples = st.ripples.filter(function (q) { return q.a > 0 })
        return
      }
      if (n === 'confetti') {
        st.ps.forEach(function (q) {
          q.y += (40 + q.v * 60) * dt * o.speed
          q.x += Math.sin(T * 1.8 + q.ph) * 18 * dt
          if (q.y > H + 12) { q.y = -12; q.x = Math.random() * W }
          g.save()
          g.translate(q.x, q.y)
          g.rotate((T * 1.6 + q.ph) % 6.2832)
          g.fillStyle = rgba(o.col, (0.35 + q.v * 0.45) * o.ops)
          g.fillRect(-o.size, -o.size * 0.5, o.size * 2, o.size)
          g.restore()
        })
        return
      }
      if (n === 'sakura') {
        st.ps.forEach(function (q) {
          q.y += (18 + q.v * 26) * dt * o.speed
          q.x += Math.sin(T * 0.9 + q.ph) * 22 * dt
          if (q.y > H + 12) { q.y = -12; q.x = Math.random() * W }
          if (q.x > W + 12) q.x = -12
          g.save()
          g.translate(q.x, q.y)
          g.rotate(Math.sin(T + q.ph) * 0.9)
          g.fillStyle = rgba(o.col, 0.45 * o.ops)
          g.beginPath(); g.ellipse(0, 0, o.size * 1.7, o.size * 0.8, 0, 0, 6.2832); g.fill()
          g.restore()
        })
        return
      }
      if (n === 'leaves') {
        st.ps.forEach(function (q) {
          q.y += (24 + q.v * 30) * dt * o.speed
          q.x += Math.sin(T * 0.7 + q.ph) * 30 * dt
          if (q.y > H + 12) { q.y = -12; q.x = Math.random() * W }
          g.save()
          g.translate(q.x, q.y)
          g.rotate(T * 1.2 + q.ph)
          g.fillStyle = rgba(o.col, 0.4 * o.ops)
          g.beginPath(); g.ellipse(0, 0, o.size * 1.9, o.size * 0.9, 0, 0, 6.2832); g.fill()
          g.strokeStyle = rgba(o.col, 0.2 * o.ops)
          g.lineWidth = 0.8
          g.beginPath(); g.moveTo(-o.size * 1.7, 0); g.lineTo(o.size * 1.7, 0); g.stroke()
          g.restore()
        })
        return
      }
      if (n === 'comet') {
        st.ps.forEach(function (q) {
          q.x += 140 * dt * o.speed
          q.y += 84 * dt * o.speed
          if (q.x > W + 40 || q.y > H + 40) { q.x = -50; q.y = Math.random() * H * 0.55 }
          var tg = g.createLinearGradient(q.x, q.y, q.x - 74, q.y - 44)
          tg.addColorStop(0, rgba(o.col, 0.9 * o.ops))
          tg.addColorStop(1, rgba(o.col, 0))
          g.strokeStyle = tg
          g.lineWidth = 2 * (o.size / 3)
          g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 74, q.y - 44); g.stroke()
          g.fillStyle = rgba(o.col, 0.95 * o.ops)
          g.beginPath(); g.arc(q.x, q.y, 1.6 * (o.size / 3), 0, 6.2832); g.fill()
        })
        return
      }
      if (n === 'lightning') {
        var lb = st.bolt || (st.bolt = { flash: 0, pts: [] })
        if (lb.flash > 0) lb.flash -= dt
        if (lb.flash <= 0 && (Math.random() < dt * 0.6 || !lb.pts.length)) {
          lb.flash = 0.26
          lb.pts = []
          var bx = W * (0.12 + Math.random() * 0.76)
          var by = 0
          lb.pts.push({ x: bx, y: by })
          while (by < H * (0.5 + Math.random() * 0.4)) {
            by += 18 + Math.random() * 26
            bx += (Math.random() - 0.5) * 44
            lb.pts.push({ x: bx, y: by })
          }
        }
        if (lb.flash > 0 && lb.pts.length > 1) {
          var la = Math.min(1, lb.flash / 0.26)
          g.strokeStyle = rgba(o.col, 0.85 * la * o.ops)
          g.lineWidth = 2
          g.beginPath()
          lb.pts.forEach(function (q, k) { if (k === 0) g.moveTo(q.x, q.y); else g.lineTo(q.x, q.y) })
          g.stroke()
          g.strokeStyle = 'rgba(255,255,255,' + (0.5 * la * o.ops) + ')'
          g.lineWidth = 0.8
          g.stroke()
        }
        return
      }
      if (n === 'pulseWave') {
        if (!st.pulses || !st.pulses.length) st.pulses = [{ r: 12, a: 0.85 }, { r: 78, a: 0.6 }]
        var pwv = st.pulses
        if (pwv.length < 4 && Math.random() < dt * 2.4) pwv.push({ r: 0, a: 0.85 })
        pwv.forEach(function (q) { q.r += 120 * dt * o.speed; q.a -= dt * 0.32 })
        st.pulses = pwv.filter(function (q) { return q.a > 0 })
        st.pulses.forEach(function (q) {
          g.strokeStyle = rgba(o.col, Math.max(0, q.a) * 0.5 * o.ops)
          g.lineWidth = 1.6 * (o.size / 3)
          g.beginPath(); g.arc(W / 2, H / 2, q.r, 0, 6.2832); g.stroke()
        })
        return
      }
      if (n === 'hexgrid') {
        var hr = 26 * (o.size / 3)
        var hdx = hr * 1.5
        var hdy = hr * Math.sqrt(3)
        var hox = (T * 14) % hdx
        g.strokeStyle = rgba(o.col, 0.18 * o.ops)
        g.lineWidth = 1
        for (var hc = -1; hc < W / hdx + 1; hc++) {
          for (var hrow = -1; hrow < H / hdy + 1; hrow++) {
            var hx = hc * hdx + hox
            var hy = hrow * hdy + (hc % 2 ? hdy / 2 : 0)
            g.beginPath()
            for (var hk = 0; hk < 6; hk++) {
              var ha = Math.PI / 3 * hk + Math.PI / 6
              var hpx = hx + hr * Math.cos(ha)
              var hpy = hy + hr * Math.sin(ha)
              if (hk === 0) g.moveTo(hpx, hpy); else g.lineTo(hpx, hpy)
            }
            g.closePath(); g.stroke()
          }
        }
        return
      }
      if (n === 'vortex') {
        var vmax = Math.max(W, H)
        st.ps.forEach(function (q) {
          if (q.rr == null) q.rr = 40 + Math.random() * vmax
          q.ph += dt * (0.8 + q.v) * o.speed
          q.rr -= 26 * dt * o.speed
          if (q.rr < 4) { q.rr = vmax * 0.55 + Math.random() * 90; q.ph = Math.random() * 6.2832 }
          var vx = W / 2 + Math.cos(q.ph) * q.rr * 0.62
          var vy = H / 2 + Math.sin(q.ph) * q.rr * 0.46
          g.fillStyle = rgba(o.col, (0.18 + 0.6 * (1 - q.rr / (vmax * 0.8))) * o.ops)
          g.beginPath(); g.arc(vx, vy, o.size * 0.8, 0, 6.2832); g.fill()
        })
        return
      }
      if (n === 'dna') {
        var amp = H * 0.22
        for (var st2 = 0; st2 < 2; st2++) {
          g.beginPath()
          for (var dx2 = -8; dx2 <= W + 8; dx2 += 6) {
            var dy2 = H / 2 + Math.sin(dx2 / 44 + T * 2 + st2 * Math.PI) * amp
            if (dx2 === -8) g.moveTo(dx2, dy2); else g.lineTo(dx2, dy2)
          }
          g.strokeStyle = rgba(o.col, 0.3 * o.ops)
          g.lineWidth = 1.4
          g.stroke()
        }
        for (var rx = 0; rx <= W; rx += 44) {
          var ra1 = H / 2 + Math.sin(rx / 44 + T * 2) * amp
          var ra2 = H / 2 + Math.sin(rx / 44 + T * 2 + Math.PI) * amp
          g.strokeStyle = rgba(o.col, 0.16 * o.ops)
          g.lineWidth = 1
          g.beginPath(); g.moveTo(rx, ra1); g.lineTo(rx, ra2); g.stroke()
          g.fillStyle = rgba(o.col, 0.5 * o.ops)
          g.beginPath(); g.arc(rx, ra1, 1.6 * (o.size / 3), 0, 6.2832); g.fill()
          g.beginPath(); g.arc(rx, ra2, 1.6 * (o.size / 3), 0, 6.2832); g.fill()
        }
        return
      }
      if (n === 'fire') {
        st.ps.forEach(function (q) {
          q.y -= (34 + q.v * 50) * dt * o.speed
          q.x += Math.sin(T * 2.4 + q.ph) * 14 * dt
          if (q.y < -14) { q.y = H + 10; q.x = Math.random() * W }
          var life = Math.max(0.05, 1 - (H - q.y) / H)
          var fg2 = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, o.size * (2 + life * 2.2))
          fg2.addColorStop(0, 'rgba(255,214,120,' + (0.5 * life * o.ops) + ')')
          fg2.addColorStop(0.55, rgba(o.col, 0.32 * life * o.ops))
          fg2.addColorStop(1, rgba(o.col, 0))
          g.fillStyle = fg2
          g.beginPath(); g.arc(q.x, q.y, o.size * (2 + life * 2.2), 0, 6.2832); g.fill()
        })
        return
      }
      if (n === 'waves') {
        g.lineWidth = 1.2 * (o.size / 3)
        for (var wv = 0; wv < 5; wv++) {
          g.beginPath()
          var wbase = H * (0.16 + wv * 0.17)
          for (var wx = 0; wx <= W; wx += 8) {
            var wy = wbase + Math.sin(wx / 60 + T * 1.2 + wv * 0.8) * (10 + wv * 3)
            if (wx === 0) g.moveTo(wx, wy); else g.lineTo(wx, wy)
          }
          g.strokeStyle = rgba(o.col, (0.1 + wv * 0.04) * o.ops)
          g.stroke()
        }
        return
      }
      if (n === 'twinkle') {
        st.ps.forEach(function (q) {
          var tw = Math.max(0, Math.sin(T * (1 + q.v * 2) + q.ph))
          var ts = o.size * (0.5 + tw * 1.7)
          g.strokeStyle = rgba(o.col, tw * 0.8 * o.ops)
          g.lineWidth = 1
          g.beginPath()
          g.moveTo(q.x - ts, q.y); g.lineTo(q.x + ts, q.y)
          g.moveTo(q.x, q.y - ts); g.lineTo(q.x, q.y + ts)
          g.stroke()
          g.fillStyle = rgba(o.col, tw * 0.9 * o.ops)
          g.beginPath(); g.arc(q.x, q.y, 1.5 * (o.size / 3), 0, 6.2832); g.fill()
        })
        return
      }
      // 粒子类：particle / meteor / snow / rain / bubble / firefly / gather / burst
      st.ps.forEach(function (q) {
        if (n === 'snow') {
          q.y += (26 + q.v * 26) * dt * o.speed
          q.x += Math.sin(T * 1.2 + q.ph) * 12 * dt
        } else if (n === 'rain') {
          q.y += 380 * dt * o.speed
        } else if (n === 'meteor') {
          q.x += 130 * dt * o.speed
          q.y += 92 * dt * o.speed
        } else if (n === 'bubble') {
          q.y -= (26 + q.v * 22) * dt * o.speed
          q.x += Math.sin(T * 1.4 + q.ph) * 8 * dt
        } else if (n === 'firefly') {
          q.x += Math.cos(q.ph + T * 0.9) * 20 * dt * o.speed
          q.y += Math.sin(q.ph + T * 1.1) * 20 * dt * o.speed
        } else if (n === 'gather') {
          if (fx.follow) {
            var ax = q.x - st.mouse.x
            var ay = q.y - st.mouse.y
            var ad = Math.sqrt(ax * ax + ay * ay) || 1
            if (ad < 150) { q.x -= (ax / ad) * 40 * dt; q.y -= (ay / ad) * 40 * dt }
          }
          q.x += Math.cos(q.ph) * 6 * dt * o.speed
          q.y += Math.sin(q.ph) * 6 * dt * o.speed
        } else {
          q.y -= (12 + q.v * 16) * dt * o.speed
          q.x += Math.sin(T * 0.6 + q.ph) * 6 * dt
        }
        if (q.y < -14) { q.y = H + 10; q.x = Math.random() * W }
        if (q.y > H + 14) { q.y = -10; q.x = Math.random() * W }
        if (q.x < -14) q.x = W + 10
        if (q.x > W + 14) q.x = -10
        var sz = o.size * (0.6 + q.r * 0.6)
        if (n === 'rain') {
          g.strokeStyle = rgba(o.col, 0.45 * o.ops)
          g.lineWidth = 1
          g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 2, q.y - 12); g.stroke()
        } else if (n === 'meteor') {
          var tg = g.createLinearGradient(q.x, q.y, q.x - 26, q.y - 18)
          tg.addColorStop(0, rgba(o.col, 0.75 * o.ops))
          tg.addColorStop(1, rgba(o.col, 0))
          g.strokeStyle = tg
          g.lineWidth = 1.6
          g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 26, q.y - 18); g.stroke()
        } else if (n === 'bubble') {
          g.strokeStyle = rgba(o.col, 0.4 * o.ops)
          g.lineWidth = 1
          g.beginPath(); g.arc(q.x, q.y, 2.4 + q.r * 2.4, 0, 6.2832); g.stroke()
        } else if (n === 'firefly' || n === 'gather') {
          var al = (0.35 + 0.5 * Math.abs(Math.sin(T * 2 + q.ph))) * o.ops
          var fg = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, sz * 3)
          fg.addColorStop(0, rgba(o.col, al))
          fg.addColorStop(1, rgba(o.col, 0))
          g.fillStyle = fg
          g.beginPath(); g.arc(q.x, q.y, sz * 3, 0, 6.2832); g.fill()
        } else {
          g.fillStyle = rgba(o.col, 0.5 * o.ops)
          g.beginPath(); g.arc(q.x, q.y, sz, 0, 6.2832); g.fill()
        }
      })
      // 点击爆发
      st.burst.forEach(function (q) {
        q.x += q.vx * dt
        q.y += q.vy * dt
        q.vy += 40 * dt
        q.life -= dt * 0.9
        if (q.life > 0) {
          g.fillStyle = rgba(o.col, Math.max(0, q.life) * 0.8 * o.ops)
          g.beginPath(); g.arc(q.x, q.y, q.r, 0, 6.2832); g.fill()
        }
      })
      st.burst = st.burst.filter(function (q) { return q.life > 0 })
    }

    // ===== 取色面板（PS 式：可拖动实时改色，点面板外关闭） =====
    function ColorPicker(props) {
      var pick = props.pick
      var st = React.useState(hex2hsv(pick.value))
      var hsv = st[0]
      var setHsv = st[1]
      var hueRef = React.useRef(null)
      function apply(next) {
        setHsv(next)
        pick.onChange(hsv2hex(next.h, next.s, next.v))
      }
      function dragSV(ev) {
        var el = ev.currentTarget
        try { el.setPointerCapture(ev.pointerId) } catch (e) {}
        function move(e2) {
          var r = el.getBoundingClientRect()
          var s = Math.max(0, Math.min(1, (e2.clientX - r.left) / r.width))
          var v = 1 - Math.max(0, Math.min(1, (e2.clientY - r.top) / r.height))
          apply({ h: hsv.h, s: s, v: v })
        }
        function up() { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up) }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerup', up)
        move(ev)
      }
      function dragHue(ev) {
        var el = hueRef.current
        if (!el) return
        try { el.setPointerCapture(ev.pointerId) } catch (e) {}
        function move(e2) {
          var r = el.getBoundingClientRect()
          var hh = Math.max(0, Math.min(1, (e2.clientX - r.left) / r.width)) * 360
          apply({ h: hh, s: hsv.s, v: hsv.v })
        }
        function up() { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up) }
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerup', up)
        move(ev)
      }
      var hue = 'hsl(' + Math.round(hsv.h) + ',100%,50%)'
      var hex = hsv2hex(hsv.h, hsv.s, hsv.v)
      return h(
        'div',
        {
          className: 'uis-cpop',
          style: { left: pick.x + 'px', top: pick.y + 'px' },
          onPointerDown: function (ev) { ev.stopPropagation() },
          onClick: function (ev) { ev.stopPropagation() },
        },
        h('div', {
          className: 'sv',
          onPointerDown: dragSV,
          style: { background: 'linear-gradient(to top,#000,rgba(0,0,0,0)),linear-gradient(to right,#fff,' + hue + ')' },
        }, h('i', { style: { left: hsv.s * 100 + '%', top: (1 - hsv.v) * 100 + '%' } })),
        h('div', { className: 'hue', ref: hueRef, onPointerDown: dragHue },
          h('i', { style: { left: hsv.h / 360 * 100 + '%', background: hex } })),
        h('div', { className: 'row' },
          h('div', { className: 'prev', style: { background: hex } }),
          h('input', {
            className: 'uis-hex',
            key: 'hx' + hex,
            defaultValue: hex,
            onBlur: function (ev) {
              var t = ev.target.value.trim().toLowerCase()
              if (!/^#[0-9a-f]{6}$/.test(t)) { ev.target.value = hex; return }
              var n = hex2hsv(t)
              setHsv(n)
              pick.onChange(t)
              if (props.onCommit) props.onCommit(t)
            },
            onKeyDown: function (ev) { if (ev.key === 'Enter') ev.target.blur() },
          }),
        ),
        h('div', { className: 'recent' },
          (props.recent || []).map(function (c, i) {
            return h('i', {
              key: 'r' + i,
              style: { background: c },
              onClick: function (ev) { ev.stopPropagation(); var n = hex2hsv(c); setHsv(n); pick.onChange(c) },
            })
          }),
        ),
      )
    }

    function UiStudioPanel() {
      var tabS = React.useState('comp')
      var tab = tabS[0]
      var setTab = tabS[1]
      var noticeS = React.useState('')
      var notice = noticeS[0]
      var setNotice = noticeS[1]
      var pillS = React.useState(0)
      var pill = pillS[0]
      var setPill = pillS[1]
      var docS = React.useState(function () { return readStore() || initialDoc() })
      var doc = docS[0]
      var setDoc = docS[1]
      var selS = React.useState(null)
      var multiS = React.useState([])
      var marqS = React.useState(null)
      // 进入整体（组）内部编辑：存 group 的 id；null = 没进入
      // 预览模式：只给用户看成品，不显示编辑器装饰、不响应选中/拖动
      var pwS = React.useState(function () { try { var o = JSON.parse(localStorage.getItem('dsh-ui-studio:panelw:v1') || '{}'); return { l: o.l || 240, r: o.r || 300 } } catch (e) { return { l: 240, r: 300 } } })
      var pw = pwS[0]
      var setPw = pwS[1]
      function dragPanel(side, ev) {
        var startX = ev.clientX
        var startW = side === 'l' ? pw.l : pw.r
        var active = false
        function mv(e2) {
          var d = e2.clientX - startX
          if (!active) {
            if (Math.abs(d) < 4) return
            active = true
            document.body.style.userSelect = 'none'
          }
          e2.preventDefault()
          var w = side === 'l' ? Math.round(startW + d) : Math.round(startW - d)
          w = side === 'l' ? Math.max(200, Math.min(340, w)) : Math.max(260, Math.min(440, w))
          setPw(function (p) { var n = Object.assign({}, p); n[side] = w; return n })
        }
        function up() {
          window.removeEventListener('pointermove', mv)
          window.removeEventListener('pointerup', up)
          document.body.style.userSelect = ''
          if (!active) return
          setPw(function (p) { try { localStorage.setItem('dsh-ui-studio:panelw:v1', JSON.stringify(p)) } catch (e) {} return p })
        }
        window.addEventListener('pointermove', mv)
        window.addEventListener('pointerup', up)
      }
      function resetPanel(side) {
        setPw(function (p) { var n = Object.assign({}, p); n[side] = side === 'l' ? 240 : 300; try { localStorage.setItem('dsh-ui-studio:panelw:v1', JSON.stringify(n)) } catch (e) {} return n })
      }
      var pvS = React.useState(false)
      var pvPopS = React.useState(null)
      // 点击触发动效：记录每个元素被点了几次，用来重启动画
      var playS = React.useState({})
      var playKey = playS[0]
      var setPlayKey = playS[1]
      var pv = pvS[0]
      var setPv = pvS[1]
      var pvPop = pvPopS[0]
      var setPvPop = pvPopS[1]
      var grpSelS = React.useState(null)
  var grpSel = grpSelS[0]
  var setGrpSel = grpSelS[1]
  var enterS = React.useState(null)
      var enter = enterS[0]
      var setEnter = enterS[1]
      var sel = selS[0]
      var setSel = selS[1]
      var multi = multiS[0]
      var setMulti = multiS[1]
      var marq = marqS[0]
      var setMarq = marqS[1]
      var marqRef = React.useRef(null)
      var guideS = React.useState(null)
      var guide = guideS[0]
      var setGuide = guideS[1]
      var savedS = React.useState('')
      var saved = savedS[0]
      var setSaved = savedS[1]
      var dirtyS = React.useState(false)
      var dirty = dirtyS[0]
      var setDirty = dirtyS[1]
      var playS = React.useState(true)
      var playing = playS[0]
      var setPlaying = playS[1]
      var prevS = React.useState('base')
      var preview = prevS[0]
      var setPreview = prevS[1]
      var editS = React.useState(null)
      var edit = editS[0]
      var setEdit = editS[1]
      var qS = React.useState('')
      var animQ = qS[0]
      var setAnimQ = qS[1]
      var exS = React.useState({})
      var expanded = exS[0]
      var setExpanded = exS[1]
      var expS = React.useState({ open: false, dir: '', busy: false, msg: '', done: '', total: 0, opts: { preview: true, spec: true, readme: true } })

      var rootRef = React.useRef(null)
      var wrapRef = React.useRef(null)
      var scaleRef = React.useRef(1)
      var docRef = React.useRef(doc)
      var selRef = React.useRef(sel)
      var enterRef = React.useRef(enter)
      enterRef.current = enter
      var multiRef = React.useRef(multi)
      var clipRef = React.useRef(null)
      var menuS = React.useState(null)
      var menu = menuS[0]
      var setMenu = menuS[1]
      var pickS = React.useState(null)
      var pick = pickS[0]
      var setPick = pickS[1]
      var recentS = React.useState(['#2f5fd0', '#7aa2ff', '#00aa66', '#e5533d'])
      var recent = recentS[0]
      var setRecent = recentS[1]
      var dragRef = React.useRef(null)
      var pastRef = React.useRef([])
      var futureRef = React.useRef([])
      var timer = React.useRef(null)
      var softRef = React.useRef(null)

      docRef.current = doc
      selRef.current = sel
      multiRef.current = multi

      function tip(text) {
        setNotice(text)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(function () { setNotice('') }, 2400)
      }

      function snapshot(nextDoc) {
        pastRef.current.push(JSON.stringify(docRef.current))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        setDoc(nextDoc)
        setDirty(true)
      }

      // 切画布 / 新建画布：不进撤销栈（撤销是“元素级”的，跨画布撤销会莫名其妙）
      function setDocSilent(nextDoc) {
        setDoc(nextDoc)
        setDirty(true)
      }

      function revealPageTab() {
        setTimeout(function () {
          var el = document.querySelector('.uis-pagetab.on')
          if (el && el.scrollIntoView) el.scrollIntoView({ inline: 'center', block: 'nearest' })
        }, 60)
      }

      function switchPage(id) {
        if (id === docRef.current.pageId) return
        setSel(null)
        pastRef.current.length = 0
        futureRef.current.length = 0
        setDocSilent(withPage(docRef.current, id))
        revealPageTab()
      }

      function addPage() {
        var cur = syncPages(docRef.current)
        var n = cur.pages.length + 1
        var id = 'p' + n + '-' + Math.random().toString(36).slice(2, 6)
        var page = { id: id, name: '画布 ' + n, w: WA, h: HA, els: [], bg: null, bgImg: null, fx: null }
        var next = Object.assign({}, cur, { pages: cur.pages.concat([page]) })
        setSel(null)
        setDocSilent(withPage(next, id))
        revealPageTab()
        tip('已新建「' + page.name + '」，尺寸 ' + WA + ' × ' + HA)
      }

      // AI 生成专用：把结果直接放进一块新画布。
      // 旧写法是「addPage() + 等 260ms 再追加元素」，用户在这 260ms 里切页就会把元素写进别的画布；
      // 这里一次性组好「新页 + 元素」再切页，不再有竞态。
      function genIntoNewPage(els, W, H, label, fx, bg) {
        var cur = syncPages(docRef.current)
        var list = els || []
        var n = cur.pages.length + 1
        var made = (cur.pages || []).filter(function (p) { return String((p && p.name) || '').indexOf('生成') === 0 }).length + 1
        var id = 'p' + n + '-' + Math.random().toString(36).slice(2, 6)
        var pw = cur.modal ? 900 : (Number(W) || cur.w || WA)
        var ph = cur.modal ? 640 : (Number(H) || cur.h || HA)
        var fxOk = normPageFx(fx)
        var page = { id: id, name: '生成 ' + made, w: pw, h: ph, els: list, bg: normBg(bg), bgImg: null, fx: fxOk }
        var next = Object.assign({}, cur, { pages: cur.pages.concat([page]) })
        setSel(null)
        setEnter(null)
        setMulti([])
        pastRef.current.length = 0
        futureRef.current.length = 0
        setDocSilent(withPage(next, id))
        revealPageTab()
        tip('已新建「' + page.name + '」（' + pw + ' × ' + ph + '）' + (label ? '，' + label : ''))
        return page
      }

      function addModal() {
        var cur = syncPages(docRef.current)
        var n = (cur.pages || []).filter(function (p) { return p.modal }).length + 1
        var id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4)
        var page = { id: id, name: '弹窗 ' + n, w: 360, h: 220, els: [], bg: '#ffffff', bgImg: null, fx: null, modal: true, layGroups: [] }
        var next = Object.assign({}, cur, {
          pageId: id, pageName: page.name, w: page.w, h: page.h, els: [], bg: page.bg,
          bgImg: null, fx: null, auto: null, layGroups: [], modal: true,
          pages: cur.pages.concat([page]),
        })
        setSel(null); setEnter(null); setMulti([])
        setDocSilent(next)
        setDirty(true)
        tip('已新建「' + page.name + '」，放标题 / 说明 / 按钮做一个确认框')
      }

      function backToPage() {
        var list = (syncPages(docRef.current).pages || []).filter(function (p) { return !p.modal })
        if (!list.length) return
        setSel(null); setEnter(null); setMulti([])
        setDocSilent(withPage(docRef.current, list[0].id))
      }

      function renamePage() {
        var cur = docRef.current
        askText('这块画布叫什么？', cur.pageName || '画布', function (name) {
          if (name == null) return
          var clean = String(name).trim().slice(0, 16)
          if (!clean) return
          setDocSilent(syncPages(Object.assign({}, docRef.current, { pageName: clean })))
        })
      }

      function removePage(id) {
        var cur = syncPages(docRef.current)
        if (cur.pages.length <= 1) { tip('至少留一块画布'); return }
        var left = cur.pages.filter(function (p) { return p.id !== id })
        var nextId = cur.pageId === id ? left[0].id : cur.pageId
        // 先把当前页内容写回、再切到留下的那页（withPage 内部会再 sync 一次，所以最后再剔除被删页）
        var switched = withPage(cur, nextId)
        pastRef.current.push(JSON.stringify(docRef.current))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        setSel(null); setEnter(null); setMulti([])
        setDocSilent(Object.assign({}, switched, {
          pages: (switched.pages || []).filter(function (p) { return p.id !== id }),
        }))
        tip('已删除这块画布（Ctrl+Z 可退回）')
      }

      function rawPatch(id, patch) {
        setDoc(function (prev) {
          return Object.assign({}, prev, {
            els: prev.els.map(function (e) { return e.id === id ? Object.assign({}, e, patch) : e }),
          })
        })
        setDirty(true)
      }

      function patchEl(id, patch) {
        pastRef.current.push(JSON.stringify(docRef.current))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        rawPatch(id, patch)
      }

      // —— 折线多边形：顶点增删/重置（拖动在 beginVertex / onMove 里） ——
      function elById(id) {
        var hit = null
        docRef.current.els.forEach(function (e) { if (e.id === id) hit = e })
        return hit
      }

      function setPolyPts(id, pts, note) {
        var el = elById(id)
        if (!el) return
        patchEl(id, { props: Object.assign({}, el.props || {}, { shape: 'poly', pts: pts }) })
        if (note) tip(note)
      }

      function addPolyPoint(id) {
        var el = elById(id || selRef.current)
        if (!el) return
        var pts = polyPoints(el).map(function (pt) { return [pt[0], pt[1]] })
        // 插在最长边的中点，避免新点和已有顶点挤在一起
        var bi = 0
        var bl = -1
        for (var i = 0; i < pts.length; i++) {
          var a = pts[i]
          var b = pts[(i + 1) % pts.length]
          var len = Math.hypot(b[0] - a[0], b[1] - a[1])
          if (len > bl) { bl = len; bi = i }
        }
        var p1 = pts[bi]
        var p2 = pts[(bi + 1) % pts.length]
        pts.splice(bi + 1, 0, [
          Math.round((p1[0] + p2[0]) / 2 * 10) / 10,
          Math.round((p1[1] + p2[1]) / 2 * 10) / 10,
        ])
        setPolyPts(el.id, pts, '已加 1 个顶点（共 ' + pts.length + ' 个），拖圆点可继续调整')
      }

      function resetPolyPoints(id) {
        var el = elById(id || selRef.current)
        if (!el) return
        var props = Object.assign({}, el.props || {}, { shape: 'poly' })
        delete props.pts
        patchEl(el.id, { props: props })
        tip('已变回规则多边形（' + (props.sides || 6) + ' 边）')
      }

      function delPolyPoint(id, index) {
        var el = elById(id)
        if (!el) return
        var pts = polyPoints(el).map(function (pt) { return [pt[0], pt[1]] })
        if (pts.length <= 3) { tip('折线多边形至少保留 3 个顶点'); return }
        pts.splice(index, 1)
        setPolyPts(el.id, pts, '已删除 1 个顶点（共 ' + pts.length + ' 个）')
      }

      function beginVertex(event, index) {
        if (event.button != null && event.button !== 0) return
        event.preventDefault()
        event.stopPropagation()
        var el = elById(selRef.current)
        if (!el) return
        var cv = event.currentTarget.closest ? event.currentTarget.closest('.uis-canvas') : null
        if (!cv) return
        var r = cv.getBoundingClientRect()
        var docNow = docRef.current || {}
        var sc = (docNow.w ? r.width / docNow.w : 1) || 1
        dragRef.current = {
          mode: 'vertex',
          id: el.id,
          index: index,
          origin: JSON.stringify(docNow),
          pushed: false,
          rect: { left: r.left + (el.x || 0) * sc, top: r.top + (el.y || 0) * sc, w: Math.max(1, (el.w || 1) * sc), h: Math.max(1, (el.h || 1) * sc) },
          pts: polyPoints(el).map(function (pt) { return [pt[0], pt[1]] }),
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
      }

      // 自动保存（防抖 600ms）
      React.useEffect(function () {
        if (!dirty) return undefined
        var t = setTimeout(function () {
          try {
            localStorage.setItem(STORE_KEY, JSON.stringify(docRef.current))
            var d = new Date()
            setSaved(('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2))
            setDirty(false)
          } catch (error) {
            tip('保存失败：浏览器存储不可用')
          }
        }, 600)
        return function () { clearTimeout(t) }
      }, [doc, dirty])

      // 缩放自适应
      React.useEffect(function () {
        var box = wrapRef.current
        if (!box || typeof ResizeObserver !== 'function') return undefined
        var ro = new ResizeObserver(function () {
          if (zoomRef.current != null) return
          var w = box.clientWidth - 56
          var hh = box.clientHeight - 56
          var next = Math.min(w / WA, hh / HA, 1)
          if (next > 0.2) {
            var rounded = Math.round(next * 100) / 100
            scaleRef.current = rounded
            box.parentElement && box.parentElement.setAttribute('data-scale', String(rounded))
            setScaleValue(rounded)
          }
        })
        ro.observe(box)
        return function () { ro.disconnect() }
      }, [])
      var panV = React.useState({ x: 0, y: 0 })
      var pan = panV[0]
      var setPan = panV[1]
      var panRef = React.useRef({ x: 0, y: 0 })
      panRef.current = pan
      var zoomV = React.useState(null)
      var zoom = zoomV[0]
      var setZoom = zoomV[1]
      var zoomRef = React.useRef(null)
      zoomRef.current = zoom
      React.useEffect(function () {
        if (zoom == null) {
          var b = wrapRef.current
          if (b) {
            var w = b.clientWidth - 56
            var hh = b.clientHeight - 56
            var n = Math.min(w / WA, hh / HA, 1)
            if (n > 0.2) { scaleRef.current = Math.round(n * 100) / 100; setScaleValue(scaleRef.current) }
          }
          return
        }
        scaleRef.current = zoom
        setScaleValue(zoom)
      }, [zoom])
      React.useEffect(function () {
        var box = wrapRef.current
        if (!box) return undefined
        var onWheel = function (ev) {
          if (!ev.altKey) return
          ev.preventDefault()
          var base = scaleRef.current || 1
          var next = Math.min(3, Math.max(0.2, base * (ev.deltaY < 0 ? 1.08 : 1 / 1.08)))
          next = Math.round(next * 100) / 100
          if (next === base) return
          var boxEl = box.querySelector('.uis-canvasbox')
          if (boxEl) {
            var r = boxEl.getBoundingClientRect()
            var k = 1 - next / base
            setPan({
              x: panRef.current.x + (ev.clientX - r.left) * k,
              y: panRef.current.y + (ev.clientY - r.top) * k,
            })
          }
          setZoom(next)
        }
        box.addEventListener('wheel', onWheel, { passive: false })
        var spaceDown = false
        var drag = null
        var isField = function (t) {
          var n = t && t.tagName ? String(t.tagName).toLowerCase() : ''
          return n === 'input' || n === 'textarea' || (t && t.isContentEditable)
        }
        var onKeyDown = function (ev) {
          if (ev.code === 'Space' && !isField(ev.target)) { spaceDown = true; box.classList.add('space-pan') }
        }
        var onKeyUp = function (ev) {
          if (ev.code === 'Space') { spaceDown = false; if (!pan) box.classList.remove('space-pan') }
        }
        var onDown = function (ev) {
          var mid = ev.button === 1
          if (!(spaceDown || mid)) return
          if (!spaceDown && ev.target && ev.target.closest && ev.target.closest('.uis-el')) return
          ev.preventDefault()
          drag = { x: ev.clientX, y: ev.clientY, ox: panRef.current.x, oy: panRef.current.y }
          box.classList.add('space-pan')
        }
        var onMove = function (ev) {
          if (!drag) return
          setPan({ x: drag.ox + (ev.clientX - drag.x), y: drag.oy + (ev.clientY - drag.y) })
        }
        var onUp = function () {
          if (!drag) return
          drag = null
          if (!spaceDown) box.classList.remove('space-pan')
        }
        var onDbl = function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest('.uis-el')) return
          setZoom(null)
          setPan({ x: 0, y: 0 })
        }
        box.addEventListener('dblclick', onDbl)
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)
        box.addEventListener('pointerdown', onDown)
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        return function () {
          box.removeEventListener('wheel', onWheel)
          window.removeEventListener('keydown', onKeyDown)
          window.removeEventListener('keyup', onKeyUp)
          box.removeEventListener('pointerdown', onDown)
          box.removeEventListener('dblclick', onDbl)
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
        }
      }, [])
      var scaleV = React.useState(0.78)
      var scale = scaleV[0]
      var setScaleValue = scaleV[1]

      function selEl() {
        if (!sel) return null
        for (var i = 0; i < doc.els.length; i++) if (doc.els[i].id === sel) return doc.els[i]
        // 选中的是整体里的成员：合成一个绝对坐标的临时元素，供选箱/右栏/手势统一使用
        var hit = findKid(sel)
        if (hit) {
          var k = hit.kid
          return Object.assign({}, k, {
            x: hit.group.x + k.x,
            y: hit.group.y + k.y,
            isKid: true,
            groupId: hit.group.id,
          })
        }
        return null
      }

      // 在整体的 kids 里找成员，返回 { group, kid, index }
      function findKid(id) {
        if (!id) return null
        var els = (docRef.current && docRef.current.els) || []
        for (var i = 0; i < els.length; i++) {
          var e = els[i]
          if (e.kind === 'group' && e.props && e.props.kids) {
            for (var j = 0; j < e.props.kids.length; j++) {
              if (e.props.kids[j].id === id) return { group: e, kid: e.props.kids[j], index: j }
            }
          }
        }
        return null
      }

      // 改整体里的成员（坐标是相对整体左上角的）
      function rawPatchKid(groupId, kidId, patch) {
        setDoc(function (prev) {
          return Object.assign({}, prev, {
            els: prev.els.map(function (e) {
              if (e.id !== groupId || e.kind !== 'group' || !e.props || !e.props.kids) return e
              return Object.assign({}, e, {
                props: Object.assign({}, e.props, {
                  kids: e.props.kids.map(function (k) { return k.id === kidId ? Object.assign({}, k, patch) : k }),
                }),
              })
            }),
          })
        })
        setDirty(true)
      }

      // 框选：在空白处按下拖出矩形，选中与矩形相交的元素（Shift 追加）
      function onMarqMove(event) {
        var m = marqRef.current
        if (!m) return
        var sc = scaleRef.current || 1
        var x = (event.clientX - m.rect.left) / sc
        var y = (event.clientY - m.rect.top) / sc
        var box = {
          x: Math.round(Math.min(m.x, x)),
          y: Math.round(Math.min(m.y, y)),
          w: Math.round(Math.abs(x - m.x)),
          h: Math.round(Math.abs(y - m.y)),
        }
        m.box = box
        if (box.w > 2 || box.h > 2) m.moved = true
        setMarq(box)
        // 拖动过程中实时高亮命中的元素，松手前就能看出会选中谁
        var hits = []
        docRef.current.els.forEach(function (e) {
          if (e.x < box.x + box.w && e.x + e.w > box.x && e.y < box.y + box.h && e.y + e.h > box.y) hits.push(e.id)
        })
        setMulti(m.shift ? m.baseMulti.concat(hits).filter(function (v, i, a) { return a.indexOf(v) === i }) : hits)
      }

      function onMarqUp() {
        var m = marqRef.current
        marqRef.current = null
        setMarq(null)
        window.removeEventListener('pointermove', onMarqMove)
        window.removeEventListener('pointerup', onMarqUp)
        if (!m || !m.moved || !m.box) return
        var b = m.box
        var hits = []
        docRef.current.els.forEach(function (e) {
          if (e.x < b.x + b.w && e.x + e.w > b.x && e.y < b.y + b.h && e.y + e.h > b.y) hits.push(e.id)
        })
        if (!hits.length) return
        var next = m.shift ? (m.baseMulti || []).concat(hits) : hits
        var seen = {}
        next = next.filter(function (x) {
          if (seen[x]) return false
          seen[x] = 1
          return true
        })
        setMulti(next)
        setSel(next[next.length - 1])
        tip('框选了 ' + next.length + ' 个元素' + (next.length > 1 ? '，可绑定成一个整体' : ''))
      }

      function startMarquee(event) {
        if (pv) return
        var wrap = event.currentTarget
        var cvEl = wrap && wrap.querySelector ? wrap.querySelector('.uis-canvas') : null
        if (!cvEl) return
        var t = event.target
        if (t && t.closest && (t.closest('.uis-el') || t.closest('.uis-edit') || t.closest('.uis-ctag') || t.closest('.uis-marq'))) return
        if (event.button != null && event.button !== 0) return
        var r = cvEl.getBoundingClientRect()
        var sc = scaleRef.current || 1
        marqRef.current = {
          x: (event.clientX - r.left) / sc,
          y: (event.clientY - r.top) / sc,
          rect: r,
          shift: !!event.shiftKey,
          baseMulti: multi.slice(),
          moved: false,
          box: null,
        }
        if (!event.shiftKey) {
          setSel(null)
          setMulti([])
        }
        window.addEventListener('pointermove', onMarqMove)
        window.addEventListener('pointerup', onMarqUp)
      }

      function beginGesture(event, mode, dir) {
        if (event.button != null && event.button !== 0) return
        var target = event.currentTarget
        var id = target.getAttribute('data-el') || (selRef.current || '')
        if (!id) return
        var current = null
        for (var i = 0; i < docRef.current.els.length; i++) {
          if (docRef.current.els[i].id === id) current = docRef.current.els[i]
        }
        // 整体内部成员：允许单独选中、单独拖动/缩放（坐标相对整体）
        if (!current) {
          var kh = findKid(id)
          if (!kh) return
          setSel(id)
          setMulti([])
          dragRef.current = {
            mode: mode || 'move',
            dir: dir || '',
            id: id,
            sx: event.clientX,
            sy: event.clientY,
            box: { x: kh.kid.x, y: kh.kid.y, w: kh.kid.w, h: kh.kid.h },
            origin: JSON.stringify(docRef.current),
            pushed: false,
            kid: { gid: kh.group.id, gw: kh.group.w, gh: kh.group.h },
          }
          event.preventDefault()
          event.stopPropagation()
          try { if (event.currentTarget && event.pointerId != null) event.currentTarget.setPointerCapture(event.pointerId) } catch (errCap) {}
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
          return
        }
        if (!current) return
        setSel(id)
        if ((multiRef.current || []).indexOf(id) < 0) setMulti([])
        // 多选整体拖动：抓的是选中集合里的任意一个 → 整组一起动
        var mIds = null
        var mUnion = null
        var mBoxes = null
        var ml = multiRef.current || []
        if (mode !== 'resize' && ml.length > 1 && ml.indexOf(id) >= 0) {
          mIds = ml.slice()
          var mem = docRef.current.els.filter(function (e) { return mIds.indexOf(e.id) >= 0 })
          if (mem.length > 1) {
            mUnion = boundsOf(mem)
            mBoxes = mem.map(function (e) { return { id: e.id, x: e.x, y: e.y } })
          } else {
            mIds = null
          }
        }
        dragRef.current = {
          mode: mode || 'move',
          dir: dir || '',
          id: id,
          sx: event.clientX,
          sy: event.clientY,
          box: { x: current.x, y: current.y, w: current.w, h: current.h },
          origin: JSON.stringify(docRef.current),
          pushed: false,
          multiIds: mIds,
          union: mUnion,
          multiBoxes: mBoxes,
          kids: current.kind === 'group' && current.props && current.props.kids ? JSON.parse(JSON.stringify(current.props.kids)) : null,
        }
        event.preventDefault()
        event.stopPropagation()
        try { if (event.currentTarget && event.pointerId != null) event.currentTarget.setPointerCapture(event.pointerId) } catch (errCap) {}
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
      }

      function onMove(event) {
        var g = dragRef.current
        if (!g) return
        if (g.mode === 'vertex') {
          if (!g.pushed) {
            pastRef.current.push(g.origin)
            if (pastRef.current.length > 50) pastRef.current.shift()
            futureRef.current.length = 0
            g.pushed = true
          }
          var vx = ((event.clientX - g.rect.left) / (g.rect.w || 1)) * 100
          var vy = ((event.clientY - g.rect.top) / (g.rect.h || 1)) * 100
          vx = Math.round(Math.max(0, Math.min(100, vx)) * 10) / 10
          vy = Math.round(Math.max(0, Math.min(100, vy)) * 10) / 10
          var vArr = g.pts.map(function (pt, i) { return i === g.index ? [vx, vy] : [pt[0], pt[1]] })
          setDoc(function (prev) {
            return Object.assign({}, prev, {
              els: prev.els.map(function (e) {
                return e.id === g.id
                  ? Object.assign({}, e, { props: Object.assign({}, e.props || {}, { shape: 'poly', pts: vArr }) })
                  : e
              }),
            })
          })
          setDirty(true)
          return
        }
        if (!g.pushed) {
          pastRef.current.push(g.origin)
          if (pastRef.current.length > 50) pastRef.current.shift()
          futureRef.current.length = 0
          g.pushed = true
        }
        var sc = scaleRef.current || 1
        var dx = (event.clientX - g.sx) / sc
        var dy = (event.clientY - g.sy) / sc
        var d = docRef.current
        // 整体内部成员：只在整体框内移动/缩放
        if (g.kid) {
          var kb = Object.assign({}, g.box)
          if (g.mode === 'move') {
            kb.x = Math.round(g.box.x + dx)
            kb.y = Math.round(g.box.y + dy)
          } else {
            var kdir = g.dir
            if (kdir.indexOf('e') >= 0) kb.w = Math.max(8, Math.round(g.box.w + dx))
            if (kdir.indexOf('s') >= 0) kb.h = Math.max(8, Math.round(g.box.h + dy))
            if (kdir.indexOf('w') >= 0) {
              var knw = Math.max(8, Math.round(g.box.w - dx))
              kb.x = g.box.x + (g.box.w - knw)
              kb.w = knw
            }
            if (kdir.indexOf('n') >= 0) {
              var knh = Math.max(8, Math.round(g.box.h - dy))
              kb.y = g.box.y + (g.box.h - knh)
              kb.h = knh
            }
          }
          g.wantX = kb.x
          g.wantY = kb.y
          var kOut = 24
          g.out = !!(kb.x < -kOut || kb.y < -kOut || (kb.x + kb.w) > (g.kid.gw + kOut) || (kb.y + kb.h) > (g.kid.gh + kOut))
          kb.x = Math.min(Math.max(0, kb.x), Math.max(0, g.kid.gw - kb.w))
          kb.y = Math.min(Math.max(0, kb.y), Math.max(0, g.kid.gh - kb.h))
          kb.w = Math.min(kb.w, g.kid.gw)
          kb.h = Math.min(kb.h, g.kid.gh)
          rawPatchKid(g.kid.gid, g.id, { x: kb.x, y: kb.y, w: kb.w, h: kb.h })
          setGuide({ v: null, hz: null })
          return
        }
        // 多选整体拖动：以选中集合的外框移动，成员各自按同一 delta 平移
        if (g.multiIds && g.union) {
          var u = g.union
          var nx = Math.round(u.x + dx)
          var ny = Math.round(u.y + dy)
          nx = Math.min(Math.max(0, nx), Math.max(0, d.w - u.w))
          ny = Math.min(Math.max(0, ny), Math.max(0, d.h - u.h))
          var mdx = nx - u.x
          var mdy = ny - u.y
          var mapBox = {}
          g.multiBoxes.forEach(function (b) { mapBox[b.id] = b })
          setDoc(function (prev) {
            return Object.assign({}, prev, {
              els: prev.els.map(function (e) {
                var b = mapBox[e.id]
                if (!b) return e
                return Object.assign({}, e, { x: b.x + mdx, y: b.y + mdy })
              }),
            })
          })
          setDirty(true)
          return
        }
        var others = d.els.filter(function (e) { return e.id !== g.id })
        var box = Object.assign({}, g.box)
        if (g.mode === 'move') {
          box.x = Math.round(g.box.x + dx)
          box.y = Math.round(g.box.y + dy)
          if (event.altKey) {
            setGuide(null) // 按住 Alt 拖动 = 临时关闭吸附，避免元素被拉走
          } else {
            var snapX = snapValues(box.x, box.w, d.w, others, 'x')
            var snapY = snapValues(box.y, box.h, d.h, others, 'y')
            if (snapX.value != null) box.x = snapX.value
            if (snapY.value != null) box.y = snapY.value
            setGuide({ v: snapX.line, hz: snapY.line })
          }
        } else {
          var dir = g.dir
          if (dir.indexOf('e') >= 0) box.w = Math.max(8, Math.round(g.box.w + dx))
          if (dir.indexOf('s') >= 0) box.h = Math.max(8, Math.round(g.box.h + dy))
          if (dir.indexOf('w') >= 0) {
            var nw = Math.max(8, Math.round(g.box.w - dx))
            box.x = g.box.x + (g.box.w - nw)
            box.w = nw
          }
          if (dir.indexOf('n') >= 0) {
            var nh = Math.max(8, Math.round(g.box.h - dy))
            box.y = g.box.y + (g.box.h - nh)
            box.h = nh
          }
          if (event.altKey) {
            setGuide(null)
          } else {
            var sx2 = snapValues(box.x, box.w, d.w, others, 'x')
            var sy2 = snapValues(box.y, box.h, d.h, others, 'y')
            if (g.dir.indexOf('e') < 0 && sx2.value != null) box.x = sx2.value
            if (g.dir.indexOf('s') < 0 && sy2.value != null) box.y = sy2.value
            setGuide({ v: sx2.line, hz: sy2.line })
          }
        }
        if (g.mode === 'move') {
          box.x = Math.min(Math.max(0, box.x), Math.max(0, d.w - box.w))
          box.y = Math.min(Math.max(0, box.y), Math.max(0, d.h - box.h))
        } else {
          box.x = Math.max(0, Math.min(box.x, d.w - 8))
          box.y = Math.max(0, Math.min(box.y, d.h - 8))
          box.w = Math.max(8, Math.min(box.w, d.w - box.x))
          box.h = Math.max(8, Math.min(box.h, d.h - box.y))
        }
        setDoc(function (prev) {
          var cur = null
          prev.els.forEach(function (e) { if (e.id === g.id) cur = e })
          var dxm = cur ? box.x - cur.x : 0
          var dym = cur ? box.y - cur.y : 0
          var isBox = !!(cur && cur.kind === 'container')
          return Object.assign({}, prev, {
            els: prev.els.map(function (e) {
              if (e.id === g.id) {
                var out = Object.assign({}, e, { x: box.x, y: box.y, w: box.w, h: box.h })
                // 整体缩放：成员按比例跟着变（始终以按下时的成员尺寸为基准，避免逐帧累积误差）
                if (e.kind === 'group' && g.mode !== 'move' && g.kids && g.box.w && g.box.h) {
                  var rx = box.w / g.box.w
                  var ry = box.h / g.box.h
                  out.props = Object.assign({}, e.props, {
                    kids: g.kids.map(function (k) {
                      return Object.assign({}, k, {
                        x: Math.round(k.x * rx),
                        y: Math.round(k.y * ry),
                        w: Math.max(4, Math.round(k.w * rx)),
                        h: Math.max(4, Math.round(k.h * ry)),
                      })
                    }),
                  })
                }
                return out
              }
              if (isBox && e.parent === g.id) return Object.assign({}, e, { x: e.x + dxm, y: e.y + dym })
              return e
            }),
          })
        })
        setDirty(true)
      }

      function onUp() {
        var g = dragRef.current
        dragRef.current = null
        setGuide(null)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        if (!g || !g.pushed) return
        if (g.mode === 'vertex') {
          setDirty(true)
          tip('已调整折线多边形的顶点（Ctrl+Z 可退回）')
          return
        }
        if (g.kid) {
          if (g.out) {
            var dc = docRef.current
            var gi = -1
            var gEl = null
            for (var di = 0; di < dc.els.length; di++) {
              if (dc.els[di].id === g.kid.gid) { gi = di; gEl = dc.els[di]; break }
            }
            if (gEl && dc.els[gi].props && dc.els[gi].props.kids) {
              var gx = gEl.x || 0, gy = gEl.y || 0
              var kidList = (dc.els[gi].props.kids || []).slice()
              var kidIndex = -1
              for (var ki = 0; ki < kidList.length; ki++) if (kidList[ki].id === g.id) { kidIndex = ki; break }
              if (kidIndex >= 0) {
                var moved = Object.assign({}, kidList[kidIndex])
                moved.x = Math.min(Math.max(0, Math.round(gx + (g.wantX || 0))), Math.max(0, dc.w - (moved.w || 40)))
                moved.y = Math.min(Math.max(0, Math.round(gy + (g.wantY || 0))), Math.max(0, dc.h - (moved.h || 40)))
                kidList.splice(kidIndex, 1)
                var nextEls = dc.els.map(function (e, ii) {
                  return ii === gi ? Object.assign({}, e, { props: Object.assign({}, e.props, { kids: kidList }) }) : e
                }).concat([moved])
                pushPast(dc)
                setDoc(prev => Object.assign({}, prev, { els: nextEls }))
                setSel(moved.id); setEnter(null)
                setDirty(true)
                tip('已把成员移出整体，成为独立元素（Ctrl+Z 可退回）')
                return
              }
            }
          }
          setDirty(true)
          tip('已移动整体里的成员（Ctrl+Z 可退回）')
          return
        }
        if (g.multiIds) {
          setDirty(true)
          tip('一起移动了 ' + g.multiIds.length + ' 个元素（一次撤销可回原位）')
          return
        }
        var d = docRef.current
        var moved = null
        d.els.forEach(function (e) { if (e.id === g.id) moved = e })
        if (!moved) return
        if (moved.kind === 'group') {
          setDirty(true)
          return
        }
        if (moved.kind === 'container') {
          var laid = layoutIn(d.els, moved.id)
          setDoc(Object.assign({}, d, { els: laid }))
          return
        }
        if (g.mode !== 'move') return
        // 拖到容器上方不再自动「收养」：避免元素被容器排版规则拉走（用户反馈的形状乱跑）。
        // 想放进容器请在「图层」里把元素拖到容器行上，或用容器自己的排版按钮。
        var wasIn = moved.parent || null
        if (wasIn) {
          var nextL = d.els.map(function (e) {
            return e.id === moved.id ? Object.assign({}, e, { parent: null }) : e
          })
          nextL = layoutIn(nextL, wasIn)
          setDoc(Object.assign({}, d, { els: nextL }))
        } else {
          setDoc(Object.assign({}, d, {}))
        }
        setDirty(true)
        if (host && wasIn !== host.id) tip('已收入容器「' + (host.name || '容器') + '」，按容器排版排列')
        else if (!host && wasIn) tip('已移出容器，恢复自由摆放')
      }

      // 吸附：元素边/中心、画布边/中线；阈值 6px（画布坐标）
      function snapValues(pos, size, total, others, axis) {
        var TH = 6
        var candidates = []
        function add(target, kind) { candidates.push({ at: Math.round(target), kind: kind }) }
        add(0, 'start')
        add(Math.round(total / 2), 'center')
        add(Math.round(total - size), 'end')
        others.forEach(function (o) {
          var p = axis === 'x' ? o.x : o.y
          var s = axis === 'x' ? o.w : o.h
          add(p, 'elem')
          add(p + s, 'elem')
        })
        var best = null
        candidates.forEach(function (c) {
          if (Math.abs(c.at - pos) <= TH && (!best || Math.abs(c.at - pos) < Math.abs(best.at - pos))) best = c
        })
        if (!best) return { value: null, line: null }
        var line
        if (best.kind === 'center') line = best.at
        else if (best.at === 0) line = 0
        else if (best.at === Math.round(total - size)) line = total
        else line = best.at
        return { value: best.at, line: line }
      }

      // 删除 / 方向键 / 撤销
      React.useEffect(function () {
        function onKey(event) {
          var root = rootRef.current
          if (!root || root.offsetParent === null) return
          var t = event.target
          if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
          var meta = event.ctrlKey || event.metaKey
          if (meta && event.key.toLowerCase() === 'z') {
            event.preventDefault()
            if (event.shiftKey) redo()
            else undo()
            return
          }
          if (meta && event.key.toLowerCase() === 'y') {
            event.preventDefault()
            redo()
            return
          }
          if (meta && (event.key === ']' || event.key === '[')) {
            event.preventDefault()
            if (event.shiftKey) orderSelected(event.key === ']')
            else stepLayer(event.key === ']' ? 1 : -1)
            return
          }
          if (meta && event.key.toLowerCase() === 'c') { event.preventDefault(); copySelected(); return }
          if (meta && event.key.toLowerCase() === 'x') { event.preventDefault(); cutSelected(); return }
          if (meta && event.key.toLowerCase() === 'v') { event.preventDefault(); pasteClip(); return }
          if (meta && event.key.toLowerCase() === 'j') { event.preventDefault(); if (copySelected(true)) pasteClip(); return }
          if (meta && event.key.toLowerCase() === 'a') {
            event.preventDefault()
            setMulti(docRef.current.els.map(function (e) { return e.id }))
            setSel(null)
            tip('已全选 ' + docRef.current.els.length + ' 个元素')
            return
          }
          if (meta && event.key.toLowerCase() === 'd') { event.preventDefault(); setSel(null); setMulti([]); return }
          if (meta && event.key.toLowerCase() === 'g') {
            event.preventDefault()
            if (event.shiftKey) { if (selRef.current) unbindGroup(selRef.current) }
            else bindSelection()
            return
          }
          if (event.key === 'Escape') {
            if (pick) { setPick(null); return }
          if (exp && exp.open) { setExp(function (p) { return Object.assign({}, p, { open: false }) }); return }
          if (pvPop) { closeExpand(); return }
            if (pv) { togglePv(); return }
            setMenu(null)
            setMulti([])
            // 在整体内部时，Esc 先退出内部编辑，回到选中整体
            if (enterRef.current) {
              var gid0 = enterRef.current
              setEnter(null)
              setSel(gid0)
            }
            return
          }
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault()
            var sid0 = selRef.current
            if (sid0) openMenuAt(sid0)
            return
          }
          if (!selRef.current) return
          if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            removeSelected()
            return
          }
          var step = event.shiftKey ? 10 : 1
          var map = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
          var delta = map[event.key]
          if (delta) {
            event.preventDefault()
            var id = selRef.current
            var current = null
            docRef.current.els.forEach(function (e) { if (e.id === id) current = e })
            if (!current) return
            rawPatch(id, {
              x: Math.min(Math.max(0, current.x + delta[0]), Math.max(0, docRef.current.w - current.w)),
              y: Math.min(Math.max(0, current.y + delta[1]), Math.max(0, docRef.current.h - current.h)),
            })
          }
        }
        window.addEventListener('keydown', onKey)
        return function () { window.removeEventListener('keydown', onKey) }
      })

      function undo() {
        if (!pastRef.current.length) { tip('没有可撤销的操作了'); return }
        var prev = pastRef.current.pop()
        futureRef.current.push(JSON.stringify(docRef.current))
        setDoc(JSON.parse(prev))
        setDirty(true)
      }

      function redo() {
        if (!futureRef.current.length) { tip('没有可重做的操作了'); return }
        var next = futureRef.current.pop()
        pastRef.current.push(JSON.stringify(docRef.current))
        setDoc(JSON.parse(next))
        setDirty(true)
      }

      // 层级上下移一层（Ctrl+] 上移 / Ctrl+[ 下移）
      function stepLayer(delta) {
        var id = selRef.current
        if (!id) { tip('先选中一个元素'); return }
        var d = docRef.current
        var idx = -1
        d.els.forEach(function (e, i) { if (e.id === id) idx = i })
        if (idx < 0) { tip('整体内部元素不能单独调层级'); return }
        if (d.els[idx].kind === 'group') { tip('整体不能调层级（先解绑）'); return }
        var to = Math.min(d.els.length - 1, Math.max(0, idx + delta))
        if (to === idx) { tip(delta > 0 ? '已经在最上层' : '已经在最下层'); return }
        pastRef.current.push(JSON.stringify(d))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        var arr = d.els.slice()
        var item = arr.splice(idx, 1)[0]
        arr.splice(to, 0, item)
        setDoc(Object.assign({}, d, { els: arr }))
        setDirty(true)
        tip(delta > 0 ? '上移一层' : '下移一层')
      }

      // 多选：Shift+点击加入/移出；绑定后变成一个整体元素
      function toggleMulti(id) {
        setMulti(function (list) {
          var i = list.indexOf(id)
          var next = i >= 0 ? list.filter(function (x) { return x !== id }) : list.concat([id])
          return next
        })
        setSel(id)
      }

      // Shift+点击 = 加入多选（只加不减）；Ctrl/Cmd+点击 = 从多选里移除
      function addToMulti(id) {
        setMulti(function (list) {
          var next = list.slice()
          var cur = selRef.current
          if (cur && cur !== id && next.indexOf(cur) < 0) next.push(cur)
          if (next.indexOf(id) < 0) next.push(id)
          return next
        })
        setSel(id)
      }
      function removeFromMulti(id) {
        setMulti(function (list) { return list.filter(function (x) { return x !== id }) })
        setSel(function (cur) { return cur === id ? null : cur })
      }

      function pushPast(d) {
        pastRef.current.push(JSON.stringify(d))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
      }

      function saveAsCat() {
    var cur = docRef.current
    var id = selRef.current
    var g = null
    ;(cur.els || []).forEach(function (e) { if (e.id === id) g = e })
    if (!g || g.kind !== 'group') { tip('先按住 Shift 选中多个元素，点「绑定成一个整体」，再存为类目'); return }
    askText('给这个整体起个名字（如「顶部导航 + 搜索」）', '类目 ' + ((cur.cats || []).length + 1), function (name) {
      var clean = String(name || '').trim().slice(0, 20)
      if (!clean) return
      var item = {
        id: 'ct' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
        name: clean,
        w: g.w,
        h: g.h,
        el: JSON.parse(JSON.stringify(g)),
      }
      setDocSilent(Object.assign({}, cur, { cats: (cur.cats || []).concat([item]) }))
      setDirty(true)
      tip('已存为类目「' + clean + '」：' + ((g.props && g.props.kids) || []).length + ' 个零件')
    })
  }

      function putCat(id) {
    var cur = docRef.current
    var it = null
    ;(cur.cats || []).forEach(function (x) { if (x.id === id) it = x })
    if (!it) return
    var base = JSON.parse(JSON.stringify(it.el))
    base.id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4)
    base.x = 24
    base.y = 24
    ;((base.props && base.props.kids) || []).forEach(function (k) {
      k.id = 'k' + Math.random().toString(36).slice(2, 8)
      k.parent = null
    })
    setDoc(Object.assign({}, cur, { els: (cur.els || []).concat([base]) }))
    setSel(base.id)
    setDirty(true)
    tip('已放入类目「' + it.name + '」，可整体拖动')
  }

      // 页签溢出：只在内容超出时出现的细滚动条（挂在顶栏上，不参与页签条的滚动尺寸）
      React.useEffect(function () {
        var host = null
        var bar = null
        var track = null
        var thumb = null
        var ro = null
        var mo = null

        function pickHost() {
          var all = document.querySelectorAll('.uis-pages')
          var best = null
          for (var i = 0; i < all.length; i++) {
            var r = all[i].getBoundingClientRect()
            if (r.width > 40 && r.height > 0) best = all[i]
          }
          return best
        }

        function ensure() {
          host = pickHost()
          if (!host) return false
          bar = host.closest('.uis-top')
          if (!bar) return false
          if (!track) {
            track = document.createElement('div')
            track.className = 'uis-ptrack'
            thumb = document.createElement('div')
            thumb.className = 'uis-pthumb'
            track.appendChild(thumb)
            bar.appendChild(track)
            thumb.addEventListener('mousedown', function (e) {
              e.preventDefault()
              e.stopPropagation()
              var startX = e.clientX
              var startLeft = host.scrollLeft
              var cw = host.clientWidth
              var maxScroll = Math.max(1, host.scrollWidth - cw)
              track.classList.add('drag')
              function mv(ev2) {
                var dx = ev2.clientX - startX
                host.scrollLeft = startLeft + (dx / Math.max(1, cw - thumb.offsetWidth)) * maxScroll
              }
              function up() {
                track.classList.remove('drag')
                document.removeEventListener('mousemove', mv)
                document.removeEventListener('mouseup', up)
              }
              document.addEventListener('mousemove', mv)
              document.addEventListener('mouseup', up)
            })
            ro = new ResizeObserver(sync)
            mo = new MutationObserver(sync)
          }
          if (!track.isConnected) bar.appendChild(track)
          ro.disconnect(); ro.observe(host); ro.observe(bar)
          mo.disconnect(); mo.observe(host, { childList: true, subtree: true })
          host.addEventListener('scroll', sync, { passive: true })
          return true
        }

        function sync() {
          if (!track) return
          if (!host || !host.isConnected) { if (!ensure()) return }
          var cw = host.clientWidth
          var sw = host.scrollWidth
          var ovf = sw > cw + 1
          var adds = host.querySelectorAll('.uis-pagetab.add')
          for (var ai = 0; ai < adds.length; ai++) {
            var ab = adds[ai]
            var off = 0
            for (var aj = ai + 1; aj < adds.length; aj++) off += adds[aj].offsetWidth + 6
            ab.style.position = 'sticky'
            ab.style.zIndex = '3'
            ab.style.background = '#171b23'
            ab.style.right = off + 'px'
            ab.style.boxShadow = '-6px 0 8px -6px #171b23'
          }
          track.className = 'uis-ptrack' + (ovf ? ' on' : '') + (track.classList.contains('drag') ? ' drag' : '')
          if (!ovf) {
            thumb.style.width = '0px'
            return
          }
          var hr = host.getBoundingClientRect()
          var br = bar.getBoundingClientRect()
          track.style.left = Math.round(hr.left - br.left) + 'px'
          track.style.width = Math.round(cw) + 'px'
          var tw = Math.max(20, Math.round((cw / sw) * cw))
          var maxLeft = Math.max(0, cw - tw)
          var left = ((host.scrollLeft || 0) / Math.max(1, sw - cw)) * maxLeft
          thumb.style.width = tw + 'px'
          thumb.style.transform = 'translateX(' + Math.round(left) + 'px)'
          if (bar) bar.classList.toggle('tight', ovf)
        }

        ensure()
        var timer = setInterval(function () {
          if (!track) { ensure(); return }
          sync()
        }, 400)
        return function () {
          clearInterval(timer)
          if (ro) ro.disconnect()
          if (mo) mo.disconnect()
          if (host) host.removeEventListener('scroll', sync)
          if (track && track.parentNode) track.parentNode.removeChild(track)
          track = null; thumb = null; host = null; bar = null
        }
      }, [])

      function bindSelection() {
        var cur = docRef.current
        var ids = multi.slice()
        if (selRef.current && ids.indexOf(selRef.current) < 0) ids.push(selRef.current)
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 && e.kind !== 'group' })
        if (picked.length < 2) {
          tip('按住 Shift 点两个以上元素，再点「绑定成一个整体」')
          return
        }
        var x0 = Math.min.apply(null, picked.map(function (e) { return e.x }))
        var y0 = Math.min.apply(null, picked.map(function (e) { return e.y }))
        var x1 = Math.max.apply(null, picked.map(function (e) { return e.x + e.w }))
        var y1 = Math.max.apply(null, picked.map(function (e) { return e.y + e.h }))
        var grp = {
          id: 'g_' + Date.now().toString(36),
          kind: 'group',
          name: '整体 · ' + picked.length + ' 个',
          x: x0,
          y: y0,
          w: Math.max(8, x1 - x0),
          h: Math.max(8, y1 - y0),
          style: { fillMode: 'none' },
          props: {
            kids: picked.map(function (e) {
              return Object.assign({}, e, { x: e.x - x0, y: e.y - y0, parent: null })
            }),
          },
        }
        pushPast(cur)
        setDoc(
          Object.assign({}, cur, {
            els: cur.els.filter(function (e) { return ids.indexOf(e.id) < 0 }).concat([grp]),
          }),
        )
        setSel(grp.id)
        setMulti([])
        setDirty(true)
        tip('已绑定成一个整体（' + picked.length + ' 个元素），可整体拖动')
      }

      // 整体按数值改尺寸：成员按比例缩放（以当前尺寸为基准）
      function groupResize(g, w, h) {
        if (!g || !g.props || !g.props.kids) return
        var rx = w / (g.w || 1)
        var ry = h / (g.h || 1)
        var kids = g.props.kids.map(function (k) {
          return Object.assign({}, k, {
            x: Math.round(k.x * rx),
            y: Math.round(k.y * ry),
            w: Math.max(4, Math.round(k.w * rx)),
            h: Math.max(4, Math.round(k.h * ry)),
          })
        })
        patchEl(g.id, { w: w, h: h, props: Object.assign({}, g.props, { kids: kids }) })
      }

      function unbindGroup(id) {        var cur = docRef.current
        var g = null
        cur.els.forEach(function (e) { if (e.id === id) g = e })
        if (!g || g.kind !== 'group' || !g.props || !g.props.kids) return
        var kids = g.props.kids.map(function (k) {
          return Object.assign({}, k, { x: g.x + k.x, y: g.y + k.y })
        })
        pushPast(cur)
        setDoc(
          Object.assign({}, cur, {
            els: cur.els.filter(function (e) { return e.id !== id }).concat(kids),
          }),
        )
        setSel(kids.length ? kids[0].id : null)
        setMulti([])
        setDirty(true)
        tip('已拆回 ' + kids.length + ' 个元素')
      }

      // 选中集合（多选优先，含当前选中）
      function selIds() {
        var ids = multiRef.current.slice()
        var s = selRef.current
        if (s && ids.indexOf(s) < 0) ids.push(s)
        return ids
      }

      function removeSelected() {
        var ids = selIds()
        if (!ids.length) { tip('先选中一个元素'); return }
        // 选中的是整体里的成员：只把它从整体里拿掉
        var kidHit = ids.length === 1 ? findKid(ids[0]) : null
        if (kidHit) {
          var curK = docRef.current
          pushPast(curK)
          var left = kidHit.group.props.kids.filter(function (k) { return k.id !== ids[0] })
          if (!left.length) {
            // 成员删空了，整体也一起消失
            setDoc(Object.assign({}, curK, { els: curK.els.filter(function (e) { return e.id !== kidHit.group.id }) }))
            setEnter(null)
          } else {
            setDoc(function (prev) {
              return Object.assign({}, prev, {
                els: prev.els.map(function (e) {
                  if (e.id !== kidHit.group.id) return e
                  return Object.assign({}, e, { props: Object.assign({}, e.props, { kids: left }) })
                }),
              })
            })
          }
          setSel(kidHit.group.id)
          setMulti([])
          setDirty(true)
          tip('已从整体里移除该成员（Ctrl+Z 可撤回）')
          return
        }
        var cur = docRef.current
        var gone = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        if (!gone.length) return
        pushPast(cur)
        setDoc(Object.assign({}, cur, {
          els: cur.els.filter(function (e) { return ids.indexOf(e.id) < 0 }),
        }))
        setSel(null)
        setMulti([])
        setDirty(true)
        tip(gone.length > 1 ? '已删除 ' + gone.length + ' 个元素（Ctrl+Z 可撤回）' : '已删除（Ctrl+Z 可撤回）')
      }

      // 剪贴板：只存数据，不碰页面
      function copySelected(silent) {
        var ids = selIds()
        var cur = docRef.current
        var pick = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        if (!pick.length) { tip('先选中元素再复制'); return false }
        clipRef.current = JSON.parse(JSON.stringify(pick))
        if (!silent) tip('已复制 ' + pick.length + ' 个元素（Ctrl+V 粘贴）')
        return true
      }

      function pasteClip() {
        var src = clipRef.current
        if (!src || !src.length) { tip('剪贴板是空的（先 Ctrl+C 复制）'); return }
        var cur = docRef.current
        var fresh = src.map(function (e) {
          var c = JSON.parse(JSON.stringify(e))
          c.id = (e.kind || 'el') + '_' + Math.random().toString(36).slice(2, 8)
          c.name = (e.name || '元素') + ' 副本'
          c.x = Math.min(Math.max(0, e.x + 16), Math.max(0, cur.w - e.w))
          c.y = Math.min(Math.max(0, e.y + 16), Math.max(0, cur.h - e.h))
          if (c.props && c.props.kids) {
            c.props.kids = c.props.kids.map(function (k) {
              var kk = Object.assign({}, k)
              kk.id = 'k_' + Math.random().toString(36).slice(2, 8)
              return kk
            })
          }
          return c
        })
        pushPast(cur)
        setDoc(Object.assign({}, cur, { els: cur.els.concat(fresh) }))
        setSel(fresh[fresh.length - 1].id)
        setMulti(fresh.length > 1 ? fresh.map(function (f) { return f.id }) : [])
        setDirty(true)
        tip('已粘贴 ' + fresh.length + ' 个元素')
      }

      function cutSelected() {
        if (!copySelected(true)) return
        var ids = selIds()
        var cur = docRef.current
        pushPast(cur)
        setDoc(Object.assign({}, cur, {
          els: cur.els.filter(function (e) { return ids.indexOf(e.id) < 0 }),
        }))
        setSel(null)
        setMulti([])
        setDirty(true)
        tip('已剪切 ' + ids.length + ' 个元素（Ctrl+V 粘贴）')
      }

      // 层级：置顶 / 置底（多选保持相对顺序）
      function orderSelected(front) {
        var ids = selIds()
        if (!ids.length) { tip('先选中元素'); return }
        var cur = docRef.current
        if (cur.els.some(function (e) { return ids.indexOf(e.id) >= 0 && e.kind === 'group' })) {
          tip('整体不能调层级（先解绑）')
          return
        }
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        var rest = cur.els.filter(function (e) { return ids.indexOf(e.id) < 0 })
        pushPast(cur)
        setDoc(Object.assign({}, cur, { els: front ? rest.concat(picked) : picked.concat(rest) }))
        setDirty(true)
        tip(front ? '已置顶' : '已置底')
      }

      function boundsOf(list) {
        var x0 = Math.min.apply(null, list.map(function (e) { return e.x }))
        var y0 = Math.min.apply(null, list.map(function (e) { return e.y }))
        var x1 = Math.max.apply(null, list.map(function (e) { return e.x + e.w }))
        var y1 = Math.max.apply(null, list.map(function (e) { return e.y + e.h }))
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
      }

      // 位置兜底：所有改坐标的路径最后都夹回画布内（元素比画布还宽/高时贴左/上，不缩尺寸）
      function clampPos(d, el) {
        return Object.assign({}, el, {
          x: Math.min(Math.max(0, el.x), Math.max(0, d.w - el.w)),
          y: Math.min(Math.max(0, el.y), Math.max(0, d.h - el.h)),
        })
      }

      // 对齐：单个对画布，多个对选区外框
      function alignSelected(mode) {
        var ids = selIds()
        if (!ids.length) { tip('先选中元素'); return }
        var cur = docRef.current
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        var box = picked.length > 1 ? boundsOf(picked) : { x: 0, y: 0, w: cur.w, h: cur.h }
        pushPast(cur)
        setDoc(Object.assign({}, cur, {
          els: cur.els.map(function (e) {
            if (ids.indexOf(e.id) < 0) return e
            var out = Object.assign({}, e)
            if (mode === 'left') out.x = box.x
            if (mode === 'hcenter') out.x = Math.round(box.x + (box.w - e.w) / 2)
            if (mode === 'right') out.x = box.x + box.w - e.w
            if (mode === 'top') out.y = box.y
            if (mode === 'vcenter') out.y = Math.round(box.y + (box.h - e.h) / 2)
            if (mode === 'bottom') out.y = box.y + box.h - e.h
            return clampPos(cur, out)
          }),
        }))
        setDirty(true)
        tip('已' + ({ left: '左对齐', hcenter: '水平居中', right: '右对齐', top: '顶对齐', vcenter: '垂直居中', bottom: '底对齐' }[mode] || '对齐'))
      }

      // 等间距：首尾不动，中间的按「边到边间隙相等」重排
      function distributeSelected(axis) {
        var ids = selIds()
        if (ids.length < 3) { tip('先选 3 个以上元素再做等间距'); return }
        var cur = docRef.current
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        picked.sort(function (a, b) { return axis === 'x' ? a.x - b.x : a.y - b.y })
        var first = picked[0]
        var last = picked[picked.length - 1]
        var span = axis === 'x' ? (last.x + last.w - first.x) : (last.y + last.h - first.y)
        var sum = picked.reduce(function (a, e) { return a + (axis === 'x' ? e.w : e.h) }, 0)
        var gap = Math.round((span - sum) / (picked.length - 1))
        var pos = axis === 'x' ? first.x : first.y
        var next = {}
        picked.forEach(function (e, i) {
          var v = i === 0 ? (axis === 'x' ? first.x : first.y) : pos
          next[e.id] = v
          pos = v + (axis === 'x' ? e.w : e.h) + gap
        })
        pushPast(cur)
        setDoc(Object.assign({}, cur, {
          els: cur.els.map(function (e) {
            if (next[e.id] == null) return e
            var out = Object.assign({}, e)
            if (axis === 'x') out.x = next[e.id]
            else out.y = next[e.id]
            return clampPos(cur, out)
          }),
        }))
        setDirty(true)
        tip(axis === 'x' ? '已水平等间距（间隙 ' + gap + 'px）' : '已垂直等间距（间隙 ' + gap + 'px）')
      }

      function flipSelected(axis) {
        var id = selRef.current
        if (!id) { tip('先选中一个元素'); return }
        var cur = docRef.current
        var target = null
        cur.els.forEach(function (e) { if (e.id === id) target = e })
        if (!target) return
        var st = Object.assign({}, target.style || {})
        if (axis === 'h') st.flipH = !st.flipH
        else st.flipV = !st.flipV
        patchEl(id, { style: st })
        tip(axis === 'h' ? '已水平翻转' : '已垂直翻转')
      }

      function rotateSelected() {
        var id = selRef.current
        if (!id) { tip('先选中一个元素'); return }
        var cur = docRef.current
        var target = null
        cur.els.forEach(function (e) { if (e.id === id) target = e })
        if (!target) return
        var st = Object.assign({}, target.style || {})
        st.rotate = ((Number(st.rotate) || 0) + 90) % 360
        patchEl(id, { style: st })
        tip('已旋转到 ' + st.rotate + '°')
      }

      // 右键菜单
      function openMenu(event) {
        var node = event.target.closest ? event.target.closest('.uis-el') : null
        var id = node ? node.getAttribute('data-el') : null
        event.preventDefault()
        event.stopPropagation()
        if (id) {
          if (selRef.current !== id && multiRef.current.indexOf(id) < 0) {
            setSel(id)
            setMulti([])
          }
        }
        var w = 214
        var h = 380
        var x = Math.min(event.clientX, Math.max(8, window.innerWidth - w - 10))
        var y = Math.min(event.clientY, Math.max(8, window.innerHeight - h - 10))
        setMenu({ x: x, y: y, blank: !id })
      }

      function openMenuAt(id) {
        var t = null
        docRef.current.els.forEach(function (e) { if (e.id === id) t = e })
        if (!t) return
        var node = rootRef.current ? rootRef.current.querySelector('.uis-canvas') : null
        var r = node ? node.getBoundingClientRect() : null
        var sc = scaleRef.current || 1
        var x = r ? r.left + t.x * sc + Math.min(40, t.w * sc * 0.3) : 240
        var y = r ? r.top + t.y * sc + Math.min(30, t.h * sc * 0.4) : 240
        setMenu({
          x: Math.min(Math.max(8, x), Math.max(8, window.innerWidth - 226)),
          y: Math.min(Math.max(8, y), Math.max(8, window.innerHeight - 400)),
          blank: false,
        })
      }

      function menuList() {
        if (!menu) return []
        var ids = selIds()
        var cur = docRef.current
        var picked = cur.els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
        var one = picked.length === 1 ? picked[0] : null
        var hasText = !!one && ['text', 'button', 'badge', 'chip', 'h2', 'stat', 'chart', 'head', 'side', 'table', 'slot', 'container'].indexOf(one.kind) >= 0
        var canExplode = !!one && (one.kind === 'head' || one.kind === 'side')
        var out = []
        if (menu.blank) {
          out.push({ act: 'paste', label: '粘贴', key: 'Ctrl+V' })
          out.push({ act: 'selectAll', label: '全选', key: 'Ctrl+A' })
          out.push({ act: 'deselect', label: '取消选择', key: 'Ctrl+D' })
          out.push({ sep: true })
          out.push({ act: 'bg', label: '画布背景…' })
          out.push({ act: 'fx', label: '背景特效…' })
          return out
        }
        out.push({ label: picked.length > 1 ? '已选 ' + picked.length + ' 个元素' : (one ? one.name || '元素' : '元素'), head: true })
        out.push({ sep: true })
        if (hasText) out.push({ act: 'editText', label: '编辑文字', key: '双击' })
        if (one) out.push({ act: 'rename', label: '重命名…' })
        if (canExplode) { out.push({ act: 'explode', label: '拆成零件' }); out.push({ sep: true }) }
        out.push({ act: 'copy', label: '复制', key: 'Ctrl+C' })
        out.push({ act: 'cut', label: '剪切', key: 'Ctrl+X' })
        out.push({ act: 'paste', label: '粘贴', key: 'Ctrl+V' })
        out.push({ act: 'dup', label: '复制一份', key: 'Ctrl+J' })
        out.push({ act: 'del', label: '删除', key: 'Del' })
        out.push({ sep: true })
        if (picked.length >= 2) out.push({ act: 'group', label: '绑定成一个整体', key: 'Ctrl+G' })
        if (one && one.kind === 'group') out.push({ act: 'ungroup', label: '解绑（拆回单个）', key: 'Ctrl+Shift+G' })
        if (picked.length >= 2 || (one && one.kind === 'group')) out.push({ sep: true })
        if (!(one && one.kind === 'group')) {
          out.push({ act: 'front', label: '置顶', key: 'Ctrl+Shift+]' })
          out.push({ act: 'up', label: '上移一层', key: 'Ctrl+]' })
          out.push({ act: 'down', label: '下移一层', key: 'Ctrl+[' })
          out.push({ act: 'back', label: '置底', key: 'Ctrl+Shift+[' })
          out.push({ sep: true })
        }
        out.push({ act: 'align:left', label: '左对齐' })
        out.push({ act: 'align:hcenter', label: '水平居中' })
        out.push({ act: 'align:right', label: '右对齐' })
        out.push({ act: 'align:top', label: '顶对齐' })
        out.push({ act: 'align:vcenter', label: '垂直居中' })
        out.push({ act: 'align:bottom', label: '底对齐' })
        if (picked.length >= 3) {
          out.push({ act: 'dist:x', label: '水平等间距' })
          out.push({ act: 'dist:y', label: '垂直等间距' })
        }
        out.push({ sep: true })
        if (one) {
          out.push({ act: 'flipH', label: '水平翻转' })
          out.push({ act: 'flipV', label: '垂直翻转' })
          out.push({ act: 'rot', label: '旋转 90°' })
          out.push({ sep: true })
          out.push({ act: 'hide', label: (one.style || {}).hidden ? '编辑时显示' : '编辑时隐藏' })
        }
        return out
      }

      function doMenu(act) {
        setMenu(null)
        if (!act) return
        if (act === 'copy') return copySelected()
        if (act === 'cut') return cutSelected()
        if (act === 'paste') return pasteClip()
        if (act === 'dup') { if (copySelected(true)) pasteClip(); return }
        if (act === 'del') return removeSelected()
        if (act === 'group') return bindSelection()
        if (act === 'ungroup') return unbindGroup(selRef.current)
        if (act === 'front') return orderSelected(true)
        if (act === 'back') return orderSelected(false)
        if (act === 'up') { stepLayer(1); return }
        if (act === 'down') { stepLayer(-1); return }
        if (act === 'rename') { renameSelected(); return }
        if (act === 'editText') {
          var e1 = null
          var sid = selRef.current
          docRef.current.els.forEach(function (e) { if (e.id === sid) e1 = e })
          if (e1) startEdit(e1)
          return
        }
        if (act === 'explode') { if (selRef.current) explodeComposite(selRef.current); return }
        if (act === 'flipH') return flipSelected('h')
        if (act === 'flipV') return flipSelected('v')
        if (act === 'rot') return rotateSelected()
        if (act === 'selectAll') { setMulti(docRef.current.els.map(function (e) { return e.id })); setSel(null); tip('已全选 ' + docRef.current.els.length + ' 个元素'); return }
        if (act === 'deselect') { setSel(null); setMulti([]); return }
        if (act === 'bg') { setTab('comp'); tip('画布背景：不选中元素时在右栏「画布背景」区'); return }
        if (act === 'fx') { setTab('comp'); tip('背景特效：不选中元素时在右栏「背景特效」区'); return }
        if (act === 'hide') {
          var hid = selRef.current
          var tgt = null
          docRef.current.els.forEach(function (e) { if (e.id === hid) tgt = e })
          if (!tgt) return
          var st2 = Object.assign({}, tgt.style || {})
          st2.hidden = !st2.hidden
          patchEl(hid, { style: st2 })
          tip(st2.hidden ? '已设为编辑时隐藏（导出照常显示）' : '已恢复显示')
          return
        }
        if (act.indexOf('align:') === 0) return alignSelected(act.slice(6))
        if (act.indexOf('dist:') === 0) return distributeSelected(act.slice(5))
      }

      function renameSelected() {
        var id = selRef.current
        if (!id) { tip('先选中一个元素'); return }
        var cur = docRef.current
        var target = null
        cur.els.forEach(function (e) { if (e.id === id) target = e })
        if (!target) return
        askText('重命名元素', target.name || '元素', function (name) {
          if (name == null) return
          var nm = String(name).trim().slice(0, 24)
          if (!nm) return
          patchEl(id, { name: nm })
          tip('已改名为「' + nm + '」')
        })
      }

      // CR-10 预设：搜索栏 / 菜单按钮（都是「整体」，拆开就是既有元素）
      function presetSearchBar() {
        var g = el('group', {}, { x: 0, y: 0, w: 262, h: 40 })
        g.name = '搜索栏'
        g.style = { fillMode: 'none' }
        var bg = el('rect', {}, { x: 0, y: 0, w: 262, h: 40 })
        bg.name = '搜索栏底'
        bg.style = { bg: '#eef3fb', radius: 20, fillMode: 'solid', borderW: 1, borderColor: '#cfdaea' }
        var ring = el('shape', { shape: 'round' }, { x: 12, y: 11, w: 12, h: 12 })
        ring.name = '放大镜圈'
        ring.style = { fillMode: 'none', borderW: 2, borderColor: '#8d99ad', radius: 50 }
        var stick = el('divider', {}, { x: 22, y: 21, w: 8, h: 2 })
        stick.name = '放大镜柄'
        stick.style = { bg: '#8d99ad', fillMode: 'solid', radius: 1, rotate: 45 }
        var ph = el('text', { text: '搜索指标' }, { x: 40, y: 11, w: 200, h: 18 })
        ph.name = '提示文字'
        ph.style = { color: '#8d99ad', fs: 13 }
        g.props = { kids: [bg, ring, stick, ph] }
        return g
      }

      function presetMenuBtn() {
        var g = el('group', {}, { x: 0, y: 0, w: 20, h: 36 })
        g.name = '菜单按钮'
        g.style = { fillMode: 'none' }
        var kids = []
        var ys = [4, 15, 26]
        ys.forEach(function (yy, i) {
          var ln = el('divider', {}, { x: 0, y: yy, w: 20, h: 2 })
          ln.name = '横线 ' + (i + 1)
          ln.style = { bg: '#243044', fillMode: 'solid', radius: 1 }
          kids.push(ln)
        })
        g.props = { kids: kids, expandable: true, expand: null }
        return g
      }

      function presetName(key) {
        var name = key
        PRESETS.forEach(function (it) { if (it[0] === key) name = it[1] })
        return name
      }

      function cloneElsFresh(list) {
        var map = {}
        var out = []
        ;(list || []).forEach(function (e) {
          var c = JSON.parse(JSON.stringify(e))
          map[c.id] = newId()
          c.id = map[c.id]
          out.push(c)
        })
        out.forEach(function (c) {
          if (c.props && Array.isArray(c.props.kids)) {
            c.props.kids = c.props.kids.map(function (k) { return map[k] || k })
          }
        })
        return out
      }

      function customPresetEls(id) {
        var hit = (docRef.current.presets || []).filter(function (p) { return p.id === id })
        if (!hit.length) return []
        var els = cloneElsFresh(hit[0].els)
        var minX = Infinity, minY = Infinity
        els.forEach(function (e) { if (e.x < minX) minX = e.x; if (e.y < minY) minY = e.y })
        if (!isFinite(minX)) minX = 0
        if (!isFinite(minY)) minY = 0
        els.forEach(function (e) { e.x = e.x - minX + 24; e.y = e.y - minY + 24 })
        return els
      }

      function saveAsPreset() {
        var cur = syncPages(docRef.current)
        var els = cur.els || []
        if (!els.length) { tip('这页还没有元素，先放点东西再存'); return }
        askText('给这套元素起个名字（如「顶部导航 + 搜索」）', '我的预设 ' + ((cur.presets || []).length + 1), function (name) {
          var clean = String(name || '').trim().slice(0, 20)
          if (!clean) return
          var item = { id: 'cp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), name: clean, w: cur.w, h: cur.h, els: JSON.parse(JSON.stringify(els)) }
          var next = Object.assign({}, cur, { presets: (cur.presets || []).concat([item]) })
          setDocSilent(syncPages(next))
          setDirty(true)
          tip('已存为预设「' + clean + '」：' + els.length + ' 个元素')
        })
      }

      function findPreset(id) {
        var hit = (docRef.current.presets || []).filter(function (p) { return p.id === id })
        return hit[0] || null
      }

      function renamePreset(id) {
        var it = findPreset(id)
        if (!it) return
        askText('预设新名字', it.name, function (name) {
          var clean = String(name || '').trim().slice(0, 20)
          if (!clean) return
          var next = Object.assign({}, syncPages(docRef.current), {
            presets: (docRef.current.presets || []).map(function (p) { return p.id === id ? Object.assign({}, p, { name: clean }) : p }),
          })
          setDocSilent(syncPages(next)); setDirty(true); tip('已改名「' + clean + '」')
        })
      }

      function updatePreset(id) {
        var it = findPreset(id)
        if (!it) return
        var cur = syncPages(docRef.current)
        var els = cur.els || []
        if (!els.length) { tip('当前画布没有元素，无法覆盖'); return }
        askText('用当前画布的 ' + els.length + ' 个元素覆盖「' + it.name + '」？', it.name, function (name) {
          var next = Object.assign({}, cur, {
            presets: (cur.presets || []).map(function (p) { return p.id === id ? Object.assign({}, p, { els: JSON.parse(JSON.stringify(els)), w: cur.w, h: cur.h, name: String(name || p.name).trim().slice(0, 20) || p.name }) : p }),
          })
          setDocSilent(syncPages(next)); setDirty(true); tip('已覆盖「' + it.name + '」')
        })
      }

      function deletePreset(id) {
        var it = findPreset(id)
        if (!it) return
        if (!confirm('删除预设「' + it.name + '」？画布上的元素不受影响。')) return
        var next = Object.assign({}, syncPages(docRef.current), { presets: (docRef.current.presets || []).filter(function (p) { return p.id !== id }) })
        setDocSilent(syncPages(next)); setDirty(true); tip('已删除预设「' + it.name + '」')
      }

      function addPreset(shape) {
        var cur = syncPages(docRef.current)
        var pname = presetName(shape)
        var isCustom = String(shape).indexOf('my:') === 0
        if (isCustom) {
          var myIt = findPreset(String(shape).slice(3))
          if (myIt) pname = myIt.name
          var builtC = customPresetEls(String(shape).slice(3))
          if (!builtC.length) throw new Error('这个自定义预设不存在')
          var nextC = Object.assign({}, cur, { els: (cur.els || []).concat(builtC) })
          setSel(builtC[0].id)
          setMulti(builtC.map(function (b) { return b.id }))
          setDocSilent(nextC)
          setDirty(true)
          tip('已放入「' + pname + '」：' + builtC.length + ' 个元素')
          return
        }
        var isModalPreset = String(shape).indexOf('m-') === 0
        var pw = isModalPreset ? cur.w : 900
        var ph = isModalPreset ? cur.h : 640
        var built = accentEls(presetEls(shape, pw, ph), shape)
        if (!built || !built.length) throw new Error('没有这个预设：' + shape)
        var next
        if (isModalPreset) {
          next = Object.assign({}, cur, { els: (cur.els || []).concat(built) })
        } else {
          var np = {
            id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
            name: pname, w: pw, h: ph, els: built,
            bg: cur.bg || null, bgImg: null, fx: null, auto: null, layGroups: [],
          }
          next = Object.assign({}, cur, {
            pageId: np.id, pageName: np.name, els: built, w: pw, h: ph,
            bg: np.bg, bgImg: null, fx: null, auto: null, layGroups: [], modal: false,
            pages: cur.pages.concat([np]),
          })
        }
        setSel(built[0].id)
        setMulti(built.map(function (b) { return b.id }))
        setDocSilent(next)
        setDirty(true)
        tip(isModalPreset
          ? '已放入「' + pname + '」：' + built.length + ' 个元素'
          : '已新建「' + pname + '」页，放入 ' + built.length + ' 个元素')
      }

      function addElement(spec) {
        if (String(spec).indexOf('my:') === 0) {
          try { addPreset(String(spec)) } catch (err) { tip('预设失败：' + (err && err.message ? err.message : err)) }
          return
        }
        var parts = String(spec).split(':')
        var kind = parts[0]
        var shape = parts[1]
        var meta = KIND[kind] || KIND.rect
        var props = {}
        if (kind === 'shape' && shape) { props.shape = shape; if (shape === 'poly') props.sides = 6 }
        var next
        if (kind === 'preset' && shape !== 'searchbar' && shape !== 'menubtn') {
          try {
            var built = accentEls(presetEls(shape, docRef.current.w, docRef.current.h), shape)
            snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat(built) }))
            setSel(built[0].id)
            tip('已放入预设：' + built.length + ' 个元素')
          } catch (err) {
            tip('预设失败：' + (err && err.message ? err.message : err))
          }
          return
        }
        if (kind === 'preset') {
          next = shape === 'searchbar' ? presetSearchBar() : presetMenuBtn()
        } else {
          next = el(kind, props, { x: 0, y: 0, w: meta.w, h: meta.h })
          next.name = kind === 'shape' ? SHAPE_NAME[shape || 'rect'] || '形状' : meta.name
        }
        var w = Math.min(next.w, Math.round(docRef.current.w * 0.9))
        var h = Math.min(next.h, Math.round(docRef.current.h * 0.9))
        next.w = w
        next.h = h
        var n = docRef.current.els.length
        var x = Math.round((docRef.current.w - w) / 2) + (n % 5) * 14
        var y = Math.round((docRef.current.h - h) / 2) + (n % 5) * 14
        x = Math.min(Math.max(0, x), docRef.current.w - w)
        y = Math.min(Math.max(0, y), docRef.current.h - h)
        // 自动避让：与已有元素重叠时右移、到头换行，最多试 80 次
        function hits(px, py) {
          return docRef.current.els.some(function (o) {
            return px < o.x + o.w + 8 && px + w + 8 > o.x && py < o.y + o.h + 8 && py + h + 8 > o.y
          })
        }
        for (var t = 0; t < 80 && hits(x, y); t++) {
          x = x + 24
          if (x + w > docRef.current.w) { x = 8; y = y + 24 }
          if (y + h > docRef.current.h) { y = 8 }
        }
        next.x = x
        next.y = y
        snapshot(Object.assign({}, docRef.current, { els: docRef.current.els.concat([next]) }))
        setSel(next.id)
        tip('已加入「' + next.name + '」，可直接拖动')
      }

      var SHAPE_NAME = { rect: '矩形', square: '方形', round: '圆形', oval: '椭圆', tri: '三角', trap: '梯形', hex: '六边形', pent: '五边形', diamond: '菱形', star: '五角星', arrow: '箭头', poly: '折线多边形', pill: '胶囊', half: '半圆', quarter: '扇形', ring: '圆环', plus: '十字', star4: '四角星', star6: '六角星', para: '平行四边形', chevron: '折角', triDown: '倒三角', drop: '水滴' }

      function onLeftClick(event) {
var accBox = event.target.closest ? event.target.closest('details.uis-acc') : null
if (accBox) setTimeout(function () { AI_ACC_OPEN = !!accBox.open }, 0)
var aicfgBtn = event.target.closest ? event.target.closest('[data-ai-save]') : null
if (aicfgBtn) { aiSaveCfg(); return }
var gen = event.target.closest ? event.target.closest('[data-gen]') : null
if (gen) {
  event.stopPropagation()
  var gmode = gen.getAttribute('data-gen')
  runGen()
  return
}
var gmTgl = event.target.closest ? event.target.closest('[data-gm-toggle]') : null
if (gmTgl) {
  event.stopPropagation()
  var gmRoot = gmTgl.closest('.uis-gm')
  if (gmRoot) gmRoot.classList.toggle('open')
  return
}
var gmPick = event.target.closest ? event.target.closest('[data-gm]') : null
if (gmPick) {
  event.stopPropagation()
  var gmVal = gmPick.getAttribute('data-gm')
  try { localStorage.setItem('dsh-ui-studio:genmode:v1', gmVal) } catch (e) {}
  var gmBox = gmPick.closest('.uis-gm')
  if (gmBox) {
    Array.prototype.forEach.call(gmBox.querySelectorAll('.uis-gm-o'), function (n) { n.classList.toggle('on', n === gmPick) })
    var lb = gmBox.querySelector('.uis-gm-h b')
    if (lb) lb.textContent = GEN_SHORT[gmVal] || gmVal
    gmBox.classList.add('open')
  }
  tip('生成方式已切换为「' + (GEN_LABEL[gmVal] || gmVal) + '」')
  return
}
var probeBtn = event.target.closest ? event.target.closest('[data-ai-probe]') : null
if (probeBtn) {
  event.stopPropagation()
  aiProbeRun()
  return
}
var testBtn = event.target.closest ? event.target.closest('[data-ai-test]') : null
if (testBtn) {
  event.stopPropagation()
  aiTestRun()
  return
}
var fillBtn = event.target.closest ? event.target.closest('[data-ai-fill]') : null
if (fillBtn) {
  event.stopPropagation()
  aiFillCfg(fillBtn.getAttribute('data-ai-fill'), fillBtn.getAttribute('data-ai-val'), fillBtn.getAttribute('data-ai-base'))
  return
}
var act = event.target.closest ? event.target.closest('[data-lay-act]') : null
if (act) {
  event.stopPropagation()
  var lid = act.getAttribute('data-lay-id')
  var what = act.getAttribute('data-lay-act')
  if (what === 'bind') { bindSelection(); return }
  if (what === 'unbind') { if (selRef.current) unbindGroup(selRef.current); return }
  if (what === 'del') { removeSelected(); return }
  if (what === 'mkgrp') { layGroupNew(); return }
  if (what === 'tgl') { layGroupToggle(lid); return }
  if (what === 'gdel') { layGroupDelete(lid); return }
  if (what === 'ugroup') { layDetach([lid]); return }
  var target = null
  ;(docRef.current.els || []).forEach(function (e) { if (e.id === lid) target = e })
  if (target && what === 'eye') {
    var st = Object.assign({}, target.style || {})
    st.hidden = !st.hidden
    patchEl(lid, { style: st })
    tip(st.hidden ? '已设为编辑时隐藏（导出照常显示）' : '已恢复显示')
  }
  return
}
var lrow = event.target.closest ? event.target.closest('[data-lay-el]') : null
if (lrow) {
  var pid = lrow.getAttribute('data-lay-page')
  var eid = lrow.getAttribute('data-lay-el')
  if (pid && pid !== docRef.current.pageId) switchPage(pid)
  if (event.shiftKey) {
    // Shift 点行：把当前选中项也带上，再切换这一行（否则永远只能选出 1 个）
    var cur0 = selRef.current
    if (cur0 && cur0 !== eid && (multiRef.current || []).indexOf(cur0) < 0) toggleMulti(cur0)
    toggleMulti(eid)
  } else {
    setSel(eid)
    setMulti([])
    // 点的是整体里的成员 → 同时进入该整体，画布上可直接拖动这个成员
    var kh0 = findKid(eid)
    setEnter(kh0 ? kh0.group.id : null)
  }
  return
}
var grow = event.target.closest ? event.target.closest('[data-lay-grp]') : null
if (grow) {
  var gid0 = grow.getAttribute('data-lay-grp')
  if (event.target.closest && event.target.closest('.uis-lname')) { layGroupRename(gid0); return }
  setSel(null)
  setMulti([])
  setEnter(null)
  var nowC = Date.now()
  if (lastGrpClick.id === gid0 && nowC - lastGrpClick.t < 450) {
    lastGrpClick = { id: '', t: 0 }
    layGroupSelect(gid0)
    return
  }
  lastGrpClick = { id: gid0, t: nowC }
  setGrpSel(gid0)
  tip('已选中组「' + ((docRef.current.layGroups || []).filter(function (g) { return g.id === gid0 })[0] || {}).name + '」；双击组行可全选组内元素，点名字可改名')
  return
}
var lpage = event.target.closest ? event.target.closest('[data-lay-page]') : null
if (lpage) {
  var tpid = lpage.getAttribute('data-lay-page')
  if (tpid && tpid !== docRef.current.pageId) switchPage(tpid)
  return
}
        var cact = event.target.closest ? event.target.closest('[data-cat-act]') : null
        if (cact) {
          var ca = cact.getAttribute('data-cat-act')
          if (ca === 'save') { saveAsCat(); return }
          if (ca === 'put') { putCat(cact.getAttribute('data-cat')); return }
        }
        var pact = event.target.closest ? event.target.closest('[data-preset-act]') : null
        if (pact) {
          var action = pact.getAttribute('data-preset-act')
          if (event.target.closest('[data-add]') && action !== 'save') { /* 卡片内操作优先 */ }
          if (action === 'save') { saveAsPreset(); return }
          if (action === 'rename') { renamePreset(pact.getAttribute('data-pid')); return }
          if (action === 'update') { updatePreset(pact.getAttribute('data-pid')); return }
          if (action === 'del') { deletePreset(pact.getAttribute('data-pid')); return }
        }
        var add = event.target.closest ? event.target.closest('[data-add]') : null
        if (add) { addElement(add.getAttribute('data-add')); return }
        var al = event.target.closest ? event.target.closest('[data-align]') : null
        if (al) {
          var cur = null
          docRef.current.els.forEach(function (e) { if (e.id === selRef.current) cur = e })
          if (!cur || cur.kind !== 'container') { tip('先在画布上选中一个容器，再点横排/纵排/网格'); return }
          var dir = al.getAttribute('data-align')
          pastRef.current.push(JSON.stringify(docRef.current))
          var next = docRef.current.els.map(function (e) {
            return e.id === cur.id ? Object.assign({}, e, { props: Object.assign({}, e.props || {}, { dir: dir }) }) : e
          })
          setDoc(Object.assign({}, docRef.current, { els: layoutIn(next, cur.id) }))
          setDirty(true)
          tip('容器已改为' + ({ row: '横向排列', col: '纵向排列', grid: '等分网格' }[dir]))
          return
        }

        var favB = event.target.closest ? event.target.closest('[data-fav]') : null
        if (favB) {
          event.stopPropagation()
          var fid = favB.getAttribute('data-fav')
          var fl = (docRef.current.favAnims || []).slice()
          var at = fl.indexOf(fid)
          if (at >= 0) fl.splice(at, 1)
          else fl.push(fid)
          docPatch({ favAnims: fl })
          return
        }
        var animB = event.target.closest ? event.target.closest('[data-anim]') : null
        if (animB) { applyAnim(animB.getAttribute('data-anim')); return }
        var catB = event.target.closest ? event.target.closest('[data-cat]') : null
        if (catB) {
          var ck = catB.getAttribute('data-cat')
          setExpanded(function (prev) {
            var nx = Object.assign({}, prev)
            nx[ck] = !nx[ck]
            return nx
          })
          return
        }
        var custB = event.target.closest ? event.target.closest('[data-cust]') : null
        if (custB) { applyAnim(custB.getAttribute('data-cust')); return }
        var custDel = event.target.closest ? event.target.closest('[data-custdel]') : null
        if (custDel) {
          var did = custDel.getAttribute('data-custdel')
          docPatch({ anims: (docRef.current.anims || []).filter(function (c) { return c.id !== did }) })
          tip('已删除自定义动效')
          return
        }
        var newB = event.target.closest ? event.target.closest('[data-newanim]') : null
        if (newB) { newAnim(); return }
        var impB = event.target.closest ? event.target.closest('[data-impanim]') : null
        if (impB) { importAnims(); return }
        var expB = event.target.closest ? event.target.closest('[data-expanim]') : null
        if (expB) { exportAnims(); return }
      }

      function moveElToPage(elId, pageId) {
  var cur = syncPages(docRef.current)
  if (!elId || !pageId || pageId === cur.pageId) return
  var moving = null
  var rest = (cur.els || []).filter(function (e) { if (e.id === elId) { moving = e; return false } return true })
  if (!moving) return
  var pages = cur.pages.map(function (p) {
    if (p.id === cur.pageId) return Object.assign({}, p, { els: rest })
    if (p.id === pageId) return Object.assign({}, p, { els: (p.els || []).concat([moving]) })
    return p
  })
  var upd = null
  pages.forEach(function (p) { if (p.id === cur.pageId) upd = p })
  if (!upd) return
  pastRef.current.push(JSON.stringify(docRef.current))
  setDocSilent(Object.assign({}, cur, {
    pages: pages,
    els: upd.els || [],
    pageName: upd.name || '画布',
    w: upd.w || WA,
    h: upd.h || HA,
    bg: upd.bg || null,
    bgImg: upd.bgImg || null,
    fx: upd.fx || null,
    auto: upd.auto || null,
  }))
  setDirty(true)
  tip('已把「' + moving.name + '」移到另一页')
}

function layerMutate(fnEls, fnGroups) {
  var d = docRef.current
  pastRef.current.push(JSON.stringify(d))
  if (pastRef.current.length > 50) pastRef.current.shift()
  futureRef.current.length = 0
  var els = fnEls ? fnEls(d.els.slice()) : d.els
  var gs = fnGroups ? fnGroups((d.layGroups || []).slice()) : d.layGroups || []
  var pages = (d.pages || []).map(function (p) { return p.id === d.pageId ? Object.assign({}, p, { els: els }) : p })
  setDoc(Object.assign({}, d, { els: els, layGroups: gs, pages: pages }))
  setDirty(true)
}

function genLayout(text, W, H) {
  var t = String(text || '')
  var out = []
  var mk = function (kind, x, y, w, h, style, props, name) {
    return {
      id: 'el-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      kind: kind,
      name: name || kind,
      x: Math.max(0, Math.round(x)),
      y: Math.max(0, Math.round(y)),
      w: Math.max(12, Math.round(w)),
      h: Math.max(12, Math.round(h)),
      style: style || {},
      props: props || {},
    }
  }
  var isLogin = /登录|注册|login/i.test(t)
  var isMobile = /手机|移动|app|小程序/i.test(t)
  var isDash = /看板|数据|报表|后台|dashboard/i.test(t)
  if (isLogin) {
    var cw = Math.min(360, W - 40)
    var cx = (W - cw) / 2
    out.push(mk('rect', cx - 10, 60, cw + 20, H - 120, { bg: '#ffffff', radius: 14 }, {}, '登录卡'))
    out.push(mk('text', cx, 96, cw, 30, { color: '#1f2a3a', fs: 22, fw: 700, align: 'center' }, { text: '欢迎登录' }, '标题'))
    out.push(mk('rect', cx, 150, cw, 40, { bg: '#f4f7fc', radius: 8 }, {}, '账号输入框'))
    out.push(mk('text', cx + 12, 158, cw - 24, 24, { color: '#9aa7bb', fs: 13 }, { text: '请输入账号' }, '账号占位'))
    out.push(mk('rect', cx, 204, cw, 40, { bg: '#f4f7fc', radius: 8 }, {}, '密码输入框'))
    out.push(mk('text', cx + 12, 212, cw - 24, 24, { color: '#9aa7bb', fs: 13 }, { text: '请输入密码' }, '密码占位'))
    out.push(mk('button', cx, 264, cw, 42, { bg: '#2f5df0', color: '#fff', fs: 15, radius: 8 }, { text: '登录' }, '登录按钮'))
    return out
  }
  if (isMobile) {
    var mw = Math.min(W, 390)
    out.push(mk('rect', 0, 0, mw, 56, { bg: '#2f5df0', radius: 0 }, {}, '顶部栏'))
    out.push(mk('text', 16, 18, mw - 80, 22, { color: '#ffffff', fs: 16, fw: 600 }, { text: '首页' }, '页面标题'))
    for (var i = 0; i < 3; i++) {
      out.push(mk('rect', 16, 76 + i * 84, mw - 32, 72, { bg: '#ffffff', radius: 12 }, {}, '卡片 ' + (i + 1)))
      out.push(mk('text', 30, 88 + i * 84, mw - 60, 22, { color: '#1f2a3a', fs: 15, fw: 600 }, { text: '列表项 ' + (i + 1) }, '标题 ' + (i + 1)))
      out.push(mk('text', 30, 112 + i * 84, mw - 60, 20, { color: '#8b97aa', fs: 12 }, { text: '这里是一条说明文字' }, '说明 ' + (i + 1)))
    }
    return out
  }
  if (isDash) {
    out.push(mk('rect', 0, 0, W, 52, { bg: '#2f5df0', radius: 0 }, {}, '顶栏'))
    out.push(mk('text', 20, 16, 200, 24, { color: '#ffffff', fs: 17, fw: 600 }, { text: '数据看板' }, '标题'))
    out.push(mk('text', W - 300, 18, 260, 20, { color: '#dbe6ff', fs: 13 }, { text: '概览  明细  报表  设置' }, '导航'))
    var n = 3
    var gap = 16
    var cw2 = (W - 40 - gap * (n - 1)) / n
    for (var k = 0; k < n; k++) {
      var x0 = 20 + k * (cw2 + gap)
      out.push(mk('rect', x0, 72, cw2, 92, { bg: '#ffffff', radius: 12 }, {}, '统计卡 ' + (k + 1)))
      out.push(mk('text', x0 + 16, 86, cw2 - 32, 20, { color: '#8b97aa', fs: 12 }, { text: ['活跃用户', '新增订单', '转化率'][k] }, '标签 ' + (k + 1)))
      out.push(mk('text', x0 + 16, 110, cw2 - 32, 30, { color: '#1f2a3a', fs: 24, fw: 700 }, { text: ['12,480', '3,206', '4.2%'][k] }, '数值 ' + (k + 1)))
    }
    out.push(mk('rect', 20, 180, W - 40, Math.max(80, H - 260), { bg: '#ffffff', radius: 12 }, {}, '表格区'))
    out.push(mk('text', 36, 196, 300, 22, { color: '#1f2a3a', fs: 14, fw: 600 }, { text: '最近记录' }, '表格标题'))
    out.push(mk('button', W - 152, H - 60, 120, 36, { bg: '#2f5df0', color: '#fff', fs: 13, radius: 8 }, { text: '导出报表' }, '导出按钮'))
    return out
  }
  out.push(mk('text', 32, 32, Math.min(560, W - 64), 32, { color: '#1f2a3a', fs: 22, fw: 700 }, { text: '页面标题' }, '标题'))
  out.push(mk('text', 32, 68, Math.min(720, W - 64), 22, { color: '#7b8496', fs: 13 }, { text: '这里是一句副标题，说明这个页面的用途。' }, '副标题'))
  for (var m = 0; m < 3; m++) {
    var cw3 = Math.min(300, (W - 96) / 3)
    var cx3 = 32 + m * (cw3 + 16)
    out.push(mk('rect', cx3, 110, cw3, 140, { bg: '#ffffff', radius: 12 }, {}, '卡片 ' + (m + 1)))
    out.push(mk('text', cx3 + 16, 126, cw3 - 32, 22, { color: '#1f2a3a', fs: 15, fw: 600 }, { text: '功能 ' + (m + 1) }, '卡片标题 ' + (m + 1)))
    out.push(mk('text', cx3 + 16, 152, cw3 - 32, 60, { color: '#8b97aa', fs: 12 }, { text: '在这里写一句说明，讲清这个卡片代表什么。' }, '卡片说明 ' + (m + 1)))
  }
  out.push(mk('button', 32, 274, 132, 40, { bg: '#2f5df0', color: '#fff', fs: 14, radius: 8 }, { text: '开始使用' }, '主按钮'))
  return out
}

var AI_DEF = { url: 'http://127.0.0.1:11434/v1', model: 'qwen2.5', key: '' }
function aiCfg() {
  try { return Object.assign({}, AI_DEF, JSON.parse(localStorage.getItem('dsh-ui-studio:ai:v1') || '{}')) } catch (e) { return Object.assign({}, AI_DEF) }
}

function aiSaveCfg() {
  var saved = aiCfg()
  var cfg = {}
  ;['url', 'model', 'key'].forEach(function (k) {
    var n = document.querySelector('[data-ai="' + k + '"]')
    var v = n ? n.value.trim() : ''
    // Key 输入框从不回显已存的值；留空表示沿用旧的，不能拿空值把已存 Key 抹掉。
    cfg[k] = k === 'key' && !v ? (saved.key || '') : v
  })
  cfg.url = String(cfg.url || '').replace(/\/+$/, '')
  localStorage.setItem('dsh-ui-studio:ai:v1', JSON.stringify(cfg))
  AI_DRAFT.url = cfg.url
  AI_DRAFT.model = cfg.model
  AI_DRAFT.key = null
  tip(cfg.url && cfg.model ? '接口设置已保存（只存在本机）' : '已保存，但还缺接口地址或模型名')
}

function aiReadCfg() {
  var saved = aiCfg()
  var out = {}
  ;['url', 'model', 'key'].forEach(function (k) {
    var n = document.querySelector('[data-ai="' + k + '"]')
    var v = n && n.value ? n.value.trim() : ''
    if (k === 'key' && !v) v = saved.key || ''
    out[k] = v
  })
  out.url = String(out.url || '').replace(/\/+$/, '')
  return out
}

function aiFillCfg(kind, val, base) {
  if (kind !== 'url' && kind !== 'model') return
  AI_DRAFT[kind] = val || ''
  if (kind === 'model' && base) AI_DRAFT.url = base
  AI_ACC_OPEN = true
  var n = document.querySelector('[data-ai="' + kind + '"]')
  if (n) n.value = val || ''
  if (kind === 'model' && base) {
    var u = document.querySelector('[data-ai="url"]')
    if (u) u.value = base
  }
  var acc = document.querySelector('details.uis-acc')
  if (acc) acc.open = true
  tip(kind === 'url' ? '接口地址已填入，记得点「保存接口设置」' : '模型名已填入，记得点「保存接口设置」')
}

function aiSetBusy(text) {
  AI_RES.busy = text || ''
  var box = document.querySelector('[data-ai-result]')
  if (box) box.innerHTML = aiResultHtml()
  Array.prototype.forEach.call(document.querySelectorAll('.uis-aitools button'), function (b) { b.disabled = !!AI_RES.busy })
}

function aiSetRes(kind, payload) {
  if (kind) AI_RES[kind] = payload
  aiSetBusy('')
}

function aiProbeRun() {
  if (AI_RES.busy) return
  var cfg = aiReadCfg()
  AI_RES.probe = null
  AI_RES.test = null
  aiSetBusy('正在探测本机 11434 / 1234 / 8080 / 8000 …')
  fetch('/dsh-ui-studio/probe', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: cfg.url || '' }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) {
      if (!res || !res.ok) {
        aiSetRes('probe', { error: (res && res.message) || '宿主没有返回探测结果' })
        tip('本机探测失败：' + ((res && res.message) || '未知错误'))
        return
      }
      aiSetRes('probe', res)
      var good = (res.items || []).filter(function (x) { return x.ok })
      tip(good.length ? '探测完成：找到 ' + good.length + ' 个本机服务' : '探测完成：没发现本机免费服务，可改用在线 API')
    })
    .catch(function (e) {
      aiSetRes('probe', { error: String((e && e.message) || e) })
      tip('本机探测失败：' + String((e && e.message) || e))
    })
}

function aiTestDsh(done) {
  fetch('/dsh-ui-studio/ai-status')
    .then(function (r) { return r.json() })
    .then(function (res) {
      var d = (res && res.dsh) || {}
      var ok = !!(res && res.ok && d.available && d.provider && d.hasParent)
      done({
        ok: ok,
        via: 'dsh',
        target: 'DSH 通道',
        message: ok
          ? 'DSH 通道就绪：提供方 ' + d.provider + '，父会话存在；真正生成时才消耗额度。'
          : 'DSH 通道不可用：' + (d.reason || '子 agent 服务没准备好'),
      })
    })
    .catch(function (e) {
      done({ ok: false, via: 'dsh', target: 'DSH 通道', message: 'DSH 通道检查失败：' + String((e && e.message) || e) })
    })
}

function aiTestUrl(cfg, done) {
  fetch('/dsh-ui-studio/ai-test', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cfg: cfg }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) { done(res || { ok: false, target: cfg.url, message: '接口没有返回结果' }) })
    .catch(function (e) { done({ ok: false, target: cfg.url, message: '测试失败：' + String((e && e.message) || e) }) })
}

// 先探本机、挑第一个可用服务，再用它的模型名实测一次。
function aiProbeThenTest(cfg, done) {
  aiSetBusy('正在探测本机免费服务…')
  fetch('/dsh-ui-studio/probe', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: cfg.url || '' }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) {
      var good = ((res && res.items) || []).filter(function (x) { return x.ok })
      if (!good.length) { done(null); return }
      var pick = good[0]
      var names = pick.models || []
      var model = names.indexOf(cfg.model) >= 0 ? cfg.model : (names[0] || cfg.model || '')
      aiSetBusy('已找到 ' + pick.base + '，正在验证接口…')
      aiTestUrl({ url: pick.base, model: model, key: '' }, function (r) {
        if (r) r.found = pick.base
        done(r)
      })
    })
    .catch(function (e) {
      done({ ok: false, target: '本机免费服务', message: '探测失败：' + String((e && e.message) || e) })
    })
}

function aiTestRun() {
  if (AI_RES.busy) return
  var mode = genMode()
  var cfg = aiReadCfg()
  AI_RES.test = null
  aiSetBusy('正在测试连接…')
  var finish = function (r) {
    aiSetRes('test', r)
    tip(r && r.ok ? '连接正常' : '连接不通：' + ((r && r.message) || '未知原因'))
  }
  if (mode === 'dsh') { aiTestDsh(finish); return }
  if (mode === 'api') {
    if (!cfg.url || !cfg.model) {
      finish({ ok: false, target: cfg.url || '未填地址', message: '先在「接口设置」里填接口地址和模型名，再点保存' })
      return
    }
    aiTestUrl(cfg, finish)
    return
  }
  if (mode === 'local') {
    aiProbeThenTest(cfg, function (r) {
      if (!r) { finish({ ok: false, target: '本机 11434 / 1234 / 8080 / 8000', message: '没探测到本机免费服务' }); return }
      finish(r)
    })
    return
  }
  // auto：按生成时的优先级测——DSH 先，其次本机免费，最后在线 API。
  aiTestDsh(function (r) {
    if (r.ok) { finish(r); return }
    aiProbeThenTest(cfg, function (local) {
      if (local) { finish(local); return }
      if (cfg.url && cfg.model) {
        aiSetBusy('本机没有免费服务，正在测试在线 API…')
        aiTestUrl(cfg, finish)
        return
      }
      finish({ ok: false, target: '自动（DSH → 本机 → 在线）', message: r.message + '；也没探测到本机免费服务；还没有填在线 API' })
    })
  })
}

function normEls(list, W, H) {
  var SHAPES = { rect: 1, square: 1, round: 1, oval: 1, tri: 1, trap: 1, hex: 1, pent: 1, diamond: 1, star: 1, arrow: 1, poly: 1, pill: 1, half: 1, quarter: 1, ring: 1, plus: 1, star4: 1, star6: 1, para: 1, chevron: 1, triDown: 1, drop: 1 }
  var ANIMS_OK = {}
  ;(typeof ANIMS !== 'undefined' ? ANIMS : []).forEach(function (a) { ANIMS_OK[a[0]] = 1 })
  var hexOk = function (v) { return typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v) }
  var num = function (v, lo, hi, def) { var n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : def }
  return (list || []).map(function (e, i) {
    var v = Object.assign({}, e)
    v.id = 'el-' + Date.now().toString(36) + '-' + i
    v.kind = ['rect', 'text', 'button', 'shape', 'divider'].indexOf(v.kind) >= 0 ? v.kind : 'rect'
    v.name = v.name || v.kind + ' ' + (i + 1)
    v.x = Math.max(0, Math.min(W - 20, Math.round(Number(v.x) || 0)))
    v.y = Math.max(0, Math.min(H - 20, Math.round(Number(v.y) || 0)))
    v.w = Math.max(16, Math.min(W - v.x, Math.round(Number(v.w) || 120)))
    v.h = Math.max(16, Math.min(H - v.y, Math.round(Number(v.h) || 40)))
    v.style = v.style && typeof v.style === 'object' ? v.style : {}
    v.props = v.props && typeof v.props === 'object' ? v.props : {}
    if (v.kind === 'shape') {
      v.props.shape = SHAPES[v.props.shape] ? v.props.shape : 'rect'
      if (v.props.shape === 'poly' && Array.isArray(v.props.pts)) {
        var cleanPts = []
        v.props.pts.slice(0, 16).forEach(function (pt) {
          if (!Array.isArray(pt) || pt.length < 2) return
          var px = Number(pt[0])
          var py = Number(pt[1])
          if (!isFinite(px) || !isFinite(py)) return
          cleanPts.push([Math.round(Math.max(0, Math.min(100, px)) * 10) / 10, Math.round(Math.max(0, Math.min(100, py)) * 10) / 10])
        })
        if (cleanPts.length >= 3) v.props.pts = cleanPts
        else delete v.props.pts
      }
      if (v.props.sides != null) v.props.sides = num(v.props.sides, 3, 8, 6)
    }
    if (v.style.anim && !ANIMS_OK[v.style.anim]) delete v.style.anim
    if (v.style.animDur != null) v.style.animDur = num(v.style.animDur, 100, 6000, 600)
    if (v.style.animDelay != null) v.style.animDelay = num(v.style.animDelay, 0, 4000, 0)
    if (v.style.radius != null) v.style.radius = num(v.style.radius, 0, 999, 0)
    if (v.style.bg != null && !hexOk(v.style.bg)) delete v.style.bg
    if (v.style.color != null && !hexOk(v.style.color)) delete v.style.color
    return v
  })
}

function normPageFx(fx) {
  if (!fx || !fx.name) return null
  var names = { particle: 1, net: 1, stars: 1, meteor: 1, snow: 1, rain: 1, bubble: 1, firefly: 1, aurora: 1, glow: 1, grid: 1, gather: 1, burst: 1, matrix: 1, ripple: 1, gradflow: 1, confetti: 1, sakura: 1, leaves: 1, comet: 1, lightning: 1, pulseWave: 1, hexgrid: 1, vortex: 1, dna: 1, fire: 1, waves: 1, twinkle: 1 }
  if (!names[fx.name]) return null
  var num = function (v, lo, hi, def) { var n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : def }
  return {
    name: fx.name,
    count: num(fx.count, 8, 240, 72),
    speed: num(fx.speed, 0, 200, 60),
    size: num(fx.size, 1, 12, 3),
    color: /^#[0-9a-fA-F]{3,8}$/.test(fx.color || '') ? fx.color : '#7aa2ff',
    op: num(fx.op, 0, 100, 60),
    follow: fx.follow !== false,
    burst: false,
  }
}

function normBg(bg) {
  return typeof bg === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(bg) ? bg : null
}

function dshGen(text, d, onFail) {
  fetch('/dsh-ui-studio/ai-dsh', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: text, w: (d && d.w) || 900, h: (d && d.h) || 640 }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) {
      if (!res || !res.ok) { onFail((res && res.message) || 'DSH 通道没有返回结果'); return }
      var els = (res.els || []).map(function (e, i) {
        return Object.assign({}, e, { id: 'g' + Date.now().toString(36) + i, props: e.props || {}, style: e.style || {} })
      })
      if (!els.length) { onFail('DSH 返回了空画布'); return }
      var nShape = els.filter(function (e) { return e.kind === 'shape' && e.props && e.props.shape && e.props.shape !== 'rect' }).length
      var nAnim = els.filter(function (e) { return e.style && e.style.anim }).length
      var pg = res.page || {}
      var fx = pg.fx || null
      var bits = []
      if (nShape) bits.push(nShape + ' 个形状')
      if (nAnim) bits.push(nAnim + ' 个动效')
      if (fx && fx.name) bits.push('背景特效 ' + String(fx.name))
      genIntoNewPage(els, (d && d.w) || 900, (d && d.h) || 640, 'DSH 生成 ' + els.length + ' 个元素' + (bits.length ? '（' + bits.join(' / ') + '）' : '') + '，可继续拖改', fx, pg.bg)
    })
    .catch(function (e) { onFail((e && e.message) || 'DSH 请求失败') })
}

function runGen() {
  var ta = document.querySelector('[data-gen-prompt]')
  var text = ((ta && ta.value) || '').trim()
  if (!text) { tip('先在输入框里写一句你要的界面，再点「生成」'); return }
  var d = docRef.current
  var gmode = genMode()
  var forceLocal = window.__genForceLocal === true
  window.__genForceLocal = false
  if ((gmode === 'dsh' || gmode === 'auto') && !forceLocal) {
    tip(gmode === 'auto' ? '正在用 DSH 模型生成…' : '正在用 DSH 模型生成…')
    dshGen(text, d, function (msg) {
      if (gmode === 'dsh') { tip('DSH 生成失败：' + msg); return }
      window.__genForceLocal = true
      tip('DSH 不可用（' + msg + '）；已改用本机/在线通道')
      runGen()
    })
    return
  }
  var cfg = aiCfg()
  var needProbe = (gmode === 'auto' || gmode === 'local')
  ;(needProbe ? probeLocal() : Promise.resolve('')).then(function (localBase) {
  if ((gmode === 'auto' || gmode === 'local') && localBase) {
    cfg = Object.assign({}, cfg, { url: localBase, model: cfg.model || 'qwen2.5', key: '' })
    tip('已自动改用本机免费服务（' + localBase + '）')
  } else if (gmode === 'local' && !localBase) {
    tip('没探测到本机免费服务（ollama 11434 / LM Studio 1234 / 8080 / 8000）'); return
  } else if (gmode === 'auto') {
    if (!cfg.url || !cfg.model) { tip('本机没有免费服务、DSH 也不可用：请在「接口设置」填在线 API'); return }
    tip('本机没有免费服务，改用「接口设置」里的在线 API')
  }
  if (!cfg.url || !cfg.model) { tip('先在「接口设置」里填接口地址和模型名，再点保存'); return }
  fetch('/dsh-ui-studio/ai', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: text, cfg: cfg, w: d.w || 900, h: d.h || 640 }),
  })
    .then(function (r) { return r.json() })
    .then(function (res) {
      if (!res || !res.ok) { tip('生成失败：' + ((res && res.message) || '未知错误')); return }
      var els = normEls(res.els, d.w || 900, d.h || 640)
      var nShape = els.filter(function (e) { return e.kind === 'shape' && e.props && e.props.shape && e.props.shape !== 'rect' }).length
      var nAnim = els.filter(function (e) { return e.style && e.style.anim }).length
      var pg = res.page || {}
      var bits = []
      if (nShape) bits.push(nShape + ' 个形状')
      if (nAnim) bits.push(nAnim + ' 个动效')
      if (pg.fx && pg.fx.name) bits.push('背景特效 ' + String(pg.fx.name))
      genIntoNewPage(els, d.w || 900, d.h || 640, 'AI 生成 ' + els.length + ' 个元素' + (bits.length ? '（' + bits.join(' / ') + '）' : '') + '，可继续拖改', pg.fx, pg.bg)
    })
    .catch(function (err) { tip('生成失败：' + String((err && err.message) || err)) })
  })
}

function layGroupNew() {
  var ids = (multi && multi.length ? multi.slice() : [])
  if (!ids.length) ids = Array.prototype.map.call(document.querySelectorAll('.uis-lrow.msel[data-lay-el]'), function (n) {
    return n.getAttribute('data-lay-el')
  })
  if (!ids.length) {
    var one = document.querySelector('.uis-lrow.on[data-lay-el]')
    if (one) ids = [one.getAttribute('data-lay-el')]
  }
  if (!ids.length) { ids = [] }
  var gid = 'g_' + Date.now().toString(36)
  var gs0 = docRef.current.layGroups || []
  layerMutate(
    function (els) { return els.map(function (e) { return ids.indexOf(e.id) < 0 ? e : Object.assign({}, e, { layParent: gid }) }) },
    function (gs) { return gs.concat([{ id: gid, name: '组 ' + (gs.length + 1), parent: null, open: true }]) },
  )
  tip('已新建组（' + ids.length + ' 个元素）；点名字可改名，双击组行全选成员')
}

function layGroupToggle(gid) {
  layerMutate(null, function (gs) {
    return gs.map(function (g) { return g.id === gid ? Object.assign({}, g, { open: g.open === false }) : g })
  })
}

function layGroupDelete(gid) {
  var d = docRef.current
  var kids = d.els.filter(function (e) { return e.layParent === gid })
  layerMutate(
    function (els) { return els.map(function (e) { return e.layParent === gid ? Object.assign({}, e, { layParent: null }) : e }) },
    function (gs) {
      return gs.filter(function (g) { return g.id !== gid }).map(function (g) { return g.parent === gid ? Object.assign({}, g, { parent: null }) : g })
    },
  )
  tip('已删除组，' + kids.length + ' 个元素已释放回图层列表（元素本身没删）')
}

function layGroupRename(gid) {
  var g = (docRef.current.layGroups || []).filter(function (x) { return x.id === gid })[0]
  if (!g) return
  askText('组名', g.name, function (name) {
    if (name == null) return
    var nm = String(name).trim().slice(0, 20)
    if (!nm) return
    layerMutate(null, function (gs) { return gs.map(function (x) { return x.id === gid ? Object.assign({}, x, { name: nm }) : x }) })
    tip('组名已改为「' + nm + '」')
  })
}

function layDetach(ids) {
  layerMutate(function (els) { return els.map(function (e) { return ids.indexOf(e.id) < 0 ? e : Object.assign({}, e, { layParent: null }) }) })
  tip('已把 ' + ids.length + ' 个元素移出组')
}

function layGroupSelect(gid) {
  var ids = docRef.current.els.filter(function (e) { return e.layParent === gid }).map(function (e) { return e.id })
  if (!ids.length) { tip('这个组里还没有元素：把图层行拖到组上就能放进去'); return }
  setMulti(ids)
  setSel(ids[0])
  tip('已选中组内 ' + ids.length + ' 个元素（点右边三角只负责展开/收缩）')
}

function layerPutIn(ids, gid) {
  layerMutate(function (els) {
    return els.map(function (e) { return ids.indexOf(e.id) < 0 ? e : Object.assign({}, e, { layParent: gid }) })
  })
  tip('已放入组')
}

function layerMoveGroupTo(gid, target) {
  if (gid === target) return
  layerMutate(null, function (gs) {
    return gs.map(function (g) { return g.id === gid ? Object.assign({}, g, { parent: target }) : g })
  })
  tip('已把组放进另一个组')
}

function layerReorder(ids, targetId, above) {
  layerMutate(function (els) {
    var moving = els.filter(function (e) { return ids.indexOf(e.id) >= 0 })
    var rest = els.filter(function (e) { return ids.indexOf(e.id) < 0 })
    var ti = -1
    rest.forEach(function (e, i) { if (e.id === targetId) ti = i })
    if (ti < 0) return els
    var tp = rest[ti].layParent || null
    moving = moving.map(function (e) { return (e.layParent || null) === tp ? e : Object.assign({}, e, { layParent: tp }) })
    var at = above ? ti + 1 : ti
    return rest.slice(0, at).concat(moving, rest.slice(at))
  })
  tip('已调整图层顺序')
}

function layerBind(aId, bId) {
  var d = docRef.current
  var a = null
  var b = null
  ;(d.els || []).forEach(function (e) { if (e.id === aId) a = e; if (e.id === bId) b = e })
  if (!a || !b || a.id === b.id) return
  if (a.kind === 'group' || b.kind === 'group') { tip('整体里的成员不能再绑定；先解绑再操作'); return }
  if (a.kind === 'container' || b.kind === 'container') { tip('容器不适合绑定成整体，请拖动它的位置'); return }
  var x = Math.min(a.x, b.x)
  var y = Math.min(a.y, b.y)
  var w = Math.max(a.x + a.w, b.x + b.w) - x
  var h = Math.max(a.y + a.h, b.y + b.h) - y
  var kids = [a, b].map(function (e) {
    return Object.assign({}, e, { x: Math.round(e.x - x), y: Math.round(e.y - y), layParent: null })
  })
  var grp = {
    id: 'el-' + Date.now().toString(36),
    kind: 'group',
    name: '整体',
    x: x,
    y: y,
    w: w,
    h: h,
    style: { fillMode: 'none' },
    props: { kids: kids },
  }
  layerMutate(function (els) {
    return els.filter(function (e) { return e.id !== aId && e.id !== bId }).concat([grp])
  })
  tip('拖到元素上＝绑定：两个元素已合成一个整体（图层面板可解绑）')
}

function onLayerDragStart(event) {
  var grow = event.target.closest ? event.target.closest('[data-lay-grp]') : null
  var row = event.target.closest ? event.target.closest('[data-lay-el]') : null
  var payload = null
  if (grow) payload = { group: grow.getAttribute('data-lay-grp') }
  else if (row) {
    var id0 = row.getAttribute('data-lay-el')
    var msel = Array.prototype.map.call(document.querySelectorAll('.uis-lrow.msel[data-lay-el]'), function (n) {
      return n.getAttribute('data-lay-el')
    })
    payload = { els: msel.length > 1 && msel.indexOf(id0) >= 0 ? msel : [id0] }
  } else return
  try { event.dataTransfer.setData('text/plain', JSON.stringify(payload)) } catch (e) {}
  event.dataTransfer.effectAllowed = 'move'
}

function onLayerDragOver(event) {
  var row = event.target.closest ? event.target.closest('[data-lay-el],[data-lay-grp],[data-lay-page]') : null
  if (!row) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
}

function onLayerDrop(event) {
  var row = event.target.closest ? event.target.closest('[data-lay-el]') : null
  var grow = event.target.closest ? event.target.closest('[data-lay-grp]') : null
  var page = event.target.closest ? event.target.closest('[data-lay-page]') : null
  if (!row && !grow && !page) {
    if (event.target.closest && event.target.closest('.uis-lscroll')) {
      var raw0 = ''
      try { raw0 = event.dataTransfer.getData('text/plain') } catch (e2) {}
      var p0 = null
      try { p0 = JSON.parse(raw0) } catch (e3) { p0 = null }
      event.preventDefault()
      if (p0 && p0.els && p0.els.length) layDetach(p0.els)
      return
    }
    return
  }
  event.preventDefault()
  var raw = ''
  try { raw = event.dataTransfer.getData('text/plain') } catch (e) {}
  if (!raw) return
  var payload = null
  try { payload = JSON.parse(raw) } catch (e) { payload = { els: [raw] } }
  if (grow) {
    var gid = grow.getAttribute('data-lay-grp')
    if (payload.group) layerMoveGroupTo(payload.group, gid)
    else if (payload.els && payload.els.length) layerPutIn(payload.els, gid)
    return
  }
  if (row && row.getAttribute('data-lay-page') === docRef.current.pageId) {
    var tgt = row.getAttribute('data-lay-el')
    var rect = row.getBoundingClientRect()
    var mid = rect.top + rect.height / 2
    var nearMid = Math.abs(event.clientY - mid) < rect.height * 0.22
    if (payload.els && payload.els.length === 1 && payload.els[0] !== tgt && nearMid) {
      layerBind(payload.els[0], tgt)
      return
    }
    var above = event.clientY < mid
    if (payload.group) {
      var ids2 = (docRef.current.els || []).filter(function (e) { return e.layParent === payload.group }).map(function (e) { return e.id })
      if (ids2.length) layerReorder(ids2, tgt, above)
      return
    }
    if (payload.els) layerReorder(payload.els, tgt, above)
    return
  }
  if (page) {
    var pid2 = page.getAttribute('data-lay-page')
    if (pid2 && pid2 !== docRef.current.pageId && payload.els && payload.els[0]) moveElToPage(payload.els[0], pid2)
  }
}


// 同页拖拽排序 = 调图层顺序（数组越靠后越在上层）
function moveLayer(srcId, targetId) {
  if (!srcId || !targetId || srcId === targetId) return
  var d = docRef.current
  var from = -1
  var to = -1
  d.els.forEach(function (e, i) {
    if (e.id === srcId) from = i
    if (e.id === targetId) to = i
  })
  if (from < 0 || to < 0) return
  if (d.els[from].kind === 'group') { tip('整体不能调层级（先解绑）'); return }
  pastRef.current.push(JSON.stringify(d))
  if (pastRef.current.length > 50) pastRef.current.shift()
  futureRef.current.length = 0
  var arr = d.els.slice()
  var item = arr.splice(from, 1)[0]
  arr.splice(to, 0, item)
  setDoc(Object.assign({}, d, { els: arr }))
  setDirty(true)
  tip('已调整图层顺序')
}

// 双击图层行改名
function onLayerDblClick(event) {
  var row = event.target.closest ? event.target.closest('[data-lay-ren]') : null
  if (!row) return
  event.stopPropagation()
  var id = row.getAttribute('data-lay-ren')
  var gid0 = row.getAttribute('data-lay-grp')
  if (gid0) {
    if (!(event.target.closest && event.target.closest('.uis-lname'))) { layGroupSelect(gid0); return }
    var g0 = (docRef.current.layGroups || []).filter(function (g) { return g.id === gid0 })[0]
    if (!g0) return
    if (!(event.target.closest && event.target.closest('.uis-lgname'))) {
      layGroupSelect(gid0)
      return
    }
    askText('组名（双击改名）', g0.name || '组', function (gn) {
      if (gn == null) return
      var gname = String(gn).trim().slice(0, 24)
      if (!gname) return
      layerMutate(null, function (gs) {
        return gs.map(function (g) { return g.id === gid0 ? Object.assign({}, g, { name: gname }) : g })
      })
      tip('组名已改为「' + gname + '」')
    })
    return
  }
  var cur = null
  ;(docRef.current.els || []).forEach(function (e) { if (e.id === id) cur = e })
  if (!cur) {
    ;(docRef.current.els || []).forEach(function (e) {
      if (e.kind === 'group' && e.props && e.props.kids) {
        e.props.kids.forEach(function (k) { if (k.id === id) cur = k })
      }
    })
  }
  if (!cur) return
  askText('图层名称（双击改名）', cur.name || '元素', function (nmRaw) {
  if (nmRaw == null) return
  var nm = String(nmRaw).trim().slice(0, 24)
  if (!nm) return
  var host = null
  ;(docRef.current.els || []).forEach(function (e) {
    if (e.id === id) host = e
    if (e.kind === 'group' && e.props && e.props.kids && e.props.kids.some(function (k) { return k.id === id })) host = e
  })
  if (host && host.id !== id) {
    pastRef.current.push(JSON.stringify(docRef.current))
    setDoc(function (prev) {
      return Object.assign({}, prev, {
        els: prev.els.map(function (e) {
          if (e.id !== host.id || !e.props || !e.props.kids) return e
          return Object.assign({}, e, {
            props: Object.assign({}, e.props, {
              kids: e.props.kids.map(function (k) { return k.id === id ? Object.assign({}, k, { name: nm }) : k }),
            }),
          })
        }),
      })
    })
    setDirty(true)
  } else {
    patchEl(id, { name: nm })
  }
  tip('已改名为「' + nm + '」')
  })
}

function onLeftInput(event) {
        var t = event.target
        if (t && t.getAttribute && t.getAttribute('data-animq') != null) setAnimQ(t.value)
        var aiKey = t && t.getAttribute ? t.getAttribute('data-ai') : null
        if (aiKey === 'url' || aiKey === 'model' || aiKey === 'key') AI_DRAFT[aiKey] = t.value
      }

      function applyAnim(id) {
        var el = selEl()
        if (!el) { tip('先在画布上选中一个元素，再点动效'); return }
        var an = ANIM_MAP[id]
        var cus = (docRef.current.anims || []).filter(function (c) { return c.id === id })[0]
        if (!an && !cus) return
        var dur = an ? an.dur : cus.dur
        var animated = docRef.current.els.filter(function (x) { return x.style && x.style.anim }).length
        var style = Object.assign({}, el.style || {}, { anim: id, animDur: dur, animDelay: 0 })
        if (cus) { style.animBase = cus.base; style.animEase = cus.ease || 'ease' }
        patchEl(el.id, { style: style })
        var rec = [id].concat((docRef.current.recentAnims || []).filter(function (x) { return x !== id })).slice(0, 10)
        docPatch({ recentAnims: rec })
        tip('已应用「' + (an ? an.name : cus.name) + '」到 ' + el.name)
        // FR-8e 软提醒：只提醒、不阻止（放在应用提示之后，免得被覆盖）
        if (animated >= 8) setTimeout(function () { tip('这一页已有 ' + animated + ' 个元素带动效，再多容易互相抢注意力；加也可以，随时能移除') }, 700)
      }

      // 点击触发动效：把计数器 +1，元素 key 变化 → 动画从头播
      function playAnim(id) {
        setPlayKey(function (prev) {
          var next = Object.assign({}, prev)
          next[id] = (next[id] || 0) + 1
          return next
        })
      }

      function removeAnim() {
        var el = selEl()
        if (!el) return
        var style = Object.assign({}, el.style || {})
        delete style.anim
        delete style.animBase
        delete style.animDur
        patchEl(el.id, { style: style })
        tip('已移除动效')
      }

      function newAnim() {
        askText('基于哪个内置动效？（可填 id，例如 fadeUp / zoomIn / pulse）', 'fadeUp', function (baseRaw) {
          if (baseRaw == null) return
          var base = String(baseRaw).trim()
          if (!ANIM_MAP[base]) { tip('没有这个动效 id，可填 fadeUp / zoomIn / pulse / float'); return }
          askText('给这个动效起个名字（≤12 字）', ANIM_MAP[base].name + '·自定义', function (nameRaw) {
            if (nameRaw == null) return
            var name = String(nameRaw).trim().slice(0, 12)
            if (!name) return
            askText('时长（毫秒，100–4000）', String(ANIM_MAP[base].dur), function (durS) {
              if (durS == null) return
              var dur = Math.max(100, Math.min(4000, parseInt(durS, 10) || ANIM_MAP[base].dur))
              var c = { id: 'c_' + Date.now().toString(36), name: name, base: base, dur: dur, ease: 'ease' }
              docPatch({ anims: (docRef.current.anims || []).concat([c]) })
              setTab('mine')
              tip('已存进「我的动效」：' + c.name)
            })
          })
        })
      }

      function importAnims() {
        var inp = document.createElement('input')
        inp.type = 'file'
        inp.accept = '.json,application/json'
        inp.setAttribute('data-uis-anim', '1')
        inp.style.display = 'none'
        document.body.appendChild(inp)
        inp.addEventListener('change', function () {
          var f = inp.files && inp.files[0]
          if (!f) { inp.remove(); return }
          var rd = new FileReader()
          rd.onload = function () {
            try {
              var j = JSON.parse(String(rd.result || '{}'))
              var list = (j.anims || j || []).filter(function (c) {
                return c && c.id && c.base && ANIM_MAP[c.base]
              })
              if (!list.length) { tip('动效包里没有可用的自定义动效'); return }
              var have = {}
              ;(docRef.current.anims || []).forEach(function (c) { have[c.id] = 1 })
              var add = list.filter(function (c) { return !have[c.id] })
              docPatch({ anims: (docRef.current.anims || []).concat(add) })
              tip('导入 ' + add.length + ' 个动效')
            } catch (e) {
              tip('导入失败：不是合法的动效包')
            }
          }
          rd.readAsText(f)
          inp.remove()
        })
        inp.click()
      }

      function exportAnims() {
        var list = docRef.current.anims || []
        if (!list.length) { tip('还没有自定义动效可导出'); return }
        var blob = new Blob([JSON.stringify({ app: 'dsh-ui-studio', version: 1, anims: list }, null, 2)], { type: 'application/json' })
        var a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = '动效包-' + list.length + '.json'
        document.body.appendChild(a)
        a.click()
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove() }, 400)
        tip('已导出 ' + list.length + ' 个动效')
      }

      var exp = expS[0]
      var setExp = expS[1]

      // ── 预览模式（成品视角）──────────────────────────────
      function togglePv() {
        var on = !pv
        setPv(on)
        setMenu(null)
        setMarq(null)
        setMulti([])
        setSel(null)
        setEnter(null)
        if (on) {
          setPlaying(true)
          tip('预览模式：只显示成品，点带跳转的按钮可直达；按 Esc 或点右上「退出预览」回来')
        }
      }

      // 预览里点元素：只执行它绑定的「点击跳转」，不做选中/拖动
      function expandPageOf(e) {
        var ex = e && e.expand
        if (!ex || !ex.page) return null
        var ps = (docRef.current.pages || []).filter(function (p) { return p.id === ex.page })
        return ps.length ? ps[0] : null
      }

      function openExpand(e) {
        var pg = expandPageOf(e)
        if (!pg) return false
        var node = document.querySelector('[data-el="' + e.id + '"]')
        var r = node ? node.getBoundingClientRect() : null
        setPvPop({
          page: pg,
          mode: (e.expand && e.expand.mode) || 'dropdown',
          mask: !(e.expand && e.expand.mask === false),
          animIn: (e.expand && e.expand.animIn) || '',
          animOut: (e.expand && e.expand.animOut) || '',
          owner: e.id,
          r: r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null,
        })
        return true
      }

      function animName(id) {
        var a = ANIMS.filter(function (x) { return x[0] === id })[0]
        return a ? { name: 'uis-' + id, dur: a[3] } : null
      }

      function popStyle(p) {
        var pg = p.page || { w: 240, h: 280 }
        var s = { width: pg.w + 'px', height: pg.h + 'px', background: pg.bg || '#ffffff' }
        if (p.mode === 'drawer') {
          s.right = '0px'
          s.top = '0px'
          s.height = '100vh'
        } else if (p.mode === 'sheet') {
          s.left = '50%'
          s.top = '50%'
          s.transform = 'translate(-50%,-50%)'
        } else if (p.r) {
          var left = Math.min(Math.round(p.r.left), Math.max(8, window.innerWidth - pg.w - 8))
          var top = Math.round(p.r.bottom + 6)
          if (top + pg.h > window.innerHeight - 8) top = Math.max(8, Math.round(p.r.top - pg.h - 6))
          s.left = left + 'px'
          s.top = top + 'px'
        }
        var ai = !p.closing && animName(p.animIn)
        var ao = p.closing && animName(p.animOut)
        var an = ai || ao
        if (an) {
          s.animationName = an.name
          s.animationDuration = an.dur + 'ms'
          s.animationFillMode = 'both'
          if (ao) s.animationDirection = 'reverse'
        }
        return s
      }

      function closeExpand() {
        var cur = pvPop
        if (!cur) { setPvPop(null); return }
        var ao = animName(cur.animOut)
        if (ao) {
          setPvPop(Object.assign({}, cur, { closing: true }))
          setTimeout(function () { setPvPop(null) }, Math.min(900, ao.dur))
        } else {
          setPvPop(null)
        }
      }
      function previewAct(e) {
        if (pvPop && pvPop.owner === e.id) { closeExpand(); return }
        if (openExpand(e)) return
        var lk = (e.style || {}).link
        if (!lk || lk.mode === 'none' || !lk.mode) {
          tip('预览模式：这是成品视角，不能编辑。右上「退出预览」回去改')
          return
        }
        if (lk.mode === 'page') {
          if (!lk.page) { tip('这个按钮还没选目标画布'); return }
          switchPage(lk.page)
          tip('已切到「' + ((docRef.current.pages.filter(function (p) { return p.id === lk.page })[0] || {}).name || '目标画布') + '」')
          return
        }
        if (lk.mode === 'url') {
          if (!lk.url) { tip('这个按钮还没填网址'); return }
          try { window.open(lk.url, lk.blank ? '_blank' : '_self') } catch (err) { tip('打开网址失败：' + (err && err.message)) }
          return
        }
        if (lk.mode === 'scroll') {
          var tid = lk.el
          var t = tid ? docRef.current.els.filter(function (x) { return x.id === tid })[0] : null
          if (!t) { tip('滚动目标丢了，请重新选'); return }
          var wrap = document.querySelector('.uis-canvaswrap')
          if (wrap) wrap.scrollTo({ top: Math.max(0, t.y * scaleRef.current - 40), behavior: 'smooth' })
          tip('成品里会滚动到「' + (t.name || '目标元素') + '」')
          return
        }
      }

      function autoSubFolder() {
        var d = new Date()
        function p2(n) { return (n < 10 ? '0' : '') + n }
        return 'UI导出-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes())
      }

      function pickExportDir() {
        tip('正在打开系统文件夹选择…')
        fetch('/dsh-ui-studio/pick-folder', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ dir: exp.dir || '' }),
        })
          .then(function (r) { return r.json() })
          .then(function (j) {
            if (j && j.ok && j.dir) {
              setExp(function (prev) { return Object.assign({}, prev, { dir: j.dir }) })
              tip('导出目录已改为 ' + j.dir)
              return
            }
            if (j && j.code === 'cancelled') return
            if (j && j.code === 'no-native-dialog') {
              tip('这个环境拿不到系统对话框，请直接在上面的输入框里填完整路径', 5000)
              return
            }
            tip('选择目录失败：' + ((j && j.message) || '未知原因'), 5000)
          })
          .catch(function (err) { tip('选择目录失败：' + String((err && err.message) || err), 5000) })
      }

      function openExport() {
        var __mem = ''
        try { __mem = localStorage.getItem('dsh-ui-studio:expdir:v1') || '' } catch (e) {}
        setExp(function (prev) { return Object.assign({}, prev, { open: true, dir: prev.dir || __mem || '', sub: autoSubFolder(), busy: false, msg: '', done: '', total: 0 }) })
        fetch('/dsh-ui-studio/export/info')
          .then(function (r) { return r.json() })
          .then(function (j) {
            if (j && j.ok) setExp(function (prev) { return Object.assign({}, prev, { dir: prev.dir || j.dir }) })
          })
          .catch(function () { /* 宿主没回就手填目录 */ })
      }

      function runExport() {
        if (exp.busy) return
        setExp(function (prev) { return Object.assign({}, prev, { busy: true, msg: '正在打包…', done: '', total: 0 }) })
        var base = syncPages(docRef.current)
        var keepId = base.pageId
        var shots = []
        var chain = Promise.resolve()
        base.pages.forEach(function (p) {
          chain = chain
            .then(function () {
              setDocSilent(withPage(base, p.id))
              return new Promise(function (res) { setTimeout(res, 80) })
            })
            .then(function () {
              return new Promise(function (res) {
                requestAnimationFrame(function () { requestAnimationFrame(res) })
              })
            })
            .then(function () {
              var tmp = withPage(base, p.id)
              shots.push({
                page: p,
                markup: canvasMarkup(tmp, tmp.bgImg && tmp.bgImg.src ? tmp.bgImg.src : ''),
              })
            })
        })
        chain
          .then(function () {
            setDocSilent(withPage(base, keepId))
            return new Promise(function (res) { setTimeout(res, 80) })
          })
          .then(function () { return buildPackage(base, shots, exp.opts) })
          .then(function (files) {
            try {
              var __mb = 0
              files.forEach(function (f) { __mb += (f.text ? f.text.length : 0) + (f.base64 ? Math.round(f.base64.length * 0.75) : 0) })
              __mb = __mb / 1048576
              if (__mb > 15) tip('导出包约 ' + __mb.toFixed(1) + 'MB，超过建议的 15MB：可把背景图/大图改成小图，或减少内联粒子', 6000)
              window.__sizeWarn = __mb
            } catch (e) {}
            var __base = String(exp.dir || '').replace(/[\\/]+$/, '')
            var __sub = exp.sub || autoSubFolder()
            var __target = __base + '/' + __sub
            window.__exportTarget = __target
            return fetch('/dsh-ui-studio/export', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ dir: __target, files: files }),
            })
          })
          .then(function (r) { return r.json() })
          .then(function (j) {
            if (!j || !j.ok) throw new Error((j && j.message) || '宿主返回失败')
            var total = (j.files || []).reduce(function (a, f) { return a + (f.bytes || 0) }, 0)
            var size = total >= 1048576 ? (total / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(total / 1024)) + ' KB'
            try { if (exp.dir) localStorage.setItem('dsh-ui-studio:expdir:v1', exp.dir) } catch (e) {}
            setExp(function (prev) {
              return Object.assign({}, prev, { busy: false, msg: '导出成功：' + j.dir + '（' + j.files.length + ' 个文件 · ' + size + ' · ' + base.pages.length + ' 块画布）', done: j.dir, total: total })
            })
          })
          .catch(function (err) {
            setExp(function (prev) { return Object.assign({}, prev, { busy: false, msg: '导出失败：' + String((err && err.message) || err) }) })
          })
      }
      var selected = selEl()
      // 折线多边形：选中时在画布上显示可拖顶点（顶点 + 每条边的中点“加点”圆点）
      var polyHandles = null
      if (selected && selected.kind === 'shape' && selected.props && selected.props.shape === 'poly') {
        var ppRaw = polyPoints(selected)
        var vSize = Math.max(6, 10 / (scale || 1))
        var mSize = Math.max(5, 8 / (scale || 1))
        var verts = ppRaw.map(function (pt, i) {
          return { i: i, x: selected.x + selected.w * pt[0] / 100, y: selected.y + selected.h * pt[1] / 100 }
        })
        var mids = []
        for (var mi = 0; mi < ppRaw.length; mi++) {
          var pa = ppRaw[mi]
          var pb = ppRaw[(mi + 1) % ppRaw.length]
          mids.push({ i: mi, x: selected.x + selected.w * ((pa[0] + pb[0]) / 2) / 100, y: selected.y + selected.h * ((pa[1] + pb[1]) / 2) / 100 })
        }
        polyHandles = { verts: verts, mids: mids, size: vSize, msize: mSize }
      }
      var presets = [
        ['插件', 900, 640],
        ['桌面', 1440, 900],
        ['Web', 1440, 900],
        ['手机', 390, 844],
      ]
      function setCanvasSize(w, h, key) {
        docPatch({ w: Math.max(240, Math.round(w)), h: Math.max(240, Math.round(h)) }, key)
      }

      function eyeBtn(onPick) {
        return h('button', {
          className: 'uis-drop',
          title: '吸管取色：可从屏幕任意位置吸取颜色',
          onClick: function () {
            var ED = window.EyeDropper
            if (!ED) { tip('当前环境不支持系统吸管（需要 Chromium 95+）'); return }
            try {
              new ED().open().then(function (r) {
                if (r && r.sRGBHex) { onPick(r.sRGBHex); tip('已吸取 ' + r.sRGBHex) }
              })['catch'](function () {})
            } catch (e) { tip('吸管打开失败：' + (e && e.message ? e.message : e)) }
          },
        }, '\u25C9')
      }

      function numField(label, value, onChange, suffix) {
        return h(
          'div',
          { className: 'uis-fld' },
          h('span', null, label),
          h('input', {
            className: 'uis-num',
            value: String(Math.round(value)),
            inputMode: 'numeric',
            onChange: function (event) {
              var v = parseInt(event.target.value.replace(/[^\d-]/g, ''), 10)
              if (!isFinite(v)) return
              onChange(v)
            },
            title: '上下拖动可调数值（左右键微调）',
            'data-scrub': 'scrub-num',
            onPointerDown: function (event) {
              if (event.button !== 0) return
              var input = event.currentTarget
              var startY = event.clientY
              var startV = Math.round(value)
              var moved = false
              function onMove(e2) {
                var dy = startY - e2.clientY
                if (!moved && Math.abs(dy) < 3) return
                moved = true
                input.blur()
                var next = startV + Math.round(dy / 2)
                input.value = String(next)
                pending = next
              }
              var pending = null
              function onUp() {
                window.removeEventListener('pointermove', onMove)
                window.removeEventListener('pointerup', onUp)
                if (moved && pending !== null) onChange(pending)
              }
              window.addEventListener('pointermove', onMove)
              window.addEventListener('pointerup', onUp)
            },
            onClick: function (event) { event.stopPropagation() },
          }),
          h('b', null, suffix || ''),
        )
      }

      // —— P2 样式编辑 ——
      function stylePatch(patch, softKey) {
        var id = selRef.current
        if (!id) return
        var cur = null
        docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
        if (!cur) return
        var next = Object.assign({}, cur.style || {}, patch)
        if (cur.kind === 'group' && cur.props && Array.isArray(cur.props.kids) && (patch.bg !== undefined || patch.color !== undefined || patch.fillMode !== undefined)) {
          var newKids = cur.props.kids.map(function (k) {
            var ks = Object.assign({}, k.style || {})
            if (k.kind === 'divider' || k.kind === 'shape' || k.kind === 'rect') {
              if (patch.bg !== undefined) { ks.bg = patch.bg; ks.fillMode = 'solid' }
            } else if (k.kind === 'text' || k.kind === 'button') {
              if (patch.color !== undefined) ks.color = patch.color
            }
            return Object.assign({}, k, { style: ks })
          })
          var propsNext = Object.assign({}, cur.props, { kids: newKids })
          var key0 = id + '|' + (softKey || '')
          var now0 = Date.now()
          if (softRef.current && softRef.current.key === key0 && now0 - softRef.current.t < 900) {
            rawPatch(id, { style: next, props: propsNext })
          } else {
            patchEl(id, { style: next, props: propsNext })
          }
          softRef.current = { key: key0, t: now0 }
          return
        }
        var key = id + '|' + (softKey || '')
        var now = Date.now()
        if (softRef.current && softRef.current.key === key && now - softRef.current.t < 900) {
          rawPatch(id, { style: next })
        } else {
          patchEl(id, { style: next })
        }
        softRef.current = { key: key, t: now }
      }

      // CR-22：元素内背景特效的增删改（slider 连续调整合并成一步撤销）
      function elFxPatch(patch, softKey) {
        var id = selRef.current
        if (!id) return
        var cur = elById(id)
        if (!cur) return
        var next = patch ? Object.assign({}, cur.fx || elFxDefault(), patch) : null
        var key = id + '|efx|' + (softKey || '')
        var now = Date.now()
        if (softRef.current && softRef.current.key === key && now - softRef.current.t < 900) {
          rawPatch(id, { fx: next })
        } else {
          patchEl(id, { fx: next })
        }
        softRef.current = { key: key, t: now }
      }

      function docPatch(patch, softKey) {
        var key = 'canvas|' + (softKey || '')
        var now = Date.now()
        var soft = softRef.current && softRef.current.key === key && now - softRef.current.t < 900
        if (!soft) {
          pastRef.current.push(JSON.stringify(docRef.current))
          if (pastRef.current.length > 50) pastRef.current.shift()
          futureRef.current.length = 0
        }
        // 必须函数式更新：同一事件里可能刚有 patchEl 入队，用 docRef.current 拼会把它覆盖掉
        setDoc(function (prev) { return Object.assign({}, prev, patch) })
        softRef.current = { key: key, t: now }
        setDirty(true)
      }

      // 改元素文字内容（FR-19）：同一次输入 900ms 内合并成一步撤销
      function propPatch(id, key, val, softKey) {
        var cur = null
        docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
        if (!cur) return
        var next = Object.assign({}, cur.props || {})
        next[key] = val
        var k = id + '|p|' + (softKey || key)
        var now = Date.now()
        if (softRef.current && softRef.current.key === k && now - softRef.current.t < 900) {
          rawPatch(id, { props: next })
        } else {
          patchEl(id, { props: next })
        }
        softRef.current = { key: k, t: now }
      }

      // 画布双击就地改字（FR-19）
      function startEdit(e) {
        var fields = TEXT_FIELDS[e.kind]
        if (!fields || !fields.length) {
          tip('这个元素没有可编辑的文字（先拆开组合件，或换个文字元素）')
          return
        }
        var key = fields[0][1]
        var cur = (e.props || {})[key]
        setEdit({
          id: e.id,
          key: key,
          val: cur == null ? '' : String(cur),
          left: e.x,
          top: e.y,
          w: e.w,
          h: e.h,
          fs: Math.max(11, Math.min(40, (e.style && e.style.fs) || (e.kind === 'button' ? 12 : 14))),
          align: (e.style && e.style.align) === 'center' ? 'center' : 'left',
        })
      }

      // 组合件拆开（FR-20）：按当前 DOM 实际排版换算成独立元素，视觉不变
      function explodeComposite(id) {
        var target = null
        docRef.current.els.forEach(function (x) { if (x.id === id) target = x })
        if (!target) return
        var node = document.querySelector('.uis-el[data-el="' + id + '"]')
        var host = document.querySelector('.uis-canvas')
        if (!node || !host) { tip('找不到这个组合件'); return }
        var sc = scaleRef.current || 1
        var hb = host.getBoundingClientRect()
        function boxOf(n) {
          var r = n.getBoundingClientRect()
          return { x: Math.round((r.left - hb.left) / sc), y: Math.round((r.top - hb.top) / sc), w: Math.max(8, Math.round(r.width / sc)), h: Math.max(8, Math.round(r.height / sc)) }
        }
        var parts = []
        function pushText(sub, b, name, align, color) {
          var cs = getComputedStyle(sub)
          var t = el('text', { text: (sub.textContent || '').trim() || '文字' }, b)
          t.name = name
          t.style = {
            color: color || cs.color,
            fs: Math.max(9, Math.round(parseFloat(cs.fontSize) || 14)),
            fw: parseInt(cs.fontWeight, 10) || 400,
            align: align || 'flex-start',
          }
          parts.push(t)
        }
        function pushShape(sub, b, name, shape) {
          var cs = getComputedStyle(sub)
          var bg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : (cs.backgroundImage && cs.backgroundImage !== 'none' ? '#2f5df0' : '#2f5df0')
          var s = el('shape', { shape: shape || 'round' }, b)
          s.name = name
          s.style = { bg: bg }
          parts.push(s)
        }
        if (target.kind === 'head') {
          // 标题栏的蓝色渐变底要单独留一块，否则拆完只剩白底
          var headBg = el('rect', {}, { x: target.x, y: target.y, w: target.w, h: target.h })
          headBg.name = '标题栏底色'
          headBg.style = { bg: '#2f5fd0', fillMode: 'solid', r: 0 }
          parts.push(headBg)
          node.querySelectorAll('.e-logo').forEach(function (n) {
            pushShape(n, boxOf(n), 'D 徽标', 'round')
            pushText(n, boxOf(n), '徽标字', 'center', 'rgba(255,255,255,.92)')
          })
          node.querySelectorAll('.e-title').forEach(function (n) { pushText(n, boxOf(n), '标题文字') })
          node.querySelectorAll('.e-nav b, .e-nav span').forEach(function (n) { pushText(n, boxOf(n), '导航：' + (n.textContent || '').trim()) })
          node.querySelectorAll('.e-search').forEach(function (n) {
            var b = boxOf(n)
            var r = el('rect', {}, b)
            r.name = '搜索框'
            r.style = { bg: 'rgba(255,255,255,.16)', r: 14 }
            parts.push(r)
            var cs = getComputedStyle(n)
            pushText(n, { x: b.x, y: b.y, w: b.w, h: b.h }, '搜索提示', 'center', cs.color)
          })
          node.querySelectorAll('.e-ava').forEach(function (n) {
            pushShape(n, boxOf(n), '头像', 'round')
            pushText(n, boxOf(n), '头像字', 'center', 'rgba(60,45,10,.9)')
          })
        } else {
          node.querySelectorAll('.it').forEach(function (row) {            var b = boxOf(row)
            var dot = row.querySelector('i')
            var txt = el('text', { text: (row.textContent || '').trim() || '导航' }, { x: b.x + 28, y: b.y, w: Math.max(20, b.w - 28), h: b.h })
            txt.name = '导航：' + (row.textContent || '').trim()
            var cs = getComputedStyle(row)
            txt.style = { color: cs.color, fs: Math.max(9, Math.round(parseFloat(cs.fontSize) || 12)), fw: parseInt(cs.fontWeight, 10) || 400 }
            parts.push(txt)
            if (dot) pushShape(dot, boxOf(dot), '圆点', 'round')
          })
        }
        if (!parts.length) { tip('这块没有可拆的零件'); return }
        pastRef.current.push(JSON.stringify(docRef.current))
        if (pastRef.current.length > 50) pastRef.current.shift()
        futureRef.current.length = 0
        setDoc(function (prev) {
          return Object.assign({}, prev, { els: prev.els.filter(function (x) { return x.id !== id }).concat(parts) })
        })
        setSel(null)
        setDirty(true)
        tip('已拆成 ' + parts.length + ' 个零件（Ctrl+Z 可撤回）')
      }

      function seg(items, active, onPick, cls) {
        return h('div', { className: cls || 'uis-seg' }, items.map(function (it) {
          return h('div', {
            key: it[0],
            className: it[0] === active ? 'on' : '',
            onClick: function (event) { event.stopPropagation(); onPick(it[0]) },
          }, it[1])
        }))
      }

      function openPick(event, value, onChange, key) {
        if (event) event.stopPropagation()
        var r = event && event.currentTarget ? event.currentTarget.getBoundingClientRect() : null
        var w = 210, hh = 250
        var x = r ? Math.max(8, Math.min(r.left, window.innerWidth - w - 10)) : 200
        var y = r ? r.bottom + 8 : 200
        if (y + hh > window.innerHeight - 8) y = Math.max(8, r ? r.top - hh - 8 : 100)
        setPick({ x: x, y: y, value: value || '#ffffff', onChange: onChange, key: (key || 'c') + '|' + (value || '') })
      }

      function commitRecent(c) {
        setRecent(function (prev) {
          var n = [c].concat(prev.filter(function (x) { return x !== c }))
          return n.slice(0, 8)
        })
      }

      function colorField(label, value, onChange, keyHint) {
        var v = value || '#ffffff'
        return h(
          'div',
          { className: 'uis-xrow', key: (keyHint || '') + '|' + label + '|' + v },
          h('span', null, label),
          h('i', {
            className: 'uis-cpk',
            style: { background: /^#[0-9a-fA-F]{6}$/.test(v) ? v : '#ffffff' },
            title: '点开取色（可拖动实时改）',
            onClick: function (event) { openPick(event, v, onChange, keyHint) },
          }),
          h('input', {
            className: 'uis-hex',
            defaultValue: v,
            onBlur: function (event) {
              var t = event.target.value.trim()
              if (/^#[0-9a-fA-F]{6}$/.test(t)) onChange(t.toLowerCase())
              else event.target.value = v
            },
            onKeyDown: function (event) { if (event.key === 'Enter') event.target.blur() },
            onClick: function (event) { event.stopPropagation() },
          }),
        )
      }

      // 文字内容输入（FR-19）：回车或失焦提交，改完进撤销栈
      function textField(label, value, onChange, keyHint) {
        var v = value == null ? '' : String(value)
        return h(
          'div',
          { className: 'uis-xrow', key: (keyHint || '') + '|' + label + '|' + v },
          h('span', null, label),
          h('textarea', {
            className: 'uis-tin uis-tin-multi',
            defaultValue: v,
            rows: 2,
            onBlur: function (event) {
              var t = event.target.value
              if (t !== v) onChange(t)
            },
            onKeyDown: function (event) {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) event.target.blur()
              else if (event.key === 'Escape') { event.target.value = v; event.target.blur() }
            },
            onPointerDown: function (event) { event.stopPropagation() },
            onClick: function (event) { event.stopPropagation() },
          }),
        )
      }

      // 每种元素有哪些“可改的文字段”
      var TEXT_FIELDS = {
        container: [['容器文字', 'text']],
        text: [['内容', 'text']],
        button: [['按钮文字', 'text']],
        badge: [['内容', 'text']],
        chip: [['内容', 'text']],
        h2: [['主标题', 'title'], ['副标题', 'sub']],
        stat: [['标签', 'label'], ['数值', 'value'], ['提示', 'hint']],
        chart: [['标题', 'title']],
        head: [['标题', 'title']],
      }

      function slider(label, value, min, max, step, onChange, unit) {
        return h(
          'div',
          { className: 'uis-xrow' },
          h('span', null, label),
          h('input', {
            className: 'uis-range',
            type: 'range',
            min: min,
            max: max,
            step: step,
            value: value,
            onChange: function (event) { onChange(Number(event.target.value)) },
            onPointerDown: function (event) { event.stopPropagation() },
          }),
          h('b', null, String(value) + (unit || '')),
        )
      }

      var SWATCHES = ['#2f5fd0', '#4f7cff', '#8f6bff', '#22a06b', '#e0b45c', '#e5533d', '#ffffff', '#1c2330', '#7aa2ff', '#14b8a6', '#f472b6', '#94a3b8']

      var right = [
        h(
          'div',
          { className: 'uis-rhead' },
          h('span', null, selected ? selected.name : '未选中'),
          h('small', null, selected ? (KIND[selected.kind] ? KIND[selected.kind].name : selected.kind) + ' · ' + (doc.els.indexOf(selected) + 1) + ' / ' + doc.els.length : '在画布上点一个元素'),
        ),
      ]

      if (selected) {
        var st = selected.style || {}
        var theme = Object.assign({}, THEME_DEF, doc.theme || {})
        var mode = st.fillMode || (st.bg ? 'solid' : 'solid')
        var shapeType = (selected.props && selected.props.shape) || 'rect'
        var hasPolyPts = !!(selected.props && Array.isArray(selected.props.pts) && selected.props.pts.length >= 3)

        // 多选 → 绑定成整体
        if (multi.length >= 2) {
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'bind' },
              h('h4', null, '多选', h('span', null, '已选 ' + multi.length + ' 个')),
              h('div', { className: 'uis-wbtn', onClick: bindSelection }, '绑定成一个整体'),
              h('p', { className: 'uis-note' }, '绑定后它们变成一个元素：一起拖动、一起缩放；要单独改就解绑。'),
            ),
          )
        }

        // 整体（group）：解绑按钮已统一放在图层底部工具条，这里不再重复

        // 位置与尺寸
        right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'pos' },
            h('h4', null, '位置与尺寸', h('span', null, 'px · 实时生效')),
            h(
              'div',
              { className: 'uis-f2' },
              numField('X', selected.x, function (v) {
                patchEl(selected.id, { x: Math.min(Math.max(0, v), Math.max(0, doc.w - selected.w)) })
              }),
              numField('Y', selected.y, function (v) {
                patchEl(selected.id, { y: Math.min(Math.max(0, v), Math.max(0, doc.h - selected.h)) })
              }),
              numField('W', selected.w, function (v) {
                var w = Math.max(8, Math.min(v, Math.max(8, doc.w - selected.x)))
                if (selected.kind === 'group') groupResize(selected, w, selected.h)
                else patchEl(selected.id, { w: w })
              }),
              numField('H', selected.h, function (v) {
                var h = Math.max(8, Math.min(v, Math.max(8, doc.h - selected.y)))
                if (selected.kind === 'group') groupResize(selected, selected.w, h)
                else patchEl(selected.id, { h: h })
              }),
            ),
            h(
              'div',
              { style: { display: 'flex', gap: 8, marginTop: 8 } },
              h('div', {
                className: 'uis-btn',
                style: { flex: 1, justifyContent: 'center' },
                onClick: removeSelected,
              }, '删除元素'),
            ),
          ),
        )

        // 纯文字元素：颜色区直接改字色（FR-6a：文字层）
        var TEXTY = { text: 1, badge: 1, chip: 1 }
        var texty = !!TEXTY[selected.kind]
        if (texty) right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'tcolor' },
            h('h4', null, '文字颜色', h('span', null, '实时生效')),
            h('div', { className: 'uis-swatches' },
              SWATCHES.map(function (c, i) {
                return h('i', {
                  key: i,
                  className: 'uis-sw',
                  style: { background: c },
                  onClick: function (event) { event.stopPropagation(); stylePatch({ color: c, tcolorVar: null }, 'tc' + c) },
                })
              }),
              h('i', {
                className: 'uis-sw more',
                title: '自定义颜色（可拖动）',
                onClick: function (event) { openPick(event, st.color || '#243044', function (c) { stylePatch({ color: c, tcolorVar: null }, 'tcpick') }, 'tcolor') },
              }),
            ),
            colorField('文字色', st.color || '#243044', function (c) { stylePatch({ color: c, tcolorVar: null }, 'tcpick') }),
            h('div', { className: 'uis-xrow' }, h('span', null, '引用主题色')),
            h('div', null,
              [['main', '主色'], ['sub', '次色'], ['bg', '背景'], ['text', '文字']].map(function (it) {
                return h('span', {
                  key: it[0],
                  className: 'uis-chip' + (st.tcolorVar === it[0] ? ' on' : ''),
                  style: { height: '24px', fontSize: '10.5px' },
                  onClick: function (event) { event.stopPropagation(); stylePatch({ tcolorVar: it[0] }, 'tcvar' + it[0]) },
                }, it[1])
              }),
              st.tcolorVar
                ? h('span', {
                    className: 'uis-chip',
                    style: { height: '24px', fontSize: '10.5px' },
                    onClick: function (event) { event.stopPropagation(); stylePatch({ tcolorVar: null, color: theme[st.tcolorVar] }, 'tcvarclear') },
                  }, '改回固定色')
                : null,
            ),
            slider('透明度', st.op == null ? 100 : Math.round(st.op * 100), 0, 100, 1, function (v) {
              stylePatch({ op: v / 100 }, 'op')
            }, '%'),
          ),
        )

        // 颜色与背景（整体元素不适用：它本身透明，颜色由成员各自决定）
        if (!texty) right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'fill' },
            h('h4', null, '颜色与背景', h('span', null, '实时生效')),
            seg(
              [['solid', '纯色'], ['grad', '渐变']],
              mode,
              function (m) { stylePatch({ fillMode: m }, 'fillmode') },
              'uis-mini3',
            ),
            mode === 'solid'
              ? h('div', null,
                  h('div', { className: 'uis-swatches' },
                    SWATCHES.map(function (c, i) {
                      return h('i', {
                        key: i,
                        className: 'uis-sw',
                        style: { background: c },
                        onClick: function (event) { event.stopPropagation(); stylePatch({ bg: c, fillMode: 'solid' }, 'bg' + c) },
                      })
                    }),
                    h('i', {
                      className: 'uis-sw more',
                      title: '自定义颜色（可拖动）',
                      onClick: function (event) { openPick(event, st.bg || '#ffffff', function (c) { stylePatch({ bg: c, fillMode: 'solid' }, 'bgpick') }, 'bg') },
                    }),
                  ),
                  h('div', { className: 'uis-drow' },
              colorField('背景色', st.bg || '#ffffff', function (c) { stylePatch({ bg: c, fillMode: 'solid' }, 'bgpick') }),
              eyeBtn(function (hex) { stylePatch({ bg: hex, fillMode: 'solid' }, 'bgpick') }),
            ),
                )
              : null,
            mode === 'grad'
              ? h('div', null,
                  h('div', { className: 'uis-drow' },
              colorField('色标 1', st.grad1 || '#4f7cff', function (c) { stylePatch({ grad1: c, fillMode: 'grad' }, 'g1') }),
              eyeBtn(function (hex) { stylePatch({ grad1: hex, fillMode: 'grad' }, 'g1') }),
            ),
                  h('div', { className: 'uis-drow' },
              colorField('色标 2', st.grad2 || '#8f6bff', function (c) { stylePatch({ grad2: c, fillMode: 'grad' }, 'g2') }),
              eyeBtn(function (hex) { stylePatch({ grad2: hex, fillMode: 'grad' }, 'g2') }),
            ),
                  slider('角度', st.gradAngle == null ? 135 : st.gradAngle, 0, 360, 5, function (v) {
                    stylePatch({ gradAngle: v, fillMode: 'grad' }, 'gangle')
                  }, '°'),
                )
              : null,
            slider('透明度', st.op == null ? 100 : Math.round(st.op * 100), 0, 100, 1, function (v) {
              stylePatch({ op: v / 100 }, 'op')
            }, '%'),
            h('div', { className: 'uis-note' }, '纯色/渐变作用在元素底板上；卡片、表格、按钮会跟着换底色，文字颜色单独在「文字」里改。'),
            h('div', { className: 'uis-xrow' }, h('span', null, '引用主题色')),
            h('div', null,
              [['main', '主色'], ['sub', '次色'], ['bg', '背景'], ['text', '文字']].map(function (it) {
                return h('span', {
                  key: it[0],
                  className: 'uis-chip' + (st.bgVar === it[0] ? ' on' : ''),
                  style: { height: '24px', fontSize: '10.5px' },
                  onClick: function (event) {
                    event.stopPropagation()
                    stylePatch({ bgVar: it[0], fillMode: 'solid' }, 'bgvar' + it[0])
                  },
                }, it[1])
              }),
              st.bgVar
                ? h('span', {
                    className: 'uis-chip',
                    style: { height: '24px', fontSize: '10.5px' },
                    onClick: function (event) { event.stopPropagation(); stylePatch({ bgVar: null, bg: theme[st.bgVar] }, 'bgvarclear') },
                  }, '改回固定色')
                : null,
            ),
            st.bgVar
              ? h('div', { className: 'uis-note' }, '当前跟随主题色「' + st.bgVar + '」；到「主题色」里改一次，所有引用它的元素一起变。')
              : null,
          ),
        )

        // 文字（无文字的纯图形/装饰元素不显示这块）
        var NO_TEXT = { shape: 1, rect: 1, frame: 1, divider: 1, image: 1, group: 1, container: 1, slot: 1 }
        if (!NO_TEXT[selected.kind]) right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'font' },
            h('h4', null, '文字', h('span', null, KIND[selected.kind] ? KIND[selected.kind].name : '')),
            (TEXT_FIELDS[selected.kind] || []).map(function (ft) {
              var pid = selected.id
              return textField(ft[0], (selected.props || {})[ft[1]], function (v) { propPatch(pid, ft[1], v, 'tf') }, ft[1])
            }),
            h('div', { className: 'uis-note' }, '文字可直接改内容；画布上双击也能就地改（回车提交，Esc 取消）。'),
            slider('字号', st.fs || 13, 8, 48, 1, function (v) { stylePatch({ fs: v }, 'fs') }, 'px'),
            slider('字重', st.fw || 400, 300, 800, 100, function (v) { stylePatch({ fw: v }, 'fw') }, ''),
            slider('行高', st.lh || 1.4, 1, 2.6, 0.1, function (v) { stylePatch({ lh: Math.round(v * 10) / 10 }, 'lh') }, ''),
            seg([['flex-start', '左'], ['center', '中'], ['flex-end', '右']], st.align || 'flex-start', function (v) {
              stylePatch({ align: v }, 'align')
            }, 'uis-mini3'),
            colorField('文字色', st.color || '#243044', function (c) { stylePatch({ color: c }, 'tcolor') }),
            h('div', { className: 'uis-note' }, '文字类元素（文字/按钮/标题）立即生效；表格与卡片的内部小字沿用设计稿默认色。'),
          ),
        )

        // 组合件拆开（FR-20）
        if (selected.kind === 'head' || selected.kind === 'side') {
          var cid = selected.id
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'explode' },
              h('h4', null, '组合件', h('span', null, '拆开后能单独编辑')),
              h('button', { className: 'uis-wbtn', onClick: function (event) { event.stopPropagation(); explodeComposite(cid) } }, '拆成零件'),
              h('div', { className: 'uis-note' }, '拆开后里面的文字、图标、色块都变成独立元素，可单独拖动、改字、改色；Ctrl+Z 可整体退回成组合件。'),
            ),
          )
        }

        // 形状参数（只有形状元素显示）
        if (selected.kind === 'shape') {
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'shape' },
              h('h4', null, '形状', h('span', null, '切换不改变大小')),
              seg(
                [['rect', '矩形'], ['square', '方形'], ['round', '圆形'], ['oval', '椭圆'], ['tri', '三角'], ['trap', '梯形'],
                 ['hex', '六边形'], ['pent', '五边形'], ['diamond', '菱形'], ['star', '五角星'], ['arrow', '箭头'], ['poly', '折线多边形'],
                 ['pill', '胶囊'], ['half', '半圆'], ['quarter', '扇形'], ['ring', '圆环'], ['plus', '十字'], ['star4', '四角星'],
                 ['star6', '六角星'], ['para', '平行四边形'], ['chevron', '折角'], ['triDown', '倒三角'], ['drop', '水滴']],
                shapeType,
                function (v) {
                  var id = selected.id
                  var cur = null
                  docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
                  var nextProps = Object.assign({}, (cur && cur.props) || {}, { shape: v })
                  patchEl(id, { props: nextProps })
                },
                'uis-mini5',
              ),
              shapeType === 'trap'
                ? slider('上底', selected.props && selected.props.topRatio != null ? selected.props.topRatio : 66, 0, 100, 2, function (v) {
                    var id = selected.id
                    var cur = null
                    docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
                    patchEl(id, { props: Object.assign({}, (cur && cur.props) || {}, { topRatio: v }) })
                  }, '%')
                : null,
              shapeType === 'poly'
                ? h(
                    'div',
                    { className: 'uis-polybox' },
                    hasPolyPts
                      ? h('div', { className: 'uis-note' }, '自由折线：' + selected.props.pts.length + ' 个顶点。拖画布上的圆点改形状，点边上的小圆点加顶点，右键圆点删除。')
                      : slider('边数', selected.props && selected.props.sides ? selected.props.sides : 6, 3, 8, 1, function (v) {
                          var id = selected.id
                          var cur = null
                          docRef.current.els.forEach(function (e) { if (e.id === id) cur = e })
                          patchEl(id, { props: Object.assign({}, (cur && cur.props) || {}, { sides: v }) })
                        }, ' 边'),
                    h(
                      'div',
                      { className: 'uis-aitools' },
                      h('button', { onClick: function () { addPolyPoint(selected.id) } }, '＋ 加顶点'),
                      hasPolyPts
                        ? h('button', { onClick: function () { resetPolyPoints(selected.id) } }, '变回规则多边形')
                        : null,
                    ),
                    h('div', { className: 'uis-note' }, '拖动任一顶点就会变成自由折线多边形；至少保留 3 个顶点。'),
                  )
                : null,
              slider('旋转', st.rotate || 0, 0, 360, 5, function (v) { stylePatch({ rotate: v }, 'rot') }, '°'),
              seg([['x', '水平翻转'], ['y', '垂直翻转']], st.flipX ? 'x' : st.flipY ? 'y' : '', function (v) {
                var patch = {}
                if (v === 'x') patch.flipX = !st.flipX
                else patch.flipY = !st.flipY
                if (v === 'x') patch.flipY = false
                else patch.flipX = false
                stylePatch(patch, 'flip' + v)
              }, 'uis-mini2'),
            ),
          )
        }

        // 边框与阴影
        right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'line' },
            h('h4', null, '边框与阴影', h('span', null, 'FR-6a')),
            slider('粗细', st.borderW || 0, 0, 8, 1, function (v) {
              stylePatch({ borderW: v, borderColor: st.borderColor || '#4f7cff', borderStyle: st.borderStyle || 'solid' }, 'bw')
            }, 'px'),
            (st.borderW || 0) > 0
              ? h('div', null,
                  seg([['solid', '实线'], ['dashed', '虚线']], st.borderStyle || 'solid', function (v) {
                    stylePatch({ borderStyle: v }, 'bstyle')
                  }, 'uis-mini2'),
                  colorField('边框色', st.borderColor || '#4f7cff', function (c) { stylePatch({ borderColor: c }, 'bcolor') }),
                )
              : null,
            seg([['none', '无阴影'], ['0 6px 14px rgba(15,30,70,.10)', '轻'], ['0 14px 34px rgba(15,30,70,.20)', '重']], st.shadow || 'none', function (v) {
              stylePatch({ shadow: v === 'none' ? '' : v }, 'shadow')
            }, 'uis-mini3'),
            h('div', { className: 'uis-note' }, '边框画在外框上，不占元素内部；阴影可叠加到渐变元素上。'),
          ),
        )

        // 元素内背景特效（CR-22）
        ;(function () {
          var efxOn = !!(selected.fx && selected.fx.name)
          var efx = selected.fx || elFxDefault('particle')
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'efx' },
              h('h4', null, '元素背景特效', h('span', null, efxOn ? '已开启 · 元素内' : 'FR-18 · 元素内')),
              h('div', { className: 'uis-fxg' },
                FX_NAMES.map(function (it) {
                  return h('div', {
                    key: it[0],
                    className: efxOn && efx.name === it[0] ? 'on' : '',
                    onClick: function (event) {
                      event.stopPropagation()
                      var same = efxOn && efx.name === it[0]
                      elFxPatch(same ? null : Object.assign({}, efx, { name: it[0] }), 'fxname')
                      tip(same ? '已关闭这个元素的背景特效' : '已加「' + it[1] + '」：只在这个元素内部显示')
                    },
                  }, it[1])
                }),
              ),
              efxOn
                ? slider('数量', efx.count == null ? 40 : efx.count, 6, 120, 1, function (v) { elFxPatch({ count: v }, 'fxcount') }, '')
                : null,
              efxOn
                ? slider('速度', efx.speed == null ? 60 : efx.speed, 0, 120, 1, function (v) { elFxPatch({ speed: v }, 'fxspeed') }, '')
                : null,
              efxOn
                ? slider('尺寸', efx.size == null ? 3 : efx.size, 1, 8, 0.5, function (v) { elFxPatch({ size: v }, 'fxsize') }, 'px')
                : null,
              efxOn
                ? slider('浓度', efx.op == null ? 60 : efx.op, 10, 100, 1, function (v) { elFxPatch({ op: v }, 'fxop') }, '%')
                : null,
              efxOn
                ? colorField('粒子色', efx.color || '#7aa2ff', function (c) { elFxPatch({ color: c }, 'fxcolor') })
                : null,
              efxOn
                ? seg([['follow', '跟随吸引'], ['burst', '点击爆发']], efx.follow ? 'follow' : 'burst', function (k) {
                    if (k === 'follow') elFxPatch({ follow: !efx.follow }, 'fxfollow')
                    else elFxPatch({ burst: !efx.burst }, 'fxburst')
                  }, 'uis-mini2')
                : null,
              h('div', { className: 'uis-note' }, efxOn
                ? '特效只画在这个元素内部，按元素的圆角/形状裁剪；文字、图片等内容显示在特效上层。点同一个特效可关闭。'
                : '点上面的特效给这个元素加；只在元素内部显示，不影响画布其它地方。'),
            ),
          )
        })()

        // 点击跳转（FR-17）
        ;(function () {
          var lk = st.link || { mode: 'none' }
          var mode = lk.mode || 'none'
          var pages = syncPages(doc).pages || []
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'link' },
              h('h4', null, '点击跳转', h('span', null, 'FR-17 · 导出后生效')),
              seg(
                [['none', '无'], ['page', '切画布'], ['modal', '打开弹窗'], ['url', '开网址'], ['scroll', '滚动到']],
                mode,
                function (v) {
                  if (v === 'none') stylePatch({ link: { mode: 'none' } }, 'lk')
                  else if (v === 'page') {
                    var first = pages.filter(function (p) { return p.id !== doc.pageId })[0] || pages[0]
                    stylePatch({ link: Object.assign({}, lk, { mode: 'page', page: lk.page || (first && first.id) || '' }) }, 'lk')
                  } else if (v === 'modal') {
                    var __mods = pages.filter(function (p) { return p.modal })
                    stylePatch({ link: Object.assign({}, lk, { mode: 'modal', modal: lk.modal || (__mods[0] && __mods[0].id) || '' }) }, 'lk')
                  } else if (v === 'url') stylePatch({ link: Object.assign({}, lk, { mode: 'url', url: lk.url || 'https://' }) }, 'lk')
                  else stylePatch({ link: Object.assign({}, lk, { mode: 'scroll', el: lk.el || '' }) }, 'lk')
                },
                'uis-mini5',
              ),
              mode === 'none'
                ? null
                : h('div', { className: 'uis-note', style: { marginTop: '8px' } }, '什么时候跳'),
              mode === 'none'
                ? null
                : seg([['click', '点一次'], ['clicks', '连点 N 次']], lk.on || 'click', function (v) { stylePatch({ link: Object.assign({}, lk, { on: v }) }, 'lkon') }, 'uis-mini2'),
              mode === 'none' || (lk.on || 'click') !== 'clicks'
                ? null
                : h(
                    'div',
                    { className: 'uis-xrow' },
                    h('span', null, '累计点满'),
                    h('input', { className: 'uis-hex', style: { width: '56px' }, type: 'number', min: 2, max: 20, step: 1, value: (lk.n || 3), onChange: function (ev) { var v = Math.max(2, Math.min(20, Number(ev.target.value) || 3)); stylePatch({ link: Object.assign({}, lk, { n: v }) }, 'lkn') } }),
                    h('span', null, '次再执行'),
                  ),
              mode === 'page'
                ? h(
                    'select',
                    {
                      className: 'uis-sel',
                      value: lk.page || '',
                      onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { page: event.target.value }) }, 'lk') },
                    },
                    pages.map(function (p) {
                      return h('option', { key: p.id, value: p.id }, (p.name || '画布') + ' · ' + p.w + '×' + p.h)
                    }),
                  )
                : null,
              mode === 'modal'
                ? (function () {
                    var __mods2 = pages.filter(function (p) { return p.modal })
                    if (!__mods2.length) return h('div', { className: 'uis-note', style: { marginTop: '8px' } }, '还没有弹窗，点顶栏「＋ 新建弹窗」先做一个')
                    return h(
                      'select',
                      {
                        className: 'uis-sel',
                        value: lk.modal || '',
                        onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { modal: event.target.value }) }, 'lk') },
                      },
                      __mods2.map(function (p) {
                        return h('option', { key: p.id, value: p.id }, (p.name || '弹窗') + ' · ' + p.w + '×' + p.h)
                      }),
                    )
                  })()
                : null,
              mode === 'url'
                ? h('input', {
                    className: 'uis-hex',
                    defaultValue: lk.url || 'https://',
                    placeholder: 'https://…',
                    onBlur: function (event) { stylePatch({ link: Object.assign({}, lk, { url: event.target.value.trim() }) }, 'lk') },
                    onKeyDown: function (event) { if (event.key === 'Enter') event.target.blur() },
                  })
                : null,
              mode === 'scroll'
                ? h(
                    'select',
                    {
                      className: 'uis-sel',
                      value: lk.el || '',
                      onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { el: event.target.value }) }, 'lk') },
                    },
                    h('option', { value: '' }, '（选择同页元素）'),
                    doc.els.map(function (e) {
                      return h('option', { key: e.id, value: e.id }, e.name)
                    }),
                  )
                : null,
              mode === 'url'
                ? h('label', { className: 'uis-chk' },
                    h('input', {
                      type: 'checkbox',
                      checked: !!lk.blank,
                      onChange: function (event) { stylePatch({ link: Object.assign({}, lk, { blank: event.target.checked }) }, 'lk') },
                    }),
                    '在新窗口打开',
                  )
                : null,
              h('div', { className: 'uis-note' }, mode === 'none' ? '选一种行为：切到另一块画布、打开网址、或滚动到本页某个元素。' : '导出包里这块元素会变成可点击；编辑器里点它只是选中。'),
            ),
          )
        })()

        // 容器排版（只对容器显示）
        if (selected.kind === 'container') {
          var cp = selected.props || {}
          var cid = selected.id
          function cpatch(patch) {
            pastRef.current.push(JSON.stringify(docRef.current))
            if (pastRef.current.length > 50) pastRef.current.shift()
            futureRef.current.length = 0
            var next = docRef.current.els.map(function (e) {
              return e.id === cid ? Object.assign({}, e, { props: Object.assign({}, e.props || {}, patch) }) : e
            })
            setDoc(Object.assign({}, docRef.current, { els: layoutIn(next, cid) }))
            setDirty(true)
          }
          var kidCount = doc.els.filter(function (e) { return e.parent === cid }).length
          var isCol = cp.dir === 'col'
          function pickFillImage() {
            var input = document.createElement('input')
            input.type = 'file'
            input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
            input.style.display = 'none'
            input.setAttribute('data-uis-pick', '1')
            document.body.appendChild(input)
            input.onchange = function () {
              var file = input.files && input.files[0]
              if (!file) { input.remove(); return }
              if (file.size > 1.5 * 1024 * 1024) {
                tip('图片 ' + (file.size / 1048576).toFixed(1) + 'MB 太大（上限 1.5MB）：先压缩')
                input.remove()
                return
              }
              var reader = new FileReader()
              reader.onload = function () {
                cpatch({ img: String(reader.result), fill: 'image' })
                tip('图片已填入容器（' + (file.size / 1024).toFixed(0) + 'KB），可再往里放文字')
                input.remove()
              }
              reader.readAsDataURL(file)
            }
            input.click()
          }
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'fill' },
              h('h4', null, '容器填充', h('span', null, '空白 / 图片 / 文字')),
              seg([['none', '空白'], ['image', '图片'], ['text', '文字']], cp.fill === 'slot' ? 'text' : (cp.fill || 'none'), function (v) { cpatch({ fill: v }) }, 'uis-mini3'),
              (cp.fill === 'image')
                ? h('div', {
                    className: 'uis-btn',
                    style: { height: '28px', marginTop: '6px' },
                    onClick: function (event) { event.stopPropagation(); pickFillImage() },
                  }, cp.img ? '更换图片' : '上传图片')
                : null,
              ((cp.fill === 'text' || cp.fill === 'slot'))
                ? textField('容器文字', cp.text || '', function (v) { propPatch(cid, 'text', v, 'conttext') }, 'text')
                : null,
              h('div', { className: 'uis-note' }, '容器是个空框：铺一张图、或直接写字；选「文字」时双击容器就能改，默认是空的。'),
            ),
          )
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'layout' },
              h('h4', null, '容器排版', h('span', null, 'FR-5 · ' + kidCount + ' 个子元素')),
              seg([['row', '横排'], ['col', '纵排'], ['grid', '等分网格']], cp.dir || 'row', function (v) { cpatch({ dir: v }) }, 'uis-mini3'),
              slider('间距', cp.gap == null ? 12 : cp.gap, 0, 60, 1, function (v) { cpatch({ gap: v }) }, 'px'),
              slider('内边距', cp.pad == null ? 12 : cp.pad, 0, 40, 1, function (v) { cpatch({ pad: v }) }, 'px'),
              seg([['start', isCol ? '靠上' : '靠左'], ['center', '居中'], ['end', isCol ? '靠下' : '靠右']], cp.align || 'start', function (v) { cpatch({ align: v }) }, 'uis-mini3'),
              (cp.dir || 'row') === 'row'
                ? seg([['off', '不换行'], ['on', '换行']], cp.wrap ? 'on' : 'off', function (v) { cpatch({ wrap: v === 'on' }) }, 'uis-mini2')
                : null,
              kidCount
                ? h('div', {
                    className: 'uis-btn', style: { height: '28px', marginTop: '4px' },
                    onClick: function (event) {
                      event.stopPropagation()
                      pastRef.current.push(JSON.stringify(docRef.current))
                      var next = docRef.current.els.map(function (e) { return e.parent === cid ? Object.assign({}, e, { parent: null }) : e })
                      setDoc(Object.assign({}, docRef.current, { els: next }))
                      setDirty(true)
                      tip('已取出 ' + kidCount + ' 个元素，恢复自由摆放')
                    },
                  }, '取出全部子元素')
                : null,
              h('div', { className: 'uis-note' }, '把元素拖进容器框就会自动排进去（按拖入顺序）；拖出框外恢复自由摆放。容器移动时子元素跟着走。'),
            ),
          )
        }

        // CR-10：点击展开（预设「菜单按钮」这类可展开元素）
        if (selected.kind !== 'group' || (selected.props && selected.props.expandable)) {
          var exOwner = selected
          var ex = selected.expand || null
          var EXP_DEF = { dropdown: [240, 280], drawer: [320, 640], sheet: [480, 320] }
          function exPatch(patch) {
            pastRef.current.push(JSON.stringify(docRef.current))
            if (pastRef.current.length > 50) pastRef.current.shift()
            futureRef.current.length = 0
            var base = Object.assign({ mode: 'dropdown', mask: true, animIn: 'fadeIn', animOut: 'fadeIn' }, (exOwner.expand || {}), patch)
            var next = docRef.current.els.map(function (e) { return e.id === exOwner.id ? Object.assign({}, e, { expand: base }) : e })
            setDoc(Object.assign({}, docRef.current, { els: next }))
            setDirty(true)
          }
          function newExpandPanel() {
            var m = (exOwner.expand && exOwner.expand.mode) || 'dropdown'
            var sz = EXP_DEF[m] || EXP_DEF.dropdown
            var pid = 'p' + Date.now().toString(36)
            var page = {
              id: pid,
              name: (exOwner.name || '菜单按钮') + ' 面板',
              w: sz[0],
              h: m === 'drawer' ? Math.round(docRef.current.h) : sz[1],
              els: [],
              bg: '#ffffff',
              bgImg: null,
              fx: null,
              auto: null,
            }
            var synced = syncPages(docRef.current)
            var base = Object.assign({ mode: m, mask: true, animIn: 'fadeIn', animOut: 'fadeIn' }, (exOwner.expand || {}), { page: pid })
            var next = docRef.current.els.map(function (e) { return e.id === exOwner.id ? Object.assign({}, e, { expand: base }) : e })
            pastRef.current.push(JSON.stringify(docRef.current))
            setDoc(Object.assign({}, synced, { els: next, pages: (synced.pages || []).concat([page]) }))
            setDirty(true)
            tip('已新建展开面板「' + page.name + '」（' + page.w + '×' + page.h + '），点「编辑展开内容」进去设计')
          }
          function unbindExpand() {
            pastRef.current.push(JSON.stringify(docRef.current))
            var next = docRef.current.els.map(function (e) {
              if (e.id !== exOwner.id) return e
              var cp2 = Object.assign({}, e)
              delete cp2.expand
              return cp2
            })
            setDoc(Object.assign({}, docRef.current, { els: next }))
            setDirty(true)
            tip('已解绑：这个按钮现在点了不展开（面板还留在画布页签里）')
          }
          function animRow(label, value, onChange) {
            return h(
              'label',
              { className: 'uis-xrow', key: 'exanim-' + label },
              h('span', null, label),
              h(
                'select',
                {
                  className: 'uis-select2',
                  value: value || '',
                  onChange: function (event) { event.stopPropagation(); onChange(event.target.value) },
                  onPointerDown: function (event) { event.stopPropagation() },
                },
                h('option', { value: '' }, '无（直接出现）'),
                ANIMS.map(function (a) { return h('option', { value: a[0] }, a[1]) }),
              ),
            )
          }
          var panelName = ''
          ;(doc.pages || []).forEach(function (p) { if (ex && p.id === ex.page) panelName = p.name })
          var exMode = (ex && ex.mode) || 'dropdown'
          var exMask = !(ex && ex.mask === false)
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'expand' },
              h('h4', null, '点击展开', h('span', null, 'CR-10 · 面板可编辑')),
              h('div', { className: 'uis-note' }, ex && ex.page
                ? '已绑定面板：' + panelName
                : '还没绑定面板：点下面按钮新建一个，再把要显示的内容放进去。'),
              h(
                'div',
                {
                  className: 'uis-btn',
                  style: { height: '28px', marginTop: '4px' },
                  onClick: function (event) {
                    event.stopPropagation()
                    if (exOwner.expand && exOwner.expand.page) {
                      switchPage(exOwner.expand.page)
                      tip('正在编辑展开面板：画布上放的东西就是弹出后看到的内容')
                    } else {
                      newExpandPanel()
                    }
                  },
                },
                ex && ex.page ? '编辑展开内容' : '新建展开面板',
              ),
              (ex && ex.page)
                ? h('div', {
                    className: 'uis-btn',
                    style: { height: '26px', marginTop: '4px' },
                    onClick: function (event) { event.stopPropagation(); unbindExpand() },
                  }, '解绑展开面板')
                : null,
              seg([['dropdown', '下拉'], ['drawer', '右抽屉'], ['sheet', '居中弹层']], exMode, function (v) { exPatch({ mode: v }) }, 'uis-mini3'),
              seg([['on', '遮罩 开'], ['off', '遮罩 关']], exMask ? 'on' : 'off', function (v) { exPatch({ mask: v === 'on' }) }, 'uis-mini2'),
              animRow('展开动效', ex && ex.animIn, function (v) { exPatch({ animIn: v }) }),
              animRow('关闭动效', ex && ex.animOut, function (v) { exPatch({ animOut: v }) }),
              h('div', { className: 'uis-note' }, '动效直接取自动效库（61 种）；关闭支持「点遮罩」和「再点一次这个按钮」两种。预览里能看到真实效果，导出后同样可用。'),
            ),
          )
        }

        // 按钮四态（只对按钮显示）
        if (selected.kind === 'button') {
          var sts = st.states || {}
          var cur = preview === 'base' ? { bg: st.bg || '#2f5df0', color: st.color || '#ffffff', scale: 1 } : (sts[preview] || {})
          function patchState(patch, key) {
            if (preview === 'base') {
              var basePatch = {}
              if (patch.bg != null) basePatch.bg = patch.bg
              if (patch.color != null) basePatch.color = patch.color
              if (patch.scale != null) basePatch.scale = patch.scale
              stylePatch(basePatch, key)
              return
            }
            var next = Object.assign({}, sts)
            next[preview] = Object.assign({}, next[preview] || {}, patch)
            stylePatch({ states: next }, key)
          }
          right.push(
            h(
              'div',
              { className: 'uis-sect', key: 'states' },
              h('h4', null, '按钮四态', h('span', null, 'FR-6b · 预览只影响本元素')),
              seg([['base', '普通'], ['hover', '悬停'], ['active', '按下'], ['disabled', '禁用']], preview, function (v) { setPreview(v) }, 'uis-mini3'),
              colorField('背景色', cur.bg || '#2f5df0', function (c) { patchState({ bg: c }, preview + 'bg') }, 'st' + preview),
              colorField('文字色', cur.color || '#ffffff', function (c) { patchState({ color: c }, preview + 'tc') }, 'st' + preview),
              slider('缩放', cur.scale == null ? 1 : Math.round(cur.scale * 100), 80, 110, 1, function (v) { patchState({ scale: v / 100 }, preview + 'sc') }, '%'),
              seg(SHADOWS.map(function (x) { return [x[0], x[1]] }), cur.shadow || 'none', function (v) {
                patchState({ shadow: v === 'none' ? '' : v }, preview + 'sh')
              }, 'uis-mini3'),
              h('div', { className: 'uis-note' }, preview === 'base'
                ? '普通态就是按钮现在的样式；切到悬停/按下/禁用改的是那三个状态的覆盖值（没改过的状态看起来与普通态一样）。'
                : '正在预览「' + ({ hover: '悬停', active: '按下', disabled: '禁用' }[preview]) + '」态：画布上这个按钮已套用该状态；如果这态还没设过值，看起来会和普通态一样。'),
            ),
          )
        }
      } else {
        var fx = doc.fx || fxDefault('particle')
        var bgImg = doc.bgImg || null
        var themeAll = Object.assign({}, THEME_DEF, doc.theme || {})
        function themePatch(k, c) {
          var next = Object.assign({}, THEME_DEF, doc.theme || {})
          next[k] = c
          docPatch({ theme: next }, 'theme' + k)
        }

        function pickImage() {
          var input = document.createElement('input')
          input.type = 'file'
          input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
          input.style.display = 'none'
          input.setAttribute('data-uis-pick', '1')
          document.body.appendChild(input)
          input.onchange = function () {
            var file = input.files && input.files[0]
            if (!file) { input.remove(); return }
            if (file.size > 1.5 * 1024 * 1024) {
              tip('图片 ' + (file.size / 1048576).toFixed(1) + 'MB 太大（上限 1.5MB）：先压缩，或等 P3 外置 assets/')
              return
            }
            var reader = new FileReader()
            reader.onload = function () {
              docPatch({ bgImg: { src: String(reader.result), fit: 'cover', blur: 0, dim: 0 } }, 'bgimg')
              tip('背景图已加入（' + (file.size / 1024).toFixed(0) + 'KB）')
            }
            reader.readAsDataURL(file)
          }
          input.click()
        }
        right.push(
          h(
            'div',
            { className: 'uis-sect', key: 'canvasbg' },
            h('h4', null, '画布背景', h('span', null, doc.w + ' × ' + doc.h)),
            h('div', { className: 'uis-drow' },
              colorField('背景色', doc.bg || '#ffffff', function (c) { docPatch({ bg: c }, 'cbg') }),
h('button', {
              className: 'uis-drop',
              title: '吸管取色：可从屏幕任意位置吸取颜色',
              onClick: function () {
                var ED = window.EyeDropper
                if (!ED) { tip('当前环境不支持系统吸管（需要 Chromium 95+）'); return }
                try {
                  new ED().open().then(function (r) {
                    if (r && r.sRGBHex) { docPatch({ bg: r.sRGBHex }, 'cbg'); tip('已吸取 ' + r.sRGBHex)
                    }
                  })['catch'](function () {})
                } catch (e) { tip('吸管打开失败：' + (e && e.message ? e.message : e)) }
              },
            }, '\u25C9'),
            ),
            h('div', { className: 'uis-swatches' },
              ['#ffffff', '#f6f8fc', '#eef3ff', '#0f1420', '#141a26', '#1c2330'].map(function (c, i) {
                return h('i', { key: i, className: 'uis-sw', style: { background: c }, onClick: function (event) { event.stopPropagation(); docPatch({ bg: c }, 'cbg' + c) } })
              }),
            ),
            h('div', { className: 'uis-note' }, '点空白处即可改画布；点元素则改元素自己的颜色。'),
          ),
          h(
            'div',
            { className: 'uis-sect', key: 'autojump' },
            h('h4', null, '本页自动跳转', h('span', null, 'FR-17 · 进入 N 秒')),
            h(
              'div',
              { className: 'uis-xrow' },
              h('input', { className: 'uis-hex', style: { width: '56px' }, type: 'number', min: 0, max: 120, step: 1, value: ((doc.auto && doc.auto.sec) || 0), onChange: function (ev) { var v = Math.max(0, Math.min(120, Number(ev.target.value) || 0)); docPatch({ auto: Object.assign({}, doc.auto || {}, { sec: v }) }, 'autosec') } }),
              h('span', null, '秒后跳到'),
              h(
                'select',
                { className: 'uis-sel', value: ((doc.auto && doc.auto.to) || ''), onChange: function (ev) { docPatch({ auto: Object.assign({}, doc.auto || {}, { to: ev.target.value }) }, 'autoto') } },
                h('option', { value: '' }, '（选择目标页）'),
                syncPages(doc).pages.map(function (q) { return h('option', { key: q.id, value: q.id }, q.name || '画布') }),
              ),
            ),
            h('div', { className: 'uis-note' }, '0 秒 = 不自动跳；只在导出后生效，编辑器里不会自己跳。'),
          ),
          h(
            'div',
            { className: 'uis-sect', key: 'bgimg' },
            h('h4', null, '背景图', h('span', null, 'FR-6a')),
            h('div', { className: 'uis-xrow' },
              h('span', null, bgImg ? '已设置背景图' : '未设置'),
              h('div', {
                className: 'uis-btn', style: { marginLeft: 'auto', height: '26px' },
                onClick: function (event) { event.stopPropagation(); pickImage() },
              }, bgImg ? '更换图片' : '上传图片'),
              bgImg ? h('div', {
                className: 'uis-btn', style: { height: '26px', marginLeft: '6px' },
                onClick: function (event) { event.stopPropagation(); docPatch({ bgImg: null }, 'bgimgclear') },
              }, '移除') : null,
            ),
            bgImg ? seg([['cover', '铺满'], ['tile', '平铺'], ['center', '居中']], bgImg.fit || 'cover', function (v) {
              docPatch({ bgImg: Object.assign({}, bgImg, { fit: v }) }, 'bgfit')
            }, 'uis-mini3') : null,
            bgImg ? slider('模糊', bgImg.blur || 0, 0, 16, 1, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { blur: v }) }, 'bgblur') }, 'px') : null,
            bgImg ? slider('明暗', bgImg.dim || 0, 0, 70, 1, function (v) { docPatch({ bgImg: Object.assign({}, bgImg, { dim: v }) }, 'bgdim') }, '%') : null,
            h('div', { className: 'uis-note' }, '图片会内联进项目（≤1.5MB）；更大的素材在 P3 导出时改为外置 assets/。'),
          ),
          h(
            'div',
            { className: 'uis-sect', key: 'theme' },
            h('h4', null, '主题色', h('span', null, 'FR-14 · 改一处全变')),
            colorField('主色', themeAll.main, function (c) { themePatch('main', c) }),
            colorField('次色', themeAll.sub, function (c) { themePatch('sub', c) }),
            colorField('背景', themeAll.bg, function (c) { themePatch('bg', c) }),
            colorField('文字', themeAll.text, function (c) { themePatch('text', c) }),
            h('div', { className: 'uis-note' }, '元素在「颜色与背景 → 引用主题色」里绑定；改这里的色值，所有引用它的元素一起变。导出时附主题清单。'),
          ),
          h(
            'div',
            { className: 'uis-sect', key: 'fx' },
            h('h4', null, '背景特效', h('span', null, 'Canvas 2D · 独立层')),
            h('div', { className: 'uis-fxg' },
              FX_NAMES.map(function (it) {
                return h('div', {
                  key: it[0],
                  className: doc.fx && doc.fx.name === it[0] ? 'on' : '',
                  onClick: function (event) {
                    event.stopPropagation()
                    var same = doc.fx && doc.fx.name === it[0]
                    docPatch({ fx: same ? null : Object.assign({}, fx, { name: it[0] }) }, 'fxname')
                  },
                }, it[1])
              }),
            ),
            slider('数量', fx.count == null ? 72 : fx.count, 6, 120, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { count: v }) }, 'fxcount') }, ''),
            slider('速度', fx.speed == null ? 60 : fx.speed, 0, 120, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { speed: v }) }, 'fxspeed') }, ''),
            slider('尺寸', fx.size == null ? 3 : fx.size, 1, 8, 0.5, function (v) { docPatch({ fx: Object.assign({}, fx, { size: v }) }, 'fxsize') }, 'px'),
            slider('特效缩放', fx.scl == null ? 100 : fx.scl, 50, 200, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { scl: v }) }, 'fxscl') }, '%'),
            slider('展开', fx.spread == null ? 50 : fx.spread, 0, 100, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { spread: v }) }, 'fxspread') }, '%'),
            slider('浓度', fx.op == null ? 60 : fx.op, 10, 100, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { op: v }) }, 'fxop') }, '%'),
            colorField('粒子色', fx.color || '#7aa2ff', function (c) { docPatch({ fx: Object.assign({}, fx, { color: c }) }, 'fxcolor') }),
            seg([['follow', '跟随吸引'], ['burst', '点击爆发']], fx.follow ? 'follow' : 'burst', function (k) {
              if (k === 'follow') docPatch({ fx: Object.assign({}, fx, { follow: !fx.follow }) }, 'fxfollow')
              else docPatch({ fx: Object.assign({}, fx, { burst: !fx.burst }) }, 'fxburst')
            }, 'uis-mini2'),
          ),
        )
      }

      right.push(
        h(
          'div',
          { className: 'uis-sect', key: 'anim' },
          h('h4', null, '动效', h('span', null, selected && selected.style && selected.style.anim ? '已应用 1 个' : '库 ' + ANIMS.length + ' 种')),
          selected && selected.style && selected.style.anim
            ? h(
                'div',
                { className: 'uis-animrow' },
                h(
                  'b',
                  { style: { fontWeight: 500 } },
                  (function () {
                    var a = ANIM_MAP[selected.style.anim]
                    var c = (doc.anims || []).filter(function (x) { return x.id === selected.style.anim })[0]
                    return a ? a.name : c ? c.name : selected.style.anim
                  })(),
                ),
                h('input', { className: 'uis-hex', style: { width: '56px', height: '24px' }, type: 'number', min: 100, max: 4000, step: 50, value: (selected.style.animDur || 600), onChange: function (ev) { var v = Math.max(100, Math.min(4000, Number(ev.target.value) || 600)); stylePatch({ animDur: v }, 'adur') } }),
                h('span', null, 'ms'),
                h('input', { className: 'uis-hex', style: { width: '50px', height: '24px' }, type: 'number', min: 0, max: 3000, step: 50, value: (selected.style.animDelay || 0), onChange: function (ev) { var v = Math.max(0, Math.min(3000, Number(ev.target.value) || 0)); stylePatch({ animDelay: v }, 'adelay') } }),
                h('span', null, '延迟ms'),
              )
            : null,
          selected && selected.style && selected.style.anim
            ? h('div', { className: 'uis-note', style: { marginTop: '6px' } }, '什么时候播（可同时开）')
            : null,
          selected && selected.style && selected.style.anim
            ? h(
                'div',
                { className: 'uis-tglrow' },
                h(
                  'button',
                  {
                    className: 'uis-tgl' + (selected.style.animEnter !== false ? ' on' : ''),
                    onClick: function () {
                      var en = selected.style.animEnter !== false
                      var ck = !!selected.style.animClick
                      if (en && !ck) return tip('至少要保留一种播放时机；两种都不要就点「移除动效」')
                      stylePatch({ animEnter: !en }, 'aent')
                    },
                  },
                  '进入时播放',
                ),
                h(
                  'button',
                  {
                    className: 'uis-tgl' + (selected.style.animClick ? ' on' : ''),
                    onClick: function () {
                      var en = selected.style.animEnter !== false
                      var ck = !!selected.style.animClick
                      if (!en && ck) return tip('至少要保留一种播放时机；两种都不要就点「移除动效」')
                      stylePatch({ animClick: !ck }, 'aclk')
                    },
                  },
                  '点击时播放',
                ),
                h(
                  'button',
                  {
                    className: 'uis-tgl' + (selected.style.animScroll ? ' on' : ''),
                    onClick: function () {
                      var sk = !!selected.style.animScroll
                      stylePatch({ animScroll: !sk }, 'ascl')
                    },
                  },
                  '滚动到才播',
                ),
              )
            : null,
          selected && selected.style && selected.style.anim
            ? h('div', { className: 'uis-note' }, '进入时：页面打开就播（循环类会一直循环）；点击时：点它才播一遍；两个都开 = 打开时播一次、之后每次点再播一遍。')
            : null,
          selected && selected.style && selected.style.anim
            ? h('div', { className: 'uis-dash', onClick: function () { removeAnim() } }, '移除动效')
            : null,
          h('div', { className: 'uis-dash', onClick: function () { setTab('anim') } }, selected ? '+ 添加动效' : '打开动效库'),
          h('div', { className: 'uis-note' }, '动效库 61 种（进入/强调/循环）+ 自定义；点顶栏「动效播放」可暂停。'),
        ),
      )

      var mlist = menu ? menuList() : []
      var mh = 40 + mlist.reduce(function (a, it) {
        return a + (it.sep ? 11 : it.head ? 18 : 26)
      }, 0)
      var mpos = menu
        ? {
            left: Math.max(6, Math.min(menu.x, window.innerWidth - 214 - 8)) + 'px',
            top: Math.max(6, Math.min(menu.y, window.innerHeight - mh - 8)) + 'px',
          }
        : null

      return h(
        'div',
        { className: 'uis' + (pv ? ' is-pv' : '') + (doc.w < 500 ? ' is-compact' : ''), ref: rootRef },
        h('style', { key: 'bstate' }, buttonStateCss(doc)),
        pick
          ? h(
              'div',
              {
                key: 'pickwrap',
                style: { position: 'fixed', inset: 0, zIndex: 69 },
                onPointerDown: function () { setPick(null) },
              },
              h(ColorPicker, { key: pick.key, pick: pick, recent: recent, onCommit: commitRecent }),
            )
          : null,
        menu
          ? h(
              'div',
              {
                key: 'ctxwrap',
                style: { position: 'fixed', inset: 0, zIndex: 59 },
                onPointerDown: function () { setMenu(null) },
                onContextMenu: function (ev) { ev.preventDefault(); setMenu(null) },
              },
              h(
                'div',
                {
                  className: 'uis-menu',
                  style: mpos,
                  onPointerDown: function (ev) { ev.stopPropagation() },
                },
                mlist.map(function (it, i) {
                  if (it.sep) return h('div', { key: 's' + i, className: 'sep' })
                  if (it.head) return h('div', { key: 'h' + i, className: 'mt' }, it.label)
                  return h(
                    'div',
                    { key: 'm' + i, className: 'mi', onClick: function () { doMenu(it.act) } },
                    h('span', null, it.label),
                    it.key ? h('em', null, it.key) : null,
                  )
                }),
              ),
            )
          : null,
        h(
          'div',
          { className: 'uis-top' },
          h(
            'div',
            { className: 'uis-brand' },
            h('div', { className: 'uis-logo' }, 'UI'),
            h('div', { className: 'uis-brandtext' }, h('b', null, 'UI 工作台'), h('span', null, '示例项目 / 数据面板 · ' + (doc.pageName || '画布'))),
          ),
          h(
            'div',
            { className: 'uis-pages' },
            doc.modal
              ? h(
                  'div',
                  { className: 'uis-modalbanner' },
                  h('b', null, '弹窗「' + (doc.pageName || '') + '」'),
                  h('span', { className: 'back', onClick: function () { backToPage() } }, '返回页面'),
                )
              : null,
            (doc.pages || []).map(function (p) {
              return h(
                'div',
                {
                  key: p.id,
                  className: 'uis-pagetab' + (p.modal ? ' modal' : '') + (p.id === doc.pageId ? ' on' : ''),
                  title: (p.name || '画布') + ' · ' + (p.w || 0) + '×' + (p.h || 0) + '（双击改名）',
                  onClick: function () { switchPage(p.id) },
                  onDoubleClick: function () { renamePage() },
                  onContextMenu: function (event) { event.preventDefault(); removePage(p.id) },
                },
                [
                  (p.modal ? '▣ ' : '') + (p.name || '画布'),
                  p.id === doc.pageId
                    ? h('span', { className: 'x', title: '删除这页（可撤销）', onClick: function (ev) { ev.stopPropagation(); removePage(p.id) } }, '×')
                    : null,
                ],
              )
            }),
          ),
          h('div', { className: 'uis-padd' },
            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 页面'),
            h('div', { className: 'uis-pagetab add', title: '新建弹窗（画布上的小确认窗）', onClick: function () { addModal() } }, '＋ 弹窗'),
          ),
          h('i', { className: 'uis-vline', style: { margin: '0 10px 0 4px', height: '16px' } }),
          h(
            'div',
            { className: 'uis-pills' },
            presets.map(function (item, i) {
              return h(
                'div',
                {
                  key: item[0],
                  className: 'uis-pill' + (i === pill ? ' on' : ''),
                  title: item[0] + ' ' + item[1] + ' × ' + item[2],
              onClick: function () {
                    setPill(i)
                    setCanvasSize(item[1], item[2], 'canvas' + i)
                    tip('画布已切到 ' + item[1] + ' × ' + item[2] + '（' + item[0] + '）')
                  },
                },
                h('em', null, item[0] + ' ' + item[1] + ' × ' + item[2]),
              )
            }),
            h('div', {
              className: 'uis-pill' + (pill < 0 ? ' on' : ''),
              onClick: function () { setPill(-1); tip('自定义：在左栏「画布」里填 W / H，或用画布尺寸输入框') },
            }, '+ 自定义'),
          ),
          h('div', { className: 'uis-spacer' }),
          h('div', { className: 'uis-btn', title: '撤销（Ctrl+Z）', onClick: undo }, '↶'),
          h('div', { className: 'uis-btn', title: '重做（Ctrl+Shift+Z）', onClick: redo }, '↷'),
          h('div', {
            className: 'uis-btn' + (playing ? ' on' : ''),
            title: '暂停/播放背景特效与动效',
            onClick: function () {
              setPlaying(!playing)
              tip(playing ? '动效已暂停：编辑不受影响' : '动效播放中')
            },
          }, playing ? '动效播放 · 开' : '动效播放 · 关'),
          h('div', { className: 'uis-btn pv' + (pv ? ' on' : ''), onClick: function () { togglePv() } }, pv ? '退出预览' : '预览'),
          h('div', { className: 'uis-btn primary', onClick: function () { openExport() } }, '导出包'),
        ),
        h(
          'div',
          { className: 'uis-body' },
          h(
            'div',
            { className: 'uis-left', style: { width: pw.l + 'px' }, title: '拖动右边缘可调宽，双击边缘复位', onPointerDown: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX > r.right - 12) dragPanel('l', ev) }, onDoubleClick: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX > r.right - 12) resetPanel('l') } },
            h(
              'div',
              { className: 'uis-tabs' },
              TABS.map(function (item) {
                return h(
                  'div',
                  {
                    key: item[0],
                    className: 'uis-tab' + (tab === item[0] ? ' on' : ''),
                    onClick: function () { setTab(item[0]) },
                  },
                  item[1],
                )
              }),
            ),
            tab === 'anim'
              ? h('input', {
                  className: 'uis-search',
                  style: { margin: '8px 10px 0', flex: '0 0 auto' },
                  placeholder: '搜索动效，如「淡入」「旋转」',
                  value: animQ,
                  onChange: function (event) { setAnimQ(event.target.value) },
                })
              : null,
            h('div', {
              className: 'uis-lscroll',
onClick: onLeftClick,
onDoubleClick: onLayerDblClick,
onInput: onLeftInput,
onDragStart: onLayerDragStart,
onDragOver: onLayerDragOver,
onDrop: onLayerDrop,
              dangerouslySetInnerHTML: {
                __html:
                  tab === 'pre'
                ? presetPanelHtml(doc)
                : tab === 'comp'
                    ? LEFT.comp + catPanelHtml(doc)
                    : tab === 'anim'
                    ? animPanelHtml({
                        q: animQ,
                        favs: doc.favAnims || [],
                        recent: doc.recentAnims || [],
                        expanded: expanded,
                      })
                    : tab === 'layer'
                    ? layerPanelHtml({ doc: doc, sel: sel, multi: multi , grpSel: grpSel })
                    : minePanelHtml({ customs: doc.anims || [], favs: doc.favAnims || [] }),
              },
            }),
            h(
              'div',
              { className: 'uis-lfoot' },
              h('div', { className: 'uis-h' }, '画布', h('small', null, doc.w + ' × ' + doc.h)),
              h(
                'div',
                { className: 'uis-f2' },
                numField('W', doc.w, function (v) { setPill(-1); setCanvasSize(v, doc.h, 'cw') }, 'px'),
                numField('H', doc.h, function (v) { setPill(-1); setCanvasSize(doc.w, v, 'ch') }, 'px'),
              ),
            ),
          ),
          h(
            'div',
            { className: 'uis-stage' },
            h(
              'div',
              { className: 'uis-stagebar' },
              h('span', null, h('b', null, '自动保存'), saved ? ' · 已存 ' + saved : ' · 本机存储'),
              h('span', null, '吸附对齐 · 开'),
              h('span', null, '网格 · 关'),
              h('span', { style: { marginLeft: 'auto' } }, '画布 ' + doc.w + ' × ' + doc.h + ' · ', Math.round(scale * 100) + '%'),
            ),
            h(
              'div',
              {
                className: 'uis-canvaswrap',
                ref: wrapRef,
                onPointerDown: startMarquee,
                onContextMenu: openMenu,
              },
              h(
                'div',
                { className: 'uis-canvasbox', style: { width: Math.round(doc.w * scale) + 'px', height: Math.round(doc.h * scale) + 'px', transform: 'translate(' + pan.x + 'px,' + pan.y + 'px)' } },
                h(
                  'div',
                  {
                    className: 'uis-canvas' + (playing ? '' : ' nomotion'),
                    style: {
                      width: doc.w + 'px',
                      height: doc.h + 'px',
                      transform: 'scale(' + scale + ')',
                      background: doc.bg || '#ffffff',
                    },
                  },
                  doc.bgImg && doc.bgImg.src
                    ? h(
                        'div',
                        {
                          className: 'uis-bgimg',
                          style: {
                            backgroundImage: 'url(' + doc.bgImg.src + ')',
                            backgroundSize: doc.bgImg.fit === 'tile' ? 'auto' : doc.bgImg.fit === 'center' ? 'contain' : 'cover',
                            backgroundPosition: (doc.bgImg.px == null ? 50 : doc.bgImg.px) + '% ' + (doc.bgImg.py == null ? 50 : doc.bgImg.py) + '%',
                            transform: 'scale(' + ((doc.bgImg.scale || 100) / 100) + ')',
                            backgroundRepeat: doc.bgImg.fit === 'tile' ? 'repeat' : 'no-repeat',
                            filter: 'blur(' + (doc.bgImg.blur || 0) + 'px)',
                          },
                        },
                        h('div', { className: 'dim', style: { opacity: (doc.bgImg.dim || 0) / 100 } }),
                      )
                    : null,
                  doc.fx && doc.fx.name && playing
                    ? h(FxCanvas, { fx: doc.fx, w: doc.w, h: doc.h, scale: scale })
                    : null,
                  doc.els.map(function (e) {
                    var kids = e.kind === 'group' && e.props && e.props.kids ? e.props.kids : null
                    var animS = e.style || {}
                    var hasAnim = !!animS.anim
                    var clickAnim = hasAnim && !!animS.animClick
                    var enterAnim = hasAnim && animS.animEnter !== false
                    var playN = playKey[e.id] || 0
                    var showAnimNow = enterAnim || playN > 0
                    var shown = showAnimNow
                      ? e
                      : Object.assign({}, e, { style: Object.assign({}, animS, { _noAnim: true }) })
                    // CR-22：元素自己的背景特效层（在元素内部、内容下层）
                    var eFx = e.fx && e.fx.name && playing
                      ? h(FxCanvas, { key: e.id + '#efx', fx: e.fx, w: e.w, h: e.h, scale: scale, cls: 'uis-efx' })
                      : null
                    var kidNodes = kids
                      ? kids.map(function (k) {
                          return h('div', {
                            key: k.id,
                            className: 'uis-el is-kid' + (enter === e.id ? ' is-live' : '') +
                              (sel === k.id ? ' is-kid-sel' : ''),
                            'data-el': k.id,
                            style: elStyle(k, doc.theme),
                            onPointerDown: function (event) {
                              if (enter !== e.id) return
                              event.stopPropagation()
                              beginGesture(event, 'move')
                            },
                            dangerouslySetInnerHTML: { __html: innerHTML(k) },
                          })
                        })
                      : null
                    var bodyNode = kids
                      ? null
                      : h('div', { key: 'body', className: 'uis-el-body', dangerouslySetInnerHTML: { __html: innerHTML(e) } })
                    return h(
                      'div',
                      {
                        key: e.id + '#' + playN,
                        className:
                          'uis-el' +
                          (sel === e.id ? ' is-sel' : '') +
                          (multi.indexOf(e.id) >= 0 ? ' is-msel' : '') +
                          (kids ? ' is-group' : '') +
                          (kids && enter === e.id ? ' is-entered' : '') +
                          ((e.style || {}).hidden ? ' is-hidden' : '') +
                          (eFx ? ' has-efx' : '') +
                          (e.kind === 'button' && sel === e.id && preview !== 'base' ? ' is-preview-' + preview : ''),
                        'data-el': e.id,
                        'data-kind': e.kind,
                        'data-expand': e.expand && e.expand.page ? e.expand.page : undefined,
                        style: elStyle(shown, doc.theme),
                        onPointerDown: function (event) {
                          if (clickAnim) playAnim(e.id)
                          if (pv) { event.stopPropagation(); event.preventDefault(); previewAct(e); return }
                          if (event.shiftKey || event.ctrlKey || event.metaKey) {
                            event.preventDefault()
                            event.stopPropagation()
                            if (event.ctrlKey || event.metaKey) removeFromMulti(e.id)
                            else addToMulti(e.id)
                            return
                          }
                          // 点的是已多选中的元素：保留多选（否则一开始拖动就把其他虚线标识清掉）
                          if (multi.indexOf(e.id) < 0) setMulti([])
                          beginGesture(event, 'move')
                        },
                        onDoubleClick: function (event) {
                          event.stopPropagation()
                          if (kids) {                            // 双击整体 = 进入内部，之后点里面的成员可单独选中/拖动
                            setEnter(e.id)
                            setSel(e.id)
                            setMulti([])
                            tip('已进入整体：点里面任一成员可单独编辑，按 Esc 退出')
                            return
                          }
                          startEdit(e)
                        },
                      },
                      eFx
                        ? (kidNodes ? [eFx].concat(kidNodes) : [eFx, bodyNode])
                        : (kidNodes || [bodyNode]),
                    )
                  }),
                  marq
                    ? h('div', {
                        key: 'marq',
                        className: 'uis-marq',
                        style: { left: marq.x + 'px', top: marq.y + 'px', width: marq.w + 'px', height: marq.h + 'px' },
                      })
                    : null,
                  edit
                    ? h('textarea', {
                        key: 'edit-inline',
                        className: 'uis-edit',
                        autoFocus: true,
                        defaultValue: edit.val,
                        style: {
                          left: edit.left + 'px',
                          top: edit.top + 'px',
                          width: edit.w + 'px',
                          minHeight: edit.h + 'px',
                          fontSize: edit.fs + 'px',
                          lineHeight: 1.4,
                          textAlign: edit.align,
                          resize: 'none',
                          overflow: 'hidden',
                        },
                        onPointerDown: function (event) { event.stopPropagation() },
                        onBlur: function (event) {
                          var t = event.target.value
                          var ed = edit
                          var needH = Math.max(ed.h, Math.ceil(event.target.scrollHeight) + 8)
                          setEdit(null)
                          if (t !== ed.val) propPatch(ed.id, ed.key, t, 'ie')
                          if (needH > ed.h + 1) { try { patchEl(ed.id, { h: needH }) } catch (err) {} }
                        },
                        onKeyDown: function (event) {
                          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) event.target.blur()
                          else if (event.key === 'Escape') { event.target.value = edit.val; event.target.blur() }
                        },
                      })
                    : null,
                  doc.els.filter(function (e) { return e.kind === 'container' }).map(function (e) {                    var n = doc.els.filter(function (k) { return k.parent === e.id }).length
                    return h(
                      'div',
                      {
                        key: 'ct-' + e.id,
                        className: 'uis-ctag',
                        style: { left: e.x + 'px', top: Math.max(0, e.y - 18) + 'px' },
                        onPointerDown: function (event) { event.stopPropagation(); setSel(e.id) },
                        title: '选中容器可设排版',
                      },
                      '容器 ' + n + ' 个 · ' + e.w + '×' + e.h,
                    )
                  }),
                  selected
                    ? h(
                        'div',
                        {
                          className: 'uis-selbox',
                          style: {
                            left: selected.x + 'px',
                            top: selected.y + 'px',
                            width: selected.w + 'px',
                            height: selected.h + 'px',
                          },
                        },
                        h('div', { className: 'lbl' }, selected.name + ' · ' + selected.w + '×' + selected.h),
                        ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(function (dir) {
                          return h('div', {
                            key: dir,
                            className: 'uis-hd',
                            'data-d': dir,
                            onPointerDown: function (event) {
                              event.stopPropagation()
                              beginGesture(event, 'resize', dir)
                            },
                          })
                        }),
                      )
                    : null,
                  polyHandles
                    ? h(
                        'div',
                        { key: 'vtx', className: 'uis-vtxwrap' },
                        polyHandles.verts.map(function (v) {
                          return h('div', {
                            key: 'v' + v.i,
                            className: 'uis-vtx',
                            title: '拖动改这个顶点；右键删除',
                            style: {
                              left: (v.x - polyHandles.size / 2) + 'px',
                              top: (v.y - polyHandles.size / 2) + 'px',
                              width: polyHandles.size + 'px',
                              height: polyHandles.size + 'px',
                            },
                            onPointerDown: function (event) { beginVertex(event, v.i) },
                            onContextMenu: function (event) {
                              event.preventDefault()
                              event.stopPropagation()
                              delPolyPoint(selected.id, v.i)
                            },
                          })
                        }).concat(polyHandles.mids.map(function (m) {
                          return h('div', {
                            key: 'm' + m.i,
                            className: 'uis-vtx add',
                            title: '点一下，在这条边上加一个顶点',
                            style: {
                              left: (m.x - polyHandles.msize / 2) + 'px',
                              top: (m.y - polyHandles.msize / 2) + 'px',
                              width: polyHandles.msize + 'px',
                              height: polyHandles.msize + 'px',
                            },
                            onPointerDown: function (event) {
                              event.preventDefault()
                              event.stopPropagation()
                              addPolyPoint(selected.id)
                            },
                          })
                        })),
                      )
                    : null,
                  guide && guide.v != null
                    ? h('div', { className: 'uis-guide v', style: { left: guide.v + 'px' } })
                    : null,
                  guide && guide.hz != null
                    ? h('div', { className: 'uis-guide hz', style: { top: guide.hz + 'px' } })
                    : null,
                ),
                h(
                  'div',
                  { className: 'uis-zoombadge' },
                  h('b', { className: 'zbtn', title: '缩小（或 Alt+滚轮）', onClick: function () { setZoom(Math.max(0.2, Math.round(((scaleRef.current || 1) - 0.1) * 100) / 100)) } }, '－'),
                  h('span', null, Math.round(scale * 100) + '%'),
                  h('b', { className: 'zbtn', title: '放大（或 Alt+滚轮）', onClick: function () { setZoom(Math.min(3, Math.round(((scaleRef.current || 1) + 0.1) * 100) / 100)) } }, '＋'),
                  h('b', { className: 'zbtn', title: '适应窗口（并居中）', onClick: function () { setZoom(null); setPan({ x: 0, y: 0 }) } }, '适应窗口'),
                ),
              ),
            ),
          ),
          h('div', { className: 'uis-right', style: { width: pw.r + 'px' }, title: '左右拖动左边缘可调宽，双击边缘复位', onPointerDown: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX < r.left + 12) dragPanel('r', ev) }, onDoubleClick: function (ev) { var r = ev.currentTarget.getBoundingClientRect(); if (ev.clientX < r.left + 12) resetPanel('r') } }, (function () {
        var pk = selected ? 'el-' + selected.id : 'doc'
        return right.map(function (el, i) { return React.cloneElement(el, { key: pk + '-' + i + '-' + (el.key || 's') }) })
      })()),
        ),
        h(
          'div',
          { className: 'uis-status' },
          h('span', null, h('span', { className: 'dot' + (dirty ? ' dirty' : '') }), dirty ? '保存中…' : saved ? '已保存 ' + saved : '已保存'),
          h('span', null, selected ? '选中：' + selected.name : '未选中'),
          h('span', null, '元素 ' + doc.els.length + ' 个'),
          h('span', null, '撤销 ' + pastRef.current.length + ' 步'),
          h('span', { className: 'r' }, h('span', null, 'P4 · 图层组/动效时机/预设/导出'), h('span', null, '画布 ' + doc.w + ' × ' + doc.h), h('span', null, '需求 v1.19 · UI 稿 v0.14')),
        ),
        pvPop
          ? h(
              'div',
              { className: 'uis-popwrap ' + (pvPop.mode || 'dropdown') },
              pvPop.mask ? h('div', { className: 'uis-popback', onClick: function () { closeExpand() } }) : null,
              h(
                'div',
                { className: 'uis-pop ' + (pvPop.mode || 'dropdown'), style: popStyle(pvPop), onClick: function (event) { event.stopPropagation() } },
                h('div', { className: 'uis-popx', onClick: function () { closeExpand() } }, '×'),
                h('div', { className: 'uis-popin', dangerouslySetInnerHTML: { __html: pageHtmlOf(pvPop.page, doc.theme) } }),
              ),
            )
          : null,
        exp.open
          ? h(
              'div',
              { className: 'uis-modal', onClick: function () { setExp(function (p) { return Object.assign({}, p, { open: false }) }) } },
              h(
                'div',
                { className: 'uis-mcard', onClick: function (event) { event.stopPropagation() } },
                h('h3', null, '导出为 HTML 包（单文件多页）'),
                h('div', { className: 'sub' }, '双击 index.html 即可在浏览器打开；不联网、不依赖任何库。'),
            h('div', { className: 'sub', style: { marginTop: '6px', color: '#9fd0ff' } }, '会在该目录里新建文件夹「' + (exp.sub || autoSubFolder()) + '」，全部文件都放进去，不会散落到目录外。'),
                h(
                  'div',
                  { className: 'row' },
                  h('b', null, '导出目录'),
                  h('input', {
                    value: exp.dir,
                    placeholder: '默认：桌面\\dsh-ui-studio-导出',
                    onChange: function (event) {
                      var v = event.target.value
                      setExp(function (p) { return Object.assign({}, p, { dir: v }) })
                    },
                  }),
                  h('button', { className: 'uis-drop', title: '选择文件夹（系统对话框）', onClick: function () { pickExportDir() } }, '📂'),
                ),
                h(
                  'div',
                  { className: 'row' },
                  h('b', null, '包含项'),
                  h(
                    'div',
                    { className: 'uis-expopts' },
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: (exp.opts || {}).preview !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { preview: v }) }) })
                        },
                      }),
                      h('span', null, 'preview.png 截图'),
                    ),
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: (exp.opts || {}).spec !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { spec: v }) }) })
                        },
                      }),
                      h('span', null, '规范.json'),
                    ),
                    h(
                      'label',
                      { className: 'uis-expchk' },
                      h('input', {
                        type: 'checkbox',
                        checked: (exp.opts || {}).readme !== false,
                        onChange: function (event) {
                          var v = event.target.checked
                          setExp(function (p) { return Object.assign({}, p, { opts: Object.assign({}, p.opts, { readme: v }) }) })
                        },
                      }),
                      h('span', null, '说明.md'),
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'list' },
                  h('div', null, h('span', null, '✓ index.html'), h('i', null, '界面本体（内联样式）')),
                  h('div', null, h('span', null, '✓ assets/'), h('i', null, doc.bgImg && doc.bgImg.src ? '1 张背景图' : '本轮无素材')),
                  h('div', null, h('span', null, '✓ preview.png'), h('i', null, '画布截图')),
                  h('div', null, h('span', null, '✓ 规范.json'), h('i', null, '尺寸/颜色/主题色/元素清单')),
                  h('div', null, h('span', null, '✓ 说明.md'), h('i', null, '怎么用 + 限制')),
                ),
                exp.msg ? h('div', { className: 'msg' + (/失败/.test(exp.msg) ? ' err' : '') }, exp.msg) : null,
                exp.done
                  ? h(
                      'div',
                      { className: 'uis-expdone' },
                      h('code', null, exp.done),
                      h(
                        'span',
                        {
                          className: 'uis-btn',
                          onClick: function () {
                            fetch('/dsh-ui-studio/open-folder', {
                              method: 'POST',
                              headers: { 'content-type': 'application/json' },
                              body: JSON.stringify({ dir: exp.done }),
                            })
                              .then(function (r) { return r.json() })
                              .then(function (j) {
                                if (j && j.ok) tip('已在资源管理器里打开导出目录')
                                else tip('打开失败：' + ((j && j.message) || '宿主没回'))
                              })
                              .catch(function (e) { tip('打开失败：' + String(e && e.message || e)) })
                          },
                        },
                        '打开文件夹',
                      ),
                    )
                  : null,
                h(
                  'div',
                  { className: 'foot' },
                  h('div', { className: 'uis-btn', onClick: function () { setExp(function (p) { return Object.assign({}, p, { open: false }) }) } }, '关闭'),
                  h('div', { className: 'uis-btn primary', onClick: function () { runExport() } }, exp.busy ? '正在导出…' : '开始导出'),
                ),
              ),
            )
          : null,
        notice ? h('div', { className: 'uis-toast' }, notice) : null,
      )
    }

    function UiStudioIcon(props) {
      var size = props && typeof props.size === 'number' ? props.size : 18
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        h('rect', { key: 'board', x: 3, y: 4, width: 14, height: 12, rx: 2.5 }),
        h('path', { key: 'bar', d: 'M3 7.5h14' }),
        h('path', { key: 'cursor', d: 'M16.2 10.6 20 12l-1.7.9-.9 1.7z', fill: 'currentColor', stroke: 'none' }),
        h('path', { key: 'base', d: 'M6 19h7' }),
      )
    }

    var inject = ['slots', 'locale']

    function apply(ctx) {
      ctx.effect(function () {
        var tag = document.createElement('style')
        tag.dataset.plugin = 'dsh-ui-studio'
        tag.textContent = CSS
        document.head.appendChild(tag)
        return function () { tag.remove() }
      }, 'ui-studio: styles')

      var t = function (key) { return FALLBACK[key] || key }
      try {
        if (ctx.locale && typeof ctx.locale.register === 'function') {
          ctx.effect(function () {
            return ctx.locale.register(NS, {
              zh: { 'sidebar.panel': 'UI 工作台' },
              en: { 'sidebar.panel': 'UI studio' },
            })
          }, 'ui-studio: dictionaries')
          if (typeof ctx.locale.bind === 'function') t = ctx.locale.bind(NS)
        }
      } catch (error) {
        // 字典注册失败不影响界面：回落到内置中文
      }

      ctx.slots.inject('main', function () {
        return ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, function () {
          return h(UiStudioPanel, null)
        })
      })
      ctx.slots.inject('sidebar.panellist', function () {
        return ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 24, locale: NS, label: function () { return t('sidebar.panel') } },
          UiStudioIcon,
        )
      })
    }

    return { inject: inject, apply: apply }
  },
})

function askText(title, value, cb) {
  var old = document.querySelector('.uis-ask-wrap')
  if (old) old.parentNode.removeChild(old)
  var wrap = document.createElement('div')
  wrap.className = 'uis-ask-wrap'
  wrap.innerHTML = '<div class="uis-ask"><div class="uis-ask-h"></div><div class="uis-ask-t"></div><input class="uis-ask-i" /><div class="uis-ask-f"><button class="uis-ask-b" data-ask="0">取消</button><button class="uis-ask-b pri" data-ask="1">确定</button></div></div>'
  wrap.querySelector('.uis-ask-h').textContent = title || '输入'
  wrap.querySelector('.uis-ask-t').textContent = '回车确定 · Esc 取消'
  document.body.appendChild(wrap)
  var inp = wrap.querySelector('.uis-ask-i')
  inp.value = value == null ? '' : String(value)
  var done = false
  function fin(ok) {
    if (done) return
    done = true
    if (wrap.parentNode) wrap.parentNode.removeChild(wrap)
    cb(ok ? inp.value : null)
  }
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); fin(true) }
    else if (e.key === 'Escape') { e.preventDefault(); fin(false) }
  })
  wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) fin(false) })
  wrap.querySelectorAll('.uis-ask-b').forEach(function (b) { b.addEventListener('click', function () { fin(b.getAttribute('data-ask') === '1') }) })
  setTimeout(function () { inp.focus(); inp.select() }, 0)
}
