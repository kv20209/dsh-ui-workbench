const fs=require('fs')
const p='client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
// 1) 选择目录函数（放在 openExport 前）
if(!c.includes('function pickExportDir(')){
  c=c.replace(`      function openExport() {`,`      function pickExportDir() {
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

      function openExport() {`)
}
// 2) 目录行加 📂 按钮
if(!c.includes("'📂'")){
  c=c.replace(`              h('input', {
                value: exp.dir,`,`              h('input', {
                value: exp.dir,`)
  const anchor=`              }),
            ),
            h(
              'div',
              { className: 'row' },
              h('b', null, '包含项'),`
  if(c.includes(anchor)){
    c=c.replace(anchor,`              }),
              h('button', {
                className: 'uis-drop',
                title: '选择文件夹（系统对话框）',
                onClick: function () { pickExportDir() },
              }, '📂'),
            ),
            h(
              'div',
              { className: 'row' },
              h('b', null, '包含项'),`)
  } else throw new Error('input row anchor missing')
}
fs.writeFileSync(p,c,'utf8'); console.log('client picker added')
