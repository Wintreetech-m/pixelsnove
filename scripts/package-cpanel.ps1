param([switch]$Offline)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$release = Join-Path $root 'release'
$stage = Join-Path $release ('stage-' + [guid]::NewGuid().ToString('N'))
$zip = Join-Path $release 'pixelsnove-cpanel.zip'
$dist = Join-Path $root 'client/dist'
if (!(Test-Path -LiteralPath (Join-Path $dist 'index.html'))) {
    throw 'Run npm run build before packaging the cPanel release.'
}

New-Item -ItemType Directory -Path $stage | Out-Null
try {
    foreach ($folder in @('client', 'server/src', 'shared')) {
        New-Item -ItemType Directory -Path (Join-Path $stage $folder) | Out-Null
    }
    Copy-Item -LiteralPath $dist -Destination (Join-Path $stage 'client') -Recurse
    Copy-Item -LiteralPath (Join-Path $root 'server/package.json') -Destination (Join-Path $stage 'server')
    Get-ChildItem -LiteralPath (Join-Path $root 'server/src') -File -Recurse |
        Where-Object { $_.Extension -eq '.js' -and $_.Name -notlike '*.test.js' } |
        ForEach-Object {
            $target = Join-Path $stage $_.FullName.Substring($root.Length + 1)
            New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force | Out-Null
            Copy-Item -LiteralPath $_.FullName -Destination $target
        }
    Copy-Item -LiteralPath (Join-Path $root 'shared/arcadePoints.mjs') -Destination (Join-Path $stage 'shared')
    Copy-Item -LiteralPath (Join-Path $root 'app.js') -Destination $stage
    Copy-Item -LiteralPath (Join-Path $root 'docs/cpanel.env.example') -Destination (Join-Path $stage '.env.example')
    Copy-Item -LiteralPath (Join-Path $root 'docs/NAMECHEAP-SETUP.md') -Destination (Join-Path $stage 'SETUP.md')

    $serverPackage = Get-Content -LiteralPath (Join-Path $stage 'server/package.json') -Raw | ConvertFrom-Json
    @{
        name = 'pixelsnove-cpanel'
        version = $serverPackage.version
        private = $true
        main = 'app.js'
        engines = @{ node = '>=22' }
        scripts = @{ start = 'node app.js' }
        dependencies = $serverPackage.dependencies
    } | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $stage 'package.json') -Encoding ASCII

    Push-Location -LiteralPath $stage
    try {
        $installArgs = @('install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund')
        if ($Offline) { $installArgs += '--offline' }
        npm.cmd @installArgs
        if ($LASTEXITCODE -ne 0) { throw 'Could not generate the deployment dependency lockfile.' }
    } finally {
        Pop-Location
    }

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $newZip = "$stage.zip"
    $archive = [IO.Compression.ZipFile]::Open($newZip, 'Create')
    try {
        Get-ChildItem -LiteralPath $stage -File -Recurse -Force | ForEach-Object {
            $entryName = $_.FullName.Substring($stage.Length + 1).Replace('\', '/')
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $entryName, 'Optimal') | Out-Null
        }
    } finally {
        $archive.Dispose()
    }
    Move-Item -LiteralPath $newZip -Destination $zip -Force
    Get-Item -LiteralPath $zip
} finally {
    $resolvedStage = (Resolve-Path -LiteralPath $stage).Path
    if ((Split-Path $resolvedStage -Parent) -eq (Resolve-Path -LiteralPath $release).Path) {
        Remove-Item -LiteralPath $resolvedStage -Recurse -Force
    }
}
