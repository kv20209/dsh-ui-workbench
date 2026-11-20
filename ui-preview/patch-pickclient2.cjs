const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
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
const anchor=`                  h('input', {
                    value: exp.dir,
                    placeholder: '默认：桌面\\\\dsh-ui-studio-导出',
                    onChange: function (event) {
                      var v = event.target.value
                      setExp(function (p) { return Object.assign({}, p, { dir: v }) })
                    },
                  }),
                ),`
if(!c.includes(anchor)) throw new Error('anchor still missing')
if(!c.includes("'📂'")){
  c=c.replace(anchor,`                  h('input', {
                    value: exp.dir,
                    placeholder: '默认：桌面\\\\dsh-ui-studio-导出',
                    onChange: function (event) {
                      var v = event.target.value
                      setExp(function (p) { return Object.assign({}, p, { dir: v }) })
                    },
                  }),
                  h('button', { className: 'uis-drop', title: '选择文件夹（系统对话框）', onClick: function () { pickExportDir() } }, '📂'),
                ),`)
}
fs.writeFileSync(p,c,'utf8'); console.log('picker wired')
