const fs=require('fs')
const p='index.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
if(!c.includes('/dsh-ui-studio/pick-folder')){
  c=c.replace(`  route('/dsh-ui-studio/ai', async (req, res) => {`,`  route('/dsh-ui-studio/pick-folder', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    let payload = {}
    try { payload = JSON.parse((await readBody(req)) || '{}') } catch (error) {}
    let electron
    try { electron = await import('electron') } catch (error) { electron = null }
    const dialog = electron && (electron.dialog || (electron.default && electron.default.dialog))
    if (!dialog || typeof dialog.showOpenDialog !== 'function') {
      return json(res, 501, { ok: false, code: 'no-native-dialog', message: '当前环境拿不到系统对话框' })
    }
    let start = HOME
    try { start = resolveTarget(payload.dir || defaultDir()) } catch (error) { start = HOME }
    let picked
    try {
      picked = await dialog.showOpenDialog({ title: '选择导出目录', defaultPath: start, properties: ['openDirectory', 'createDirectory'] })
    } catch (error) {
      return json(res, 500, { ok: false, message: String((error && error.message) || error) })
    }
    if (!picked || picked.canceled || !picked.filePaths || !picked.filePaths[0]) {
      return json(res, 200, { ok: false, code: 'cancelled' })
    }
    const dir = path.resolve(picked.filePaths[0])
    if (dir !== HOME && !dir.startsWith(HOME + path.sep)) {
      return json(res, 400, { ok: false, message: '为了安全，导出目录只能放在当前用户主目录内' })
    }
    return json(res, 200, { ok: true, dir })
  })

  route('/dsh-ui-studio/ai', async (req, res) => {`)
  fs.writeFileSync(p,c,'utf8'); console.log('host pick-folder added')
} else console.log('host route exists')
