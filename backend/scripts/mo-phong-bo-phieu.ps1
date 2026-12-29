# Mo phong bo phieu qua API that cua E-Voting.
# Tuong thich Windows PowerShell 5.1. Khong luu mat khau/token vao tep.
$ErrorActionPreference = "Stop"

function Read-PlainPassword {
    param([string]$Prompt)
    $secure = Read-Host -Prompt $Prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    }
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
        Uri = $Uri
        Method = $Method
        Headers = $Headers
        TimeoutSec = 20
        ErrorAction = "Stop"
    }
    if ($null -ne $Body) {
        $params.ContentType = "application/json; charset=utf-8"
        $params.Body = ($Body | ConvertTo-Json -Depth 8 -Compress)
    }
    return Invoke-RestMethod @params
}

Write-Host ""
Write-Host "=== MO PHONG BO PHIEU E-VOTING: 5 PHUT ===" -ForegroundColor Cyan
$apiBase = Read-Host "Backend API (Enter = http://localhost:3000/api)"
if ([string]::IsNullOrWhiteSpace($apiBase)) { $apiBase = "http://localhost:3000/api" }
$apiBase = $apiBase.TrimEnd("/")
$adminCode = (Read-Host "Ma tai khoan Admin").Trim()
if ([string]::IsNullOrWhiteSpace($adminCode)) { throw "Can nhap tai khoan Admin de lay danh sach cuoc bau cu." }
$adminPassword = Read-PlainPassword "Mat khau Admin"
if ([string]::IsNullOrEmpty($adminPassword)) { throw "Mat khau Admin khong duoc de trong." }

Write-Host "Dang xac thuc Admin va lay danh sach cuoc bau cu..." -ForegroundColor Cyan
$adminLogin = Invoke-Api -Uri "$apiBase/auth/login" -Method "POST" -Body @{
    studentCode = $adminCode
    password = $adminPassword
}
$adminPassword = $null
if (-not $adminLogin.token -or $adminLogin.user.role -ne "ADMIN") {
    throw "Tai khoan khong co quyen ADMIN."
}
$adminHeaders = @{ Authorization = "Bearer $($adminLogin.token)" }
$electionResponse = Invoke-Api -Uri "$apiBase/elections" -Headers $adminHeaders
$nowUtc = [DateTimeOffset]::UtcNow
$availableElections = @($electionResponse.data | Where-Object {
    $_.status -eq "OPEN" -and
    $_.candidates.Count -gt 0 -and
    ([DateTimeOffset]::Parse([string]$_.endAt) -gt $nowUtc.AddMinutes(6))
})

if ($availableElections.Count -eq 0) {
    throw "Khong co cuoc bau cu OPEN, co ung vien va con it nhat 6 phut."
}

Write-Host ""
Write-Host "Cac cuoc bau cu phu hop:" -ForegroundColor Cyan
for ($i = 0; $i -lt $availableElections.Count; $i++) {
    $item = $availableElections[$i]
    $endAtText = ([DateTimeOffset]::Parse([string]$item.endAt)).ToLocalTime().ToString("dd/MM/yyyy HH:mm")
    Write-Host ("  [{0}] {1} | {2} ung vien | Ket thuc: {3}" -f ($i + 1), $item.title, $item.candidates.Count, $endAtText)
}
$choiceText = (Read-Host "Chon so thu tu cuoc bau cu thu nghiem").Trim()
$choice = 0
if (-not [int]::TryParse($choiceText, [ref]$choice) -or $choice -lt 1 -or $choice -gt $availableElections.Count) {
    throw "Lua chon cuoc bau cu khong hop le."
}
$selectedElection = $availableElections[$choice - 1]
$electionId = [string]$selectedElection.id
$candidateIds = @($selectedElection.candidates | ForEach-Object { [string]$_.id })
$adminLogin.token = $null
Write-Host ("Da chon: " + $selectedElection.title) -ForegroundColor Green
Write-Host ("Tu dong lay " + $candidateIds.Count + " ung vien va ID cuoc bau cu.") -ForegroundColor Green

