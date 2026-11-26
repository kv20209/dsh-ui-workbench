# 生成「增量更新包」：只包含自 <基线> 以来新增/修改的文件，外加删除清单。
# 用法（在 dsh-ui-studio 目录下）：
#   pwsh -File .\tools\make-update-zip.ps1 -Base b27cd37 -Out ..\update-next.zip
# 基线可以是提交号、tag、分支名（默认 HEAD~1）。
param(
  [Parameter(Mandatory = $true)][string]$Base,
  [Parameter(Mandatory = $true)][string]$Out
)

$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

$head = (git rev-parse --short HEAD).Trim()
if (-not $head) { throw '当前目录不是 git 仓库' }

# 新增/修改（排除删除）
$changed = git diff --name-only --diff-filter=ACMR "$Base..HEAD"
# 删除
$deleted = git diff --name-only --diff-filter=D "$Base..HEAD"

if (-not $changed -and -not $deleted) {
  Write-Host "自 $Base 以来没有变化。" -ForegroundColor Yellow
  exit 0
}

$stage = Join-Path $env:TEMP ("uis-update-" + [guid]::NewGuid().ToString('N').Substring(0, 6))
$root = Join-Path $stage 'dsh-ui-workbench'
New-Item -ItemType Directory -Path $root -Force | Out-Null

foreach ($f in $changed) {
  $dst = Join-Path $root $f
  $dir = Split-Path $dst -Parent
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  Copy-Item -LiteralPath $f -Destination $dst -Force
}

$notes = @()
$notes += "基线：$Base"
$notes += "目标：$head"
$notes += ''
$notes += '## 覆盖这些文件（保持相同路径）'
if ($changed) { $changed | ForEach-Object { $notes += "- $_" } } else { $notes += '- （无）' }
$notes += ''
$notes += '## 这些文件已删除，请在仓库里一并删除'
if ($deleted) { $deleted | ForEach-Object { $notes += "- $_" } } else { $notes += '- （无）' }
$notes += ''
$notes += '## 更新步骤'
$notes += '1. 把本压缩包解压，得到 dsh-ui-workbench 文件夹'
$notes += '2. 把其中所有文件按相同路径覆盖到你的本地仓库文件夹'
$notes += '3. 按上面的删除清单删掉对应文件'
$notes += '4. 打开 GitHub Desktop → 会列出改动 → 写提交信息 → Commit to main → Push origin'

$notesPath = Join-Path $stage 'CHANGES.md'
[System.IO.File]::WriteAllText($notesPath, ($notes -join "`r`n"), (New-Object System.Text.UTF8Encoding($false)))

if (Test-Path $Out) { Remove-Item $Out -Force }
Compress-Archive -LiteralPath $root -DestinationPath $Out -CompressionLevel Optimal
# 把 CHANGES.md 追加进同一个 zip（放在顶层）
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($Out, 'Update')
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $notesPath, 'CHANGES.md', 'Optimal') | Out-Null
$zip.Dispose()
Remove-Item $stage -Recurse -Force

$size = (Get-Item $Out).Length / 1KB
Write-Host ("已生成 {0}（{1:N1} KB）：{2} 个改文件，{3} 个删除" -f $Out, $size, $changed.Count, $deleted.Count) -ForegroundColor Green
