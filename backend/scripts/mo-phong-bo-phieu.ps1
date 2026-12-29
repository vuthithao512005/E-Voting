# Mo phong 15 luot bo phieu trong 5 phut bang API danh rieng cho local/test.
# Chi tai khoan Admin can dang nhap; sinh vien duoc tu dong chon tu danh sach du dieu kien.
$ErrorActionPreference = "Stop"

function Read-PlainPassword {
    param([string]$Prompt)
    $secure = Read-Host -Prompt $Prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
        $secure.Dispose()
    }
}

function Invoke-Api {
    param(
        [string]$Uri,
        [string]$Method = "GET",
        [hashtable]$Headers = @{},
        [object]$Body = $null
    )
    $params = @{
        Uri = $Uri; Method = $Method; Headers = $Headers
        TimeoutSec = 30; ErrorAction = "Stop"
    }
    if ($null -ne $Body) {
        $params.ContentType = "application/json; charset=utf-8"
        $params.Body = ($Body | ConvertTo-Json -Depth 8 -Compress)
    }
    return Invoke-RestMethod @params
}

Write-Host ""
Write-Host "=== MO PHONG BO PHIEU E-VOTING: 5 PHUT ===" -ForegroundColor Cyan
Write-Host "Chi chay tren backend local/test da bat co che mo phong." -ForegroundColor Yellow
$apiBase = Read-Host "Backend API (Enter = http://localhost:3000/api)"
if ([string]::IsNullOrWhiteSpace($apiBase)) { $apiBase = "http://localhost:3000/api" }
$apiBase = $apiBase.TrimEnd("/")
$adminCode = (Read-Host "Ma tai khoan Admin").Trim()
if ([string]::IsNullOrWhiteSpace($adminCode)) { throw "Can tai khoan Admin." }
$adminPassword = Read-PlainPassword "Mat khau Admin"
if ([string]::IsNullOrEmpty($adminPassword)) { throw "Mat khau Admin khong duoc de trong." }

$health = Invoke-Api -Uri "$apiBase/health"
if ($health.status -ne "ok" -or $health.database -ne "ok") {
    throw "Backend hoac PostgreSQL chua san sang."
}

$login = Invoke-Api -Uri "$apiBase/auth/login" -Method "POST" -Body @{
    studentCode = $adminCode; password = $adminPassword
}
$adminPassword = $null
if (-not $login.token -or $login.user.role -ne "ADMIN") { throw "Tai khoan khong co quyen ADMIN." }
$headers = @{ Authorization = "Bearer $($login.token)" }
$elections = Invoke-Api -Uri "$apiBase/elections" -Headers $headers
$nowUtc = [DateTimeOffset]::UtcNow
$available = @()
foreach ($item in $elections.data) {
    if ($item.status -ne "OPEN" -or $item.candidates.Count -eq 0 -or
        [DateTimeOffset]::Parse([string]$item.endAt) -le $nowUtc.AddMinutes(5)) { continue }
    try {
        $check = Invoke-Api -Uri "$apiBase/elections/$($item.id)/simulation-preview" -Headers $headers
        if ($check.data.eligibleUnvotedCount -ge 15) {
            $available += [pscustomobject]@{ Election = $item; Preview = $check.data }
        }
    }
    catch {
        # Cuoc bau cu khong nam trong allowlist mo phong cua backend se bi bo qua.
    }
}
if ($available.Count -eq 0) { throw "Khong co cuoc bau cu thu nghiem duoc allowlist, dang OPEN, con it nhat 5 phut va du 15 sinh vien chua bo phieu." }

Write-Host ""
Write-Host "Cuoc bau cu THU NGHIEM duoc phep mo phong:" -ForegroundColor Cyan
for ($i = 0; $i -lt $available.Count; $i++) {
    $item = $available[$i].Preview
    Write-Host ("  [{0}] {1} | {2} ung vien | {3} sinh vien chua bo phieu" -f ($i + 1), $item.title, $item.candidates.Count, $item.eligibleUnvotedCount)
}
$choiceText = (Read-Host "Chon cuoc bau cu").Trim()
$choice = 0
if (-not [int]::TryParse($choiceText, [ref]$choice) -or $choice -lt 1 -or $choice -gt $available.Count) {
    throw "Lua chon khong hop le."
}
$preview = $available[$choice - 1].Preview
$electionId = [string]$preview.id
if ($preview.status -ne "OPEN" -or $preview.candidates.Count -eq 0) { throw "Cuoc bau cu khong du dieu kien mo phong." }
if ($preview.eligibleUnvotedCount -lt 15) {
    throw ("Chi con " + $preview.eligibleUnvotedCount + " sinh vien du dieu kien chua bo phieu; can toi thieu 15.")
}
$endAt = [DateTimeOffset]::Parse([string]$preview.endAt)
if ($endAt -le [DateTimeOffset]::UtcNow.AddMinutes(5)) { throw "Cuoc bau cu khong con du 5 phut." }

Write-Host ""
Write-Host ("Da chon: " + $preview.title) -ForegroundColor Green
Write-Host ("Sinh vien du dieu kien chua bo phieu: " + $preview.eligibleUnvotedCount)
Write-Host ("So ung vien: " + $preview.candidates.Count)
Write-Host "Moi phut he thong se tu dong chon 3 sinh vien khac nhau va ghi nhan 3 luot bo phieu."
Write-Host "Danh sach sinh vien se hien thi Da bo phieu; la phieu khong luu studentId."
Write-Host "15 luot nay se duoc ghi that vao co so du lieu. Chi tiep tuc neu day la cuoc bau cu THU NGHIEM." -ForegroundColor Yellow
$confirm = Read-Host "Go CHAY_MO_PHONG de bat dau"
if ($confirm -cne "CHAY_MO_PHONG") {
    $login.token = $null
    Write-Host "Da huy. Chua tao luot bo phieu nao." -ForegroundColor Yellow
    exit 0
}

$start = Get-Date
$success = 0
$results = @()
Write-Host ("Bat dau luc " + $start.ToString("HH:mm:ss") + ". Moi phut 3 luot bo phieu.") -ForegroundColor Cyan
for ($minute = 0; $minute -lt 5; $minute++) {
    $target = $start.AddMinutes($minute + 1)
    $wait = ($target - (Get-Date)).TotalSeconds
    if ($wait -gt 0) { Start-Sleep -Seconds ([int][Math]::Ceiling($wait)) }
    Write-Host ""
    Write-Host ("PHUT " + ($minute + 1) + "/5") -ForegroundColor Cyan
    try {
        $response = Invoke-Api -Uri "$apiBase/elections/$electionId/simulate-votes" -Method "POST" -Headers $headers -Body @{ count = 3 }
        $created = [int]$response.data.created
        $success += $created
        $results += [pscustomobject]@{ Phut = ($minute + 1); SoLuot = $created; TrangThai = "THANH_CONG" }
        Write-Host ("  Da ghi nhan " + $created + " luot bo phieu.") -ForegroundColor Green
    }
    catch {
        $results += [pscustomobject]@{ Phut = ($minute + 1); SoLuot = 0; TrangThai = "THAT_BAI" }
        Write-Host ("  Dot nay that bai: " + $_.Exception.Message) -ForegroundColor Red
        break
    }
}
$login.token = $null
Write-Host ""
Write-Host "=== KET QUA MO PHONG ===" -ForegroundColor Cyan
$results | Format-Table -AutoSize
Write-Host ("Tong luot bo phieu da ghi nhan: " + $success + "/15") -ForegroundColor Green
Write-Host "Mo trang ket qua truc tiep cua Admin de quan sat bieu do."