Write-Host ""
Write-Host "Nhap dung 15 tai khoan sinh vien du dieu kien bo phieu." -ForegroundColor Yellow
Write-Host "Mo phong 15 tai khoan; local/test cho phep toi da 20 lan dang nhap/IP/15 phut. Production van giu gioi han 10."
$accounts = @()
$seen = @{}
for ($i = 1; $i -le 15; $i++) {
    $code = (Read-Host "Ma sinh vien [$i/15]").Trim()
    if ([string]::IsNullOrWhiteSpace($code) -or $seen.ContainsKey($code.ToLowerInvariant())) {
        throw "Ma sinh vien bi trong hoac trung lap."
    }
    $seen[$code.ToLowerInvariant()] = $true
    $password = Read-PlainPassword "Mat khau tai khoan $code"
    if ([string]::IsNullOrEmpty($password)) { throw "Mat khau khong duoc de trong." }
    $accounts += [pscustomobject]@{ StudentCode = $code; Password = $password; Token = $null }
}

Write-Host ""
Write-Host "Kiem tra backend..." -ForegroundColor Cyan
$health = Invoke-Api -Uri "$apiBase/health"
if ($health.status -ne "ok" -or $health.database -ne "ok") {
    throw "Backend hoac PostgreSQL chua san sang."
}

Write-Host "Dang nhap 15 tai khoan (khong thu lai neu sai mat khau)..." -ForegroundColor Cyan
$preflightDone = $false
foreach ($account in $accounts) {
    try {
        $login = Invoke-Api -Uri "$apiBase/auth/login" -Method "POST" -Body @{
            studentCode = $account.StudentCode
            password = $account.Password
        }
        if (-not $login.token -or $login.user.role -ne "STUDENT") {
            throw "Tai khoan khong co quyen STUDENT."
        }
        $account.Token = $login.token
        $account.Password = $null
        Write-Host ("  Dang nhap OK: " + $account.StudentCode) -ForegroundColor Green

        $headers = @{ Authorization = "Bearer $($account.Token)" }
        if (-not $preflightDone) {
            $electionResponse = Invoke-Api -Uri "$apiBase/elections/$electionId" -Headers $headers
            $election = $electionResponse.data
            if ($election.status -ne "OPEN") {
                throw "Cuoc bau cu chua o trang thai OPEN."
            }
            $endAt = [DateTimeOffset]::Parse([string]$election.endAt)
            if ($endAt -le [DateTimeOffset]::UtcNow.AddMinutes(6)) {
                throw "Cuoc bau cu phai con it nhat 6 phut de du thoi gian chay mo phong va du phong."
            }
            $validCandidateIds = @($election.candidates | ForEach-Object { [string]$_.id })
            foreach ($candidateId in $candidateIds) {
                if ($validCandidateIds -notcontains $candidateId) {
                    throw "Candidate ID khong thuoc cuoc bau cu nay: $candidateId"
                }
            }
            $preflightDone = $true
            Write-Host "  Kiem tra cuoc bau cu OPEN, thoi gian va Candidate ID: OK" -ForegroundColor Green
        }
        $eligibility = Invoke-Api -Uri "$apiBase/elections/$electionId/eligibility/me" -Headers $headers
        if (-not $eligibility.eligible) {
            throw "Tai khoan $($account.StudentCode) khong nam trong danh sach du dieu kien."
        }
        if ($eligibility.hasVoted) {
            throw "Tai khoan $($account.StudentCode) da bo phieu trong cuoc bau cu nay."
        }
    }
    catch {
        foreach ($item in $accounts) {
            $item.Password = $null
            $item.Token = $null
        }
        throw ("Dung truoc khi bo phieu. Tai khoan " + $account.StudentCode + ": " + $_.Exception.Message)
    }
}

