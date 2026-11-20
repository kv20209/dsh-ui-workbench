const fs=require('fs')
const p='index.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
c=c.replace(`    let electron
    try { electron = await import('electron') } catch (error) { electron = null }
    const dialog = electron && (electron.dialog || (electron.default && electron.default.dialog))
    if (!dialog || typeof dialog.showOpenDialog !== 'function') {
      return json(res, 501, { ok: false, code: 'no-native-dialog', message: '当前环境拿不到系统对话框' })
    }`,`    let dialog = null
    try {
      const mod = await import('node:module')
      const req = mod.createRequire(import.meta.url)
      const el = req('electron')
      dialog = el && (el.dialog || (el.default && el.default.dialog))
      if (!dialog && el && typeof el === 'object' && typeof el.showOpenDialog === 'function') dialog = el
    } catch (error) { dialog = null }
    if (!dialog || typeof dialog.showOpenDialog !== 'function') {
      if (payload && payload.dry) return json(res, 200, { ok: false, code: 'fallback-powershell' })
      const ps = [
        'Add-Type -AssemblyName System.Windows.Forms',
        '$d = New-Object System.Windows.Forms.FolderBrowserDialog',
        '$d.Description = "选择导出目录"',
        '$d.SelectedPath = "' + String(HOME).replace(/\\\\/g, '\\\\\\\\') + '"',
        'if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $d.SelectedPath } else { "" }',
      ].join('; ')
      const { execFile } = await import('node:child_process')
      const out = await new Promise((resolve) => {
        execFile('powershell', ['-NoProfile', '-STA', '-Command', ps], { windowsHide: true, timeout: 120000 }, (error, stdout) => resolve(error ? '' : String(stdout || '').trim()))
      })
      if (!out) return json(res, 200, { ok: false, code: 'cancelled' })
      const dir = path.resolve(out)
      if (dir !== HOME && !dir.startsWith(HOME + path.sep)) {
        return json(res, 400, { ok: false, message: '为了安全，导出目录只能放在当前用户主目录内' })
      }
      return json(res, 200, { ok: true, dir, via: 'powershell' })
    }
    if (payload && payload.dry) return json(res, 200, { ok: true, via: 'electron' })`)
fs.writeFileSync(p,c,'utf8');console.log('picker host v2')
