# Bug triage watcher
# Waits for new tester bug files (saved by the Power Automate flow "bug inbox"),
# runs the read-only bug-triage agent on each one, saves the report and shows a Windows notification.
# Uses no CPU while waiting: FileSystemWatcher.WaitForChanged blocks until a file appears.

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$OutputEncoding = [Text.Encoding]::UTF8

$BugDir     = Join-Path $env:USERPROFILE 'OneDrive - <Company>\Tester Bugs'
$ReportDir  = Join-Path $BugDir 'reports'
$StateDir   = Join-Path $env:USERPROFILE '.claude\bug-triage'
$Processed  = Join-Path $StateDir 'processed.txt'
$LogFile    = Join-Path $StateDir 'watcher.log'
$Claude     = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
$BackendDir = '<backend repo path>'
$AdminDir   = '<admin webapp repo path>'
$RescanMs   = 10 * 60 * 1000   # safety rescan every 10 minutes even without events

# Tools the background Claude may never use (read-only triage).
$Blocked = @('Edit', 'Write', 'NotebookEdit', 'Bash', 'PowerShell', 'WebFetch', 'WebSearch')

function Write-Log($msg) {
    # Logging must never stop the watcher (e.g. when another program has the log open).
    $line = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg
    for ($i = 0; $i -lt 3; $i++) {
        try { Add-Content -Path $LogFile -Value $line -Encoding UTF8; return } catch { Start-Sleep -Milliseconds 500 }
    }
}

function Show-Toast($title, $body, $openPath) {
    try {
        [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
        [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
        $esc = { param($s) [Security.SecurityElement]::Escape([string]$s) }
        $launch = ''
        if ($openPath) {
            $launch = ' activationType="protocol" launch="' + (& $esc ([Uri]$openPath).AbsoluteUri) + '"'
        }
        $xml = '<toast' + $launch + '><visual><binding template="ToastGeneric"><text>' + (& $esc $title) +
               '</text><text>' + (& $esc $body) + '</text></binding></visual></toast>'
        $doc = New-Object Windows.Data.Xml.Dom.XmlDocument
        $doc.LoadXml($xml)
        $appId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
        $toast = New-Object Windows.UI.Notifications.ToastNotification $doc
        [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($appId).Show($toast)
    } catch {
        Write-Log "Notification failed: $_"
    }
}

function Get-ProcessedSet {
    $set = New-Object 'System.Collections.Generic.HashSet[string]'
    if (Test-Path $Processed) {
        Get-Content -Path $Processed -Encoding UTF8 | ForEach-Object { if ($_.Trim()) { [void]$set.Add($_.Trim()) } }
    }
    return ,$set
}

function Invoke-Triage($file) {
    $name   = [IO.Path]::GetFileNameWithoutExtension($file.Name)
    $report = Join-Path $ReportDir "$name-report.md"
    $prompt = @"
Use the bug-triage agent to triage the tester bug message saved in this file:
$($file.FullName)
The file has three parts in order: sender name, time (UTC), message body (HTML).
Do not open Teams or a browser. If the message has an image or attachment, say so in the report.
Return only the agent's report in its report format, nothing else.
"@
    $cliArgs = @('-p', '--add-dir', $BugDir, $AdminDir, '--disallowedTools') + $Blocked

    Write-Log "Triaging $($file.Name)"
    Push-Location $BackendDir
    try {
        $ErrorActionPreference = 'Continue'
        $out  = $prompt | & $Claude @cliArgs | Out-String
        $code = $LASTEXITCODE
    } finally {
        Pop-Location
    }

    if ($code -ne 0 -or -not $out.Trim()) {
        Write-Log "Triage failed for $($file.Name) (exit $code): $out"
        Show-Toast 'Bug triage failed' "$($file.Name) - see watcher.log" $LogFile
        return $false
    }

    Set-Content -Path $report -Value $out -Encoding UTF8
    $lines = $out -split "`r?`n"
    $title = ($lines | Where-Object { $_ -match '^#+\s*Bug:' } | Select-Object -First 1) -replace '^#+\s*Bug:\s*', ''
    $side  = ($lines | Where-Object { $_ -match '^\s*-\s*Side:' } | Select-Object -First 1) -replace '^\s*-\s*Side:\s*', ''
    if (-not $title) { $title = 'Message checked (no bug found)' }
    Show-Toast "Bug: $title" "Side: $side" $report
    Write-Log "Report saved: $report"
    return $true
}

function Invoke-Scan {
    $done = Get-ProcessedSet
    Get-ChildItem -Path $BugDir -Filter '*.html' -File | Sort-Object Name | ForEach-Object {
        if ($done.Contains($_.Name)) { return }
        Start-Sleep -Seconds 3   # let OneDrive finish writing the file
        $ok = Invoke-Triage $_
        # Record even on failure so a broken file is not retried forever; delete its line to retry.
        Add-Content -Path $Processed -Value $_.Name -Encoding UTF8
        if (-not $ok) { Write-Log "Marked $($_.Name) as processed after failure. Delete its line in processed.txt to retry." }
    }
}

# Only one watcher at a time.
$isNew = $false
$mutex = New-Object System.Threading.Mutex($true, 'Local\BugTriageWatcher', [ref]$isNew)
if (-not $isNew) { exit }

New-Item -ItemType Directory -Force -Path $ReportDir, $StateDir | Out-Null
Write-Log 'Watcher started'

$watcher = New-Object IO.FileSystemWatcher $BugDir, '*.html'
$watcher.IncludeSubdirectories = $false

while ($true) {
    try { Invoke-Scan } catch { Write-Log "Scan error: $_" }
    # Sleeps until a file is created/renamed, or the rescan interval passes.
    [void]$watcher.WaitForChanged([IO.WatcherChangeTypes]'Created, Renamed', $RescanMs)
}
