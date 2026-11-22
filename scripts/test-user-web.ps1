#requires -Version 7.0
[CmdletBinding()]
param(
    [string[]] $TestFiles = @(),
    [string] $OutputDirectory = 'docs/reports/evidence/latest-regression'
)

$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'This wrapper uses Windows power requests. On other systems run npm test in user-web.' }

$repo = Split-Path $PSScriptRoot -Parent
$web = Join-Path $repo 'user-web'
$vitest = Join-Path $web 'node_modules/vitest/vitest.mjs'
$node = (Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
if (-not (Test-Path -LiteralPath $vitest)) { throw 'Install user-web dependencies before running regression.' }
$output = [IO.Path]::GetFullPath((Join-Path $repo $OutputDirectory))
New-Item -ItemType Directory -Path $output -Force | Out-Null
# Never pair a new failed/interrupted attempt with an older passing report.
foreach ($name in @('results.json', 'console.txt', 'run.json')) {
    $artifact = Join-Path $output $name
    if (Test-Path -LiteralPath $artifact) { Remove-Item -LiteralPath $artifact -Force }
}

if (-not ('RescuFlow.RegressionPower' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
namespace RescuFlow {
    public sealed class RegressionPower : IDisposable {
        [StructLayout(LayoutKind.Explicit, Size = 32)]
        private struct Reason {
            [FieldOffset(0)] public uint Version;
            [FieldOffset(4)] public uint Flags;
            [FieldOffset(8)] public IntPtr Text;
        }
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern SafeFileHandle PowerCreateRequest(ref Reason reason);
        [DllImport("kernel32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool PowerSetRequest(SafeFileHandle handle, int type);
        [DllImport("kernel32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool PowerClearRequest(SafeFileHandle handle, int type);
        private SafeFileHandle handle;
        private bool system, execution;
        public RegressionPower() {
            var text = Marshal.StringToHGlobalUni("RescuFlow regression tests are running");
            try {
                var reason = new Reason { Version = 0, Flags = 1, Text = text };
                handle = PowerCreateRequest(ref reason);
                if (handle.IsInvalid) throw new Win32Exception(Marshal.GetLastWin32Error());
                system = PowerSetRequest(handle, 1);
                if (!system) throw new Win32Exception(Marshal.GetLastWin32Error());
                execution = PowerSetRequest(handle, 3);
                if (!execution) throw new Win32Exception(Marshal.GetLastWin32Error());
            } catch { Dispose(); throw; }
            finally { Marshal.FreeHGlobal(text); }
        }
        public void Dispose() {
            if (handle == null || handle.IsClosed) return;
            if (execution) PowerClearRequest(handle, 3);
            if (system) PowerClearRequest(handle, 1);
            handle.Dispose();
        }
    }
}
'@
}

$power = $null
$exitCode = 1
$started = [DateTimeOffset]::Now
try {
    $power = [RescuFlow.RegressionPower]::new()
    Write-Host 'Temporary system/execution power requests active; display and permanent power settings unchanged.'
    Push-Location $web
    try {
        # Use the installed runner directly: no package download or registry lookup.
        & $node $vitest run --maxWorkers=1 --reporter=verbose --reporter=json "--outputFile.json=$(Join-Path $output 'results.json')" @TestFiles 2>&1 |
            Tee-Object -FilePath (Join-Path $output 'console.txt')
        $exitCode = $LASTEXITCODE
    } finally { Pop-Location }
} finally {
    if ($power) { $power.Dispose() }
    [ordered]@{
        startedAt = $started.ToString('o')
        finishedAt = [DateTimeOffset]::Now.ToString('o')
        exitCode = $exitCode
        powerRequestReleased = $true
        testFiles = $TestFiles
    } | ConvertTo-Json | Set-Content (Join-Path $output 'run.json')
    Write-Host 'Temporary regression power requests released.'
}
exit $exitCode