# Kiem tra lai ngay truoc khi cho phep bat dau, vi qua trinh dang nhap co the mat thoi gian.
$firstHeaders = @{ Authorization = "Bearer $($accounts[0].Token)" }
$finalElectionResponse = Invoke-Api -Uri "$apiBase/elections/$electionId" -Headers $firstHeaders
$finalElection = $finalElectionResponse.data
if ($finalElection.status -ne "OPEN") {
    foreach ($item in $accounts) { $item.Password = $null; $item.Token = $null }
    throw "Cuoc bau cu khong con o trang thai OPEN. Chua gui phieu nao."
}
$finalEndAt = [DateTimeOffset]::Parse([string]$finalElection.endAt)
if ($finalEndAt -le [DateTimeOffset]::UtcNow.AddMinutes(6)) {
    foreach ($item in $accounts) { $item.Password = $null; $item.Token = $null }
    throw "Thoi gian con lai khong du 6 phut de chay mo phong. Chua gui phieu nao."
}

Write-Host ""
Write-Host "Da xac thuc 15 tai khoan va kiem tra du dieu kien." -ForegroundColor Green
Write-Host "Luu y: 15 phieu se duoc ghi that vao co so du lieu cua cuoc bau cu nay."
Write-Host "Hay dam bao day la cuoc bau cu THU NGHIEM, dang OPEN va con it nhat 6 phut."
$confirm = Read-Host "Go CHAY_MO_PHONG de bat dau"
if ($confirm -cne "CHAY_MO_PHONG") {
    foreach ($item in $accounts) { $item.Password = $null; $item.Token = $null }
    Write-Host "Da huy. Chua gui phieu nao." -ForegroundColor Yellow
    exit 0
}

$start = Get-Date
$results = @()
Write-Host ""
Write-Host ("Bat dau luc " + $start.ToString("HH:mm:ss") + ". Moi phut 3 sinh vien bo phieu.") -ForegroundColor Cyan

for ($minute = 0; $minute -lt 5; $minute++) {
    $target = $start.AddMinutes($minute + 1)
    $wait = ($target - (Get-Date)).TotalSeconds
    if ($wait -gt 0) { Start-Sleep -Seconds ([int][Math]::Ceiling($wait)) }

    Write-Host ""
    Write-Host ("PHUT " + ($minute + 1) + "/5") -ForegroundColor Cyan
    for ($slot = 0; $slot -lt 3; $slot++) {
        $index = ($minute * 3) + $slot
        $account = $accounts[$index]
        $candidateId = $candidateIds[$index % $candidateIds.Count]
        try {
            $headers = @{ Authorization = "Bearer $($account.Token)" }
            $vote = Invoke-Api -Uri "$apiBase/elections/$electionId/vote" -Method "POST" -Headers $headers -Body @{
                candidateId = $candidateId
            }
            $results += [pscustomobject]@{
                StudentCode = $account.StudentCode
                Status = "THANH_CONG"
                Time = (Get-Date).ToString("HH:mm:ss")
                Message = $vote.message
            }
            Write-Host ("  OK - " + $account.StudentCode + " da bo phieu.") -ForegroundColor Green
        }
        catch {
            $message = $_.Exception.Message
            $results += [pscustomobject]@{
                StudentCode = $account.StudentCode
                Status = "THAT_BAI"
                Time = (Get-Date).ToString("HH:mm:ss")
                Message = $message
            }
            Write-Host ("  LOI - " + $account.StudentCode + ": " + $message) -ForegroundColor Red
        }
        if ($slot -lt 2) { Start-Sleep -Seconds 8 }
    }
}

foreach ($item in $accounts) { $item.Password = $null; $item.Token = $null }
Write-Host ""
Write-Host "=== KET QUA MO PHONG ===" -ForegroundColor Cyan
$results | Format-Table -AutoSize
$success = @($results | Where-Object { $_.Status -eq "THANH_CONG" }).Count
Write-Host ("Tong phieu gui thanh cong: " + $success + "/15") -ForegroundColor Green
Write-Host "Mo trang ket qua truc tiep cua Admin de quan sat bieu do."
