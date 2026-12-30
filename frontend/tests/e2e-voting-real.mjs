import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const baseUrl = "http://127.0.0.1:5173";
const apiUrl = "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
let studentHistoryRequestCount = 0;
page.on("request", request => {
  if (request.url() === apiUrl + "/api/elections/my/participations" && request.method() === "GET") {
    studentHistoryRequestCount++;
  }
});
let studentToken = "";
let adminToken = "";
let adminCreatedElectionId = "";
let importedRuleId = "";

function toLocalInputValue(date) {
  const pad = value => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const adminPage = await browser.newPage();
try {
  const adminLoginPromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/auth/login" && response.request().method() === "POST"
  );
  await adminPage.goto(baseUrl);
  await adminPage.getByLabel("Mã sinh viên / Tài khoản").fill("ADMIN_E2E");
  await adminPage.getByLabel("Mật khẩu", { exact: true }).fill("E2ePassword123!");
  const adminStudentsPromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/students" && response.request().method() === "GET"
  );
  await adminPage.getByRole("button", { name: /ĐĂNG NHẬP/i }).click();
  const adminLogin = await adminLoginPromise;
  assert.equal(adminLogin.status(), 200, "Real backend Admin login must succeed.");
  const adminStudentsResponse = await adminStudentsPromise;
  assert.equal(adminStudentsResponse.status(), 200, "Admin dashboard must load the real student roster.");
  adminToken = (await adminLogin.json()).token;
  assert.ok(adminToken, "Admin login must return a JWT.");

  await adminPage.locator("button.side-link").filter({ hasText: "Quản lý Rules" }).click();
  await adminPage.getByRole("button", { name: /Tạo luật mới/ }).click();
  const importedRuleCode = "E2E_RULE_" + Date.now().toString(36).toUpperCase();
  const csvContent = [
    "Mã quy tắc,Tên quy tắc,Giai đoạn áp dụng,Dữ liệu cần kiểm tra,Điều kiện so sánh,Giá trị so sánh,Thông báo khi không đạt,Mô tả",
    importedRuleCode + ",Kiểm thử nhập luật qua trình duyệt,Trước khi mở cuộc bầu cử,Số lượng ứng viên,>=,2,Chưa đủ ứng viên,Rule CSV browser E2E"
  ].join("\n");
  await adminPage.locator(".rules-file-picker input").setInputFiles({
    name: "rules-browser-e2e.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("\uFEFF" + csvContent, "utf8")
  });
  await adminPage.getByText("Đã đọc 1 luật từ file.", { exact: false }).waitFor({ timeout: 10000 });
  const importRulesResponsePromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/rules/bulk" && response.request().method() === "POST"
  );
  await adminPage.getByRole("button", { name: "Nhập 1 quy tắc" }).click();
  const importRulesResponse = await importRulesResponsePromise;
  assert.equal(importRulesResponse.status(), 200, "Rules CSV import must call the real Admin API.");
  const importRulesBody = await importRulesResponse.json();
  assert.deepEqual(importRulesBody.summary, { total: 1, imported: 1, failed: 0 });
  await adminPage.getByText("Nhập thành công 1 luật.", { exact: true }).waitFor();
  const rulesCatalogResponse = await adminPage.request.get(apiUrl + "/api/rules/catalog", {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(rulesCatalogResponse.status(), 200);
  const rulesCatalog = await rulesCatalogResponse.json();
  const importedRule = rulesCatalog.dynamicRules.find(rule => rule.code === importedRuleCode);
  assert.ok(importedRule, "Imported CSV rule must persist in the real PostgreSQL-backed catalog.");
  importedRuleId = importedRule.id;
  const cleanupRuleResponse = await adminPage.request.delete(apiUrl + "/api/rules/" + importedRuleId, {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(cleanupRuleResponse.status(), 200, "E2E must soft-delete its temporary imported rule.");

  const uniqueSuffix = Date.now().toString(36).toUpperCase();

  // Exercise the three production bulk-import panels through the browser.
  await adminPage.locator("button.side-link").filter({ hasText: "Sinh viên" }).click();
  const importedStudentCode = "E2E_BULK_" + uniqueSuffix;
  const studentCsv = [
    "Mã sinh viên,Họ và tên,Email,Mật khẩu,Mã lớp",
    importedStudentCode + ",Sinh viên kiểm thử," + importedStudentCode.toLowerCase() + "@example.com,E2ePassword123!,"
  ].join("\n");
  await adminPage.locator(".bulk-import-panel input[type=file]").setInputFiles({
    name: "students-browser-e2e.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("\uFEFF" + studentCsv, "utf8")
  });
  await adminPage.getByRole("button", { name: "Xác nhận nhập 1 dòng" }).waitFor({ state: "visible" });
  const studentBulkResponsePromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/students/bulk" && response.request().method() === "POST"
  );
  await adminPage.getByRole("button", { name: "Xác nhận nhập 1 dòng" }).click();
  const studentBulkResponse = await studentBulkResponsePromise;
  assert.equal(studentBulkResponse.status(), 200);
  const studentBulkBody = await studentBulkResponse.json();
  assert.deepEqual(studentBulkBody.summary, { total: 1, imported: 1, failed: 0 });
  await adminPage.getByText("Đã nhập thành công 1/1 dòng; 0 dòng có lỗi.").waitFor();
  const importedStudentsResponse = await adminPage.request.get(apiUrl + "/api/students", {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(importedStudentsResponse.status(), 200);
  const importedStudents = (await importedStudentsResponse.json()).data;
  const importedStudent = importedStudents.find(student => student.studentCode === importedStudentCode);
  assert.ok(importedStudent, "Student CSV import must persist in PostgreSQL.");
  const deleteStudentResponse = await adminPage.request.delete(apiUrl + "/api/students/" + importedStudent.id, {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(deleteStudentResponse.status(), 200, "E2E must clean up its temporary imported student.");

  await adminPage.locator("button.side-link").filter({ hasText: "Cuộc bầu cử" }).click();
  const importedElectionTitle = "Browser E2E CSV Election " + uniqueSuffix;
  const csvStartAt = new Date(Date.now() - 60_000).toISOString();
  const csvEndAt = new Date(Date.now() + 2 * 60 * 60_000).toISOString();
  const electionCsv = [
    "Tên cuộc bầu cử,Mô tả,Loại cuộc bầu cử,Thời gian bắt đầu,Thời gian kết thúc",
    importedElectionTitle + ",Kiểm thử nhập cuộc bầu cử qua CSV,Cấp lớp," + csvStartAt + "," + csvEndAt
  ].join("\n");
  await adminPage.locator(".bulk-import-panel input[type=file]").setInputFiles({
    name: "elections-browser-e2e.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("\uFEFF" + electionCsv, "utf8")
  });
  await adminPage.getByRole("button", { name: "Xác nhận nhập 1 dòng" }).waitFor({ state: "visible" });
  const electionBulkResponsePromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections/bulk" && response.request().method() === "POST"
  );
  await adminPage.getByRole("button", { name: "Xác nhận nhập 1 dòng" }).click();
  const electionBulkResponse = await electionBulkResponsePromise;
  assert.equal(electionBulkResponse.status(), 200);
  const electionBulkBody = await electionBulkResponse.json();
  assert.deepEqual(electionBulkBody.summary, { total: 1, imported: 1, failed: 0 });
  await adminPage.getByText("Đã nhập thành công 1/1 dòng; 0 dòng có lỗi.").waitFor();
  const importedElection = electionBulkBody.data[0];
  assert.ok(importedElection?.id, "Election CSV import must return the created election ID.");

  await adminPage.locator("button.side-link").filter({ hasText: "Ứng viên" }).click();
  await adminPage.locator(".bulk-import-panel select").selectOption(importedElection.id);
  const importedCandidateCode = "E2E_CSV_" + uniqueSuffix;
  const candidateCsv = [
    "Mã ứng viên,Họ và tên ứng viên,Chương trình hành động",
    importedCandidateCode + ",Ứng viên nhập CSV,Kiểm thử nhập ứng viên qua giao diện"
  ].join("\n");
  await adminPage.locator(".bulk-import-panel input[type=file]").setInputFiles({
    name: "candidates-browser-e2e.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("\uFEFF" + candidateCsv, "utf8")
  });
  await adminPage.getByRole("button", { name: "Xác nhận nhập 1 dòng" }).waitFor({ state: "visible" });
  const candidateBulkResponsePromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections/" + importedElection.id + "/candidates/bulk" &&
    response.request().method() === "POST"
  );
  await adminPage.getByRole("button", { name: "Xác nhận nhập 1 dòng" }).click();
  const candidateBulkResponse = await candidateBulkResponsePromise;
  assert.equal(candidateBulkResponse.status(), 200);
  const candidateBulkBody = await candidateBulkResponse.json();
  assert.deepEqual(candidateBulkBody.summary, { total: 1, imported: 1, failed: 0 });
  await adminPage.getByText("Đã nhập thành công 1/1 dòng; 0 dòng có lỗi.").waitFor();
  const verifyImportedElectionResponse = await adminPage.request.get(apiUrl + "/api/elections", {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(verifyImportedElectionResponse.status(), 200);
  const verifyImportedElection = (await verifyImportedElectionResponse.json()).data
    .find(election => election.id === importedElection.id);
  assert.ok(verifyImportedElection?.candidates?.some(candidate => candidate.candidateCode === importedCandidateCode),
    "Candidate CSV import must persist in the selected PostgreSQL election.");
  const deleteImportedElectionResponse = await adminPage.request.delete(apiUrl + "/api/elections/" + importedElection.id, {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(deleteImportedElectionResponse.status(), 200, "E2E must remove its temporary DRAFT election and imported candidate.");
  console.log("PASS real browser bulk imports: students, elections and candidates CSV parsed, previewed, imported, verified in PostgreSQL and cleaned up");

  await adminPage.locator("button.side-link").filter({ hasText: "Cuộc bầu cử" }).click();
  await adminPage.getByRole("button", { name: /Tạo cuộc bầu cử/ }).click();
  const electionForm = adminPage.locator("form.election-form");
  await electionForm.waitFor({ state: "visible" });

  const startAt = new Date(Date.now() - 60 * 60_000);
  const endAt = new Date(Date.now() + 2 * 60 * 60_000);
  await electionForm.getByLabel("Tên cuộc bầu cử").fill("Browser E2E Admin Created Election");
  await electionForm.getByLabel("Mô tả").fill("Kiểm thử tạo cuộc bầu cử qua giao diện Admin.");
  await electionForm.getByLabel("Thời gian bắt đầu").fill(toLocalInputValue(startAt));
  await electionForm.getByLabel("Thời gian kết thúc").fill(toLocalInputValue(endAt));

  const candidateRow = electionForm.locator(".eligible-roster").nth(0)
    .locator("label.election-row").filter({ hasText: "Candidate Browser E2E" });
  const eligibleVoterRow = electionForm.locator(".eligible-roster").nth(1)
    .locator("label.election-row").filter({ hasText: "Student Browser E2E" });
  await candidateRow.locator('input[type="checkbox"]').check();
  await eligibleVoterRow.locator('input[type="checkbox"]').check();

  const createElectionPromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections" && response.request().method() === "POST"
  );
  await electionForm.getByRole("button", { name: "Tạo cuộc bầu cử và lưu danh sách" }).click();
  const createElectionResponse = await createElectionPromise;
  assert.equal(createElectionResponse.status(), 201, "Admin UI must create an election through the real backend.");
  const createdElectionBody = await createElectionResponse.json();
  const createdElection = createdElectionBody.data;
  assert.equal(createdElection.title, "Browser E2E Admin Created Election");
  assert.equal(createdElection.status, "DRAFT");
  assert.equal(createdElection.candidates.length, 1, "Admin UI must persist the selected candidate.");
  assert.equal(createdElection.candidates[0].candidateCode, "CANDIDATE_E2E");
  adminCreatedElectionId = createdElection.id;
  assert.equal(createdElection._count.eligibilities, 1, "Admin UI must persist the selected eligible voter.");

  const notificationButton = adminPage.getByRole("button", { name: "Thông báo" });
  await notificationButton.focus();
  await notificationButton.press("Enter");
  const draftNotifications = adminPage.getByRole("dialog", { name: "Thông báo" });
  assert.equal(
    await draftNotifications.getByText("Browser E2E Admin Created Election", { exact: true }).count(),
    0,
    "DRAFT elections must not appear in Admin notifications."
  );
  await draftNotifications.getByRole("button", { name: "Đóng" }).click();
  console.log("PASS Admin notifications: DRAFT elections are excluded");

  let adminElectionRow = adminPage.locator(".election-management-table tbody tr").filter({ hasText: "Browser E2E Admin Created Election" });
  await adminElectionRow.getByRole("button", { name: "Quản lý", exact: true }).click();
  const electionManagementDialog = adminPage.getByRole("dialog", { name: "Quản lý cuộc bầu cử" });
  await electionManagementDialog.waitFor({ state: "visible" });
  const futureStartAt = new Date(Date.now() + 60 * 60_000);
  const futureEndAt = new Date(Date.now() + 2 * 60 * 60_000);
  const futureWindowResponse = await adminPage.request.patch(apiUrl + "/api/elections/" + createdElection.id, {
    headers: { authorization: "Bearer " + adminToken },
    data: { startAt: futureStartAt.toISOString(), endAt: futureEndAt.toISOString() }
  });
  assert.equal(futureWindowResponse.status(), 200, "A scheduled election may update its future time window.");
  const earlyOpenResponse = await adminPage.request.patch(apiUrl + "/api/elections/" + createdElection.id + "/status", {
    headers: { authorization: "Bearer " + adminToken },
    data: { status: "OPEN" }
  });
  assert.equal(earlyOpenResponse.status(), 409, "An election must not be opened before its configured start time.");
  const restoreWindowResponse = await adminPage.request.patch(apiUrl + "/api/elections/" + createdElection.id, {
    headers: { authorization: "Bearer " + adminToken },
    data: { startAt: startAt.toISOString(), endAt: endAt.toISOString() }
  });
  assert.equal(restoreWindowResponse.status(), 200, "The test must restore the valid active time window before opening.");

  const openElectionResponsePromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections/" + createdElection.id + "/status" &&
    response.request().method() === "PATCH"
  );
  await adminElectionRow.getByLabel("Trạng thái").selectOption("OPEN");
  const openElectionResponse = await openElectionResponsePromise;
  assert.equal(openElectionResponse.status(), 200, "Admin UI must open the prepared election through the real backend.");
  const openElectionBody = await openElectionResponse.json();
  assert.equal(openElectionBody.data.election.status, "OPEN", "Opening through the Admin UI must update the election status.");
  assert.equal(openElectionBody.data.election.statusChangeSource, "ADMIN", "A manual opening must be attributed to Admin, not the schedule worker.");
  assert.ok(openElectionBody.data.election.statusChangedAt, "A status transition must record its timestamp.");
  assert.equal(openElectionBody.data.election.eligibleVoterCountSnapshot, 1, "Opening must return the locked eligible-voter snapshot.");
  await adminElectionRow.getByLabel("Trạng thái").waitFor();
  assert.equal(await adminElectionRow.getByLabel("Trạng thái").inputValue(), "OPEN",
    "Admin UI must display the persisted OPEN status after the request completes.");

  const adminElectionList = await adminPage.request.get(apiUrl + "/api/elections", {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(adminElectionList.status(), 200);
  const adminElectionBody = await adminElectionList.json();
  const persistedElection = adminElectionBody.data.find(item => item.id === createdElection.id);
  assert.ok(persistedElection, "Created election must be present in the persisted election list.");
  assert.equal(persistedElection.status, "OPEN");
  assert.equal(persistedElection.eligibleVoterCountSnapshot, 1, "Opening must lock the eligible-voter snapshot.");

  const adminNotificationButton = adminPage.getByRole("button", { name: "Thông báo" });
  await adminNotificationButton.focus();
  await adminNotificationButton.press("Enter");
  const adminNotifications = adminPage.getByRole("dialog", { name: "Thông báo" });
  await adminNotifications.getByText("Chưa có thông báo mới", { exact: true }).waitFor();
  assert.equal(
    await adminNotifications.getByText("Browser E2E Admin Created Election", { exact: true }).count(),
    0,
    "A manually opened election must not create an automatic-schedule notification."
  );
  console.log("PASS Admin notifications: only automatic scheduled opening/closing events are shown");

  console.log("PASS real Admin election workflow: create, select candidate/voters, open election, persist locked voter snapshot");
} catch (error) {
  await adminPage.close();
  await browser.close();
  throw error;
}

try {
  const loginResponsePromise = page.waitForResponse(response =>
    response.url() === apiUrl + "/api/auth/login" && response.request().method() === "POST"
  );
  await page.goto(baseUrl);
  await page.getByLabel("Mã sinh viên / Tài khoản").fill("STUDENT_E2E");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("E2ePassword123!");
  await page.getByRole("button", { name: /ĐĂNG NHẬP/i }).click();
  const loginResponse = await loginResponsePromise;
  assert.equal(loginResponse.status(), 200, "Real backend login must succeed.");
  const loginBody = await loginResponse.json();
  studentToken = loginBody.token;
  assert.ok(studentToken, "Login must return a JWT.");

  await page.getByRole("button", { name: /Lá phiếu của tôi/ }).click();
  const election = page.locator(".voting-election-card").filter({ hasText: "Browser E2E Admin Created Election" });
  await election.waitFor({ state: "visible", timeout: 15000 });
  assert.equal(studentHistoryRequestCount, 0,
    "Opening the Student ballot page must not load vote history.");
  const refreshElectionsPromise = page.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections" && response.request().method() === "GET"
  );
  await page.getByRole("button", { name: "↻ Làm mới trạng thái" }).click();
  const refreshElectionsResponse = await refreshElectionsPromise;
  assert.equal(refreshElectionsResponse.status(), 200);
  assert.equal(studentHistoryRequestCount, 0,
    "Refreshing ballot status must not request vote history.");

  const periodicElectionRefreshPromise = page.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections" && response.request().method() === "GET",
    { timeout: 20_000 }
  );
  const periodicElectionRefresh = await periodicElectionRefreshPromise;
  assert.equal(periodicElectionRefresh.status(), 200,
    "The Student interface must periodically synchronize election status with the scheduler.");
  assert.equal(studentHistoryRequestCount, 0,
    "Periodic election synchronization must not load vote history.");

  await election.getByRole("button", { name: "Xem ứng viên và bỏ phiếu" }).click();
  await election.getByRole("button", { name: /Candidate Browser E2E/ }).click();

  page.once("dialog", dialog => dialog.accept());
  await election.getByRole("button", { name: "Xác nhận bỏ phiếu" }).click();
  await page.getByText("Bỏ phiếu thành công. Phiếu của bạn đã được ghi nhận.").waitFor({ timeout: 15000 });
  assert.equal(studentHistoryRequestCount, 0,
    "A successful vote must not eagerly load history while the Student remains on the ballot page.");
  const receiptDialog = page.getByRole("dialog", { name: "Ghi nhận bỏ phiếu thành công" });
  await receiptDialog.getByText("Mã biên nhận", { exact: true }).waitFor({ timeout: 15000 });

  const historyResponse = await page.request.get(apiUrl + "/api/elections/my/participations", {
    headers: { authorization: "Bearer " + studentToken }
  });
  assert.equal(historyResponse.status(), 200);
  const historyBody = await historyResponse.json();
  const receipt = historyBody.data.find(item => item.election.title === "Browser E2E Admin Created Election");
  assert.ok(receipt?.receiptId, "Voting history must expose a receipt ID.");
  assert.ok(historyBody.data.every(item => !("candidateId" in item)), "History must not reveal the selected candidate.");

  const electionResponse = await page.request.get(apiUrl + "/api/elections", {
    headers: { authorization: "Bearer " + studentToken }
  });
  const electionBody = await electionResponse.json();
  const studentElection = electionBody.data.find(item => item.title === "Browser E2E Admin Created Election");
  assert.ok(studentElection, "Student election list must include the election created by Admin.");
  assert.equal(studentElection.id, adminCreatedElectionId, "Student must vote in the exact election created by Admin.");
  const candidateId = studentElection.candidates[0].id;
  const duplicateResponse = await page.request.post(apiUrl + "/api/elections/" + studentElection.id + "/vote", {
    headers: { authorization: "Bearer " + studentToken },
    data: { candidateId }
  });
  assert.equal(duplicateResponse.status(), 409, "A second vote must be rejected.");

  await receiptDialog.getByRole("button", { name: "Hoàn tất", exact: true }).click();
  await receiptDialog.waitFor({ state: "hidden", timeout: 5000 });

  const historyPageResponsePromise = page.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections/my/participations" && response.request().method() === "GET"
  );
  await page.getByRole("button", { name: "Lịch sử bỏ phiếu" }).click();
  const historyPageResponse = await historyPageResponsePromise;
  assert.equal(historyPageResponse.status(), 200,
    "Opening the history page must load the participation history.");
  assert.equal(studentHistoryRequestCount, 1,
    "History must be loaded once when the Student opens its page.");
  await page.getByText("Browser E2E Admin Created Election").waitFor({ timeout: 15000 });
  await page.getByText(receipt.receiptId).waitFor();

  await page.reload();
  await page.locator(".student-history-panel").getByRole("heading", { name: "Lịch sử bỏ phiếu" }).waitFor({ timeout: 15000 });
  await page.getByText(receipt.receiptId).waitFor({ timeout: 15000 });

  // Verify Student profile edits persist after reload and can be restored.
  await page.getByRole("button", { name: "Hồ sơ cá nhân" }).click();
  const profileForm = page.locator("form.student-account-form").nth(0);
  const originalFullName = await profileForm.getByLabel("Họ và tên").inputValue();
  const originalEmail = await profileForm.getByLabel("Email").inputValue();
  const profileSuffix = Date.now().toString(36).toLowerCase();
  const updatedFullName = "Student E2E Profile " + profileSuffix;
  const updatedEmail = "student-e2e-" + profileSuffix + "@example.test";

  await profileForm.getByLabel("Họ và tên").fill("");
  assert.equal(await profileForm.getByLabel("Họ và tên").evaluate(input => input.checkValidity()), false,
    "Browser validation must reject an empty required profile name.");
  await profileForm.getByLabel("Họ và tên").fill(updatedFullName);
  await profileForm.getByLabel("Email").fill(updatedEmail);
  const updateProfilePromise = page.waitForResponse(response =>
    response.url() === apiUrl + "/api/auth/me/profile" && response.request().method() === "PATCH"
  );
  await profileForm.getByRole("button", { name: "Lưu thay đổi" }).click();
  const updateProfileResponse = await updateProfilePromise;
  assert.equal(updateProfileResponse.status(), 200, "Student profile must update through the real API.");
  const updatedProfile = await updateProfileResponse.json();
  assert.equal(updatedProfile.user.fullName, updatedFullName);
  assert.equal(updatedProfile.user.email, updatedEmail);
  await page.reload();
  await page.locator(".student-profile-panel").waitFor({ state: "visible", timeout: 15000 });
  const reloadedProfileForm = page.locator("form.student-account-form").nth(0);
  assert.equal(await reloadedProfileForm.getByLabel("Họ và tên").inputValue(), updatedFullName,
    "Updated profile name must survive a browser reload.");
  assert.equal(await reloadedProfileForm.getByLabel("Email").inputValue(), updatedEmail,
    "Updated profile email must survive a browser reload.");

  await reloadedProfileForm.getByLabel("Họ và tên").fill(originalFullName);
  await reloadedProfileForm.getByLabel("Email").fill(originalEmail);
  const restoreProfilePromise = page.waitForResponse(response =>
    response.url() === apiUrl + "/api/auth/me/profile" && response.request().method() === "PATCH"
  );
  await reloadedProfileForm.getByRole("button", { name: "Lưu thay đổi" }).click();
  const restoreProfileResponse = await restoreProfilePromise;
  assert.equal(restoreProfileResponse.status(), 200, "E2E must restore the seeded Student profile after testing.");
  console.log("PASS real Student profile workflow: required-field validation, API update, reload persistence and cleanup");

  console.log("PASS real browser voting flow: login, ballot submission, receipt, history, duplicate-vote rejection, reload preserves Student page");

  // Refresh the Admin view after the independent Student session has completed voting.
  // This verifies the persisted OPEN state before the irreversible close operation.
  await adminPage.reload();
  await adminPage.locator("button.side-link").filter({ hasText: "Cuộc bầu cử" }).click();
  const beforeCloseResponse = await adminPage.request.get(apiUrl + "/api/elections", {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(beforeCloseResponse.status(), 200, "Admin must be able to reload the election state before closing.");
  const beforeCloseBody = await beforeCloseResponse.json();
  const beforeCloseElection = beforeCloseBody.data.find(item => item.id === adminCreatedElectionId);
  assert.equal(beforeCloseElection?.status, "OPEN",
    "The election must remain OPEN after the Student has submitted a ballot.");

  const adminElectionRow = adminPage.locator(".election-management-table tbody tr").filter({ hasText: "Browser E2E Admin Created Election" });
  assert.equal(await adminElectionRow.getByLabel("Trạng thái").inputValue(), "OPEN",
    "The refreshed Admin interface must show the persisted OPEN status before closing.");
  const closeResponsePromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections/" + adminCreatedElectionId + "/status" &&
    response.request().method() === "PATCH"
  );
  adminPage.once("dialog", dialog => dialog.accept());
  await adminElectionRow.getByLabel("Trạng thái").selectOption("CLOSED");
  const closeResponse = await closeResponsePromise;
  const closeRequestBody = closeResponse.request().postDataJSON();
  assert.deepEqual(closeRequestBody, { status: "CLOSED" },
    "Admin UI must submit the requested CLOSED status to the real backend.");
  assert.equal(closeResponse.status(), 200, "Admin UI must close the election after voting.");
  const closeBody = await closeResponse.json();
  assert.equal(closeBody.data.election.status, "CLOSED",
    "Backend must persist CLOSED instead of returning the previous election status: " + JSON.stringify(closeBody));

  // Reload the Admin page, then assert the rendered state after its dashboard data loads.
  // Do not read a navigation response body: Chromium may release that resource after reload.
  await adminPage.reload();
  const closedElectionRow = adminPage.locator(".election-management-table tbody tr")
    .filter({ hasText: "Browser E2E Admin Created Election" });
  await closedElectionRow.getByLabel("Trạng thái").waitFor();
  await adminPage.waitForFunction(() => {
    const row = Array.from(document.querySelectorAll(".election-management-table tbody tr"))
      .find(element => element.textContent?.includes("Browser E2E Admin Created Election"));
    return row?.querySelector('select[aria-label^="Trạng thái"]')?.value === "CLOSED";
  }, null, { timeout: 10000 });
  assert.equal(await closedElectionRow.getByLabel("Trạng thái").inputValue(), "CLOSED");
  assert.equal(await closedElectionRow.getByLabel("Trạng thái").isDisabled(), true,
    "A closed election must not be reopened through the Admin interface.");

  const persistedClosedListResponse = await adminPage.request.get(apiUrl + "/api/elections", {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(persistedClosedListResponse.status(), 200);
  const persistedClosedList = await persistedClosedListResponse.json();
  const persistedClosedElection = persistedClosedList.data.find(item => item.id === adminCreatedElectionId);
  assert.equal(persistedClosedElection?.status, "CLOSED",
    "A fresh API read must return the committed CLOSED status: " + JSON.stringify(persistedClosedElection));


  await adminPage.locator("button.side-link").filter({ hasText: "Báo cáo" }).click();
  const resultElectionSelect = adminPage.getByLabel("Cuộc bầu cử");
  await resultElectionSelect.selectOption(adminCreatedElectionId);
  await adminPage.getByText("Kết quả theo ứng viên", { exact: true }).waitFor();
  await adminPage.locator(".metric-label").getByText("Tổng số phiếu", { exact: true }).waitFor();
  await adminPage.getByText("1 phiếu · 100%", { exact: true }).waitFor();
  const resultResponse = await adminPage.request.get(apiUrl + "/api/elections/" + adminCreatedElectionId + "/results", {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(resultResponse.status(), 200, "Closed election results must be available to Admin.");
  const resultBody = await resultResponse.json();
  assert.equal(resultBody.data.summary.totalVotes, 1);
  assert.equal(resultBody.data.summary.eligibleCount, 1);
  assert.equal(resultBody.data.summary.participationCount, 1);
  assert.equal(resultBody.data.candidates[0].votes, 1);
  console.log("PASS real Admin close-and-results workflow: close through UI and verify published aggregate results");

  await adminPage.getByRole("heading", { name: "Kiểm toán Blockchain" }).waitFor();
  await adminPage.getByRole("button", { name: "Tạo và neo commitment" }).waitFor();
  adminPage.once("dialog", dialog => dialog.accept());
  const anchorResponsePromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections/" + adminCreatedElectionId + "/audit-anchor" &&
    response.request().method() === "POST"
  );
  await adminPage.getByRole("button", { name: "Tạo và neo commitment" }).click();
  const anchorResponse = await anchorResponsePromise;
  assert.equal(anchorResponse.status(), 200, "Admin UI must publish the result commitment to the disposable Hardhat chain.");
  await adminPage.getByText("Đã xác nhận trên Blockchain", { exact: true }).first().waitFor({ timeout: 15000 });

  const anchorReadResponse = await adminPage.request.get(apiUrl + "/api/elections/" + adminCreatedElectionId + "/audit-anchor", {
    headers: { authorization: "Bearer " + adminToken }
  });
  assert.equal(anchorReadResponse.status(), 200);
  const anchorReadBody = await anchorReadResponse.json();
  assert.equal(anchorReadBody.data.status, "CONFIRMED");
  assert.ok(anchorReadBody.data.transactionHash);
  assert.ok(!("encryptedVerificationData" in anchorReadBody.data), "Audit API must not expose encrypted verification payload.");

  const verifyResponsePromise = adminPage.waitForResponse(response =>
    response.url() === apiUrl + "/api/elections/" + adminCreatedElectionId + "/audit-anchor/verify" &&
    response.request().method() === "GET"
  );
  await adminPage.getByRole("button", { name: "Xác minh commitment" }).click();
  const verifyResponse = await verifyResponsePromise;
  assert.equal(verifyResponse.status(), 200);
  const verifyBody = await verifyResponse.json();
  assert.equal(verifyBody.data.verified, true);
  assert.equal(verifyBody.data.offChainValid, true);
  assert.equal(verifyBody.data.currentDataMatches, true,
    "A freshly rebuilt PostgreSQL result snapshot must match the anchored commitment.");
  assert.equal(verifyBody.data.onChainMatches, true);
  await adminPage.getByText("Dữ liệu hiện tại khớp snapshot đã neo và Commitment đã được xác nhận trên Blockchain.", { exact: true }).waitFor();
  await adminPage.getByText("Đã xác minh", { exact: true }).waitFor();

  // Tamper with one disposable test ballot, verify the live PostgreSQL snapshot is rejected,
  // then restore the exact row and verify that the original commitment passes again.
  const backendRequire = createRequire(new URL("../../backend/package.json", import.meta.url));
  const { Client } = backendRequire("pg");
  const auditTestDb = new Client({ connectionString: process.env.DATABASE_URL });
  await auditTestDb.connect();
  const ballotResult = await auditTestDb.query(
    'SELECT "id", "electionId", "candidateId", "createdAt" FROM "Ballot" WHERE "electionId" = $1 LIMIT 1',
    [adminCreatedElectionId]
  );
  const originalBallot = ballotResult.rows[0];
  assert.ok(originalBallot, "The disposable E2E election must contain a ballot to test live-data mismatch.");
  try {
    await auditTestDb.query('DELETE FROM "Ballot" WHERE "id" = $1', [originalBallot.id]);
    const mismatchVerifyResponse = await adminPage.request.get(
      apiUrl + "/api/elections/" + adminCreatedElectionId + "/audit-anchor/verify",
      { headers: { authorization: "Bearer " + adminToken } }
    );
    assert.equal(mismatchVerifyResponse.status(), 200);
    const mismatchVerifyBody = await mismatchVerifyResponse.json();
    assert.equal(mismatchVerifyBody.data.offChainValid, true,
      "The original encrypted snapshot and salt must remain valid after live DB tampering.");
    assert.equal(mismatchVerifyBody.data.currentDataMatches, false,
      "A changed PostgreSQL ballot set must not match the anchored snapshot.");
    assert.equal(mismatchVerifyBody.data.onChainMatches, true,
      "The original on-chain commitment must remain unchanged.");
    assert.equal(mismatchVerifyBody.data.verified, false,
      "Verification must fail when current PostgreSQL data differs from the anchored snapshot.");

    await adminPage.getByRole("button", { name: "Xác minh commitment" }).click();
    await adminPage.getByText("Phát hiện dữ liệu PostgreSQL hiện tại khác snapshot đã neo. Kết quả xác minh không đạt.", { exact: true }).waitFor();
    const currentDataCheck = adminPage.locator(".audit-verification-result .audit-check-row").nth(1);
    await currentDataCheck.getByText("Không đạt", { exact: true }).waitFor();
  } finally {
    await auditTestDb.query(
      'INSERT INTO "Ballot" ("id", "electionId", "candidateId", "createdAt") VALUES ($1, $2, $3, $4)',
      [originalBallot.id, originalBallot.electionId, originalBallot.candidateId, originalBallot.createdAt]
    );
    await auditTestDb.end();
  }

  const restoredVerifyResponse = await adminPage.request.get(
    apiUrl + "/api/elections/" + adminCreatedElectionId + "/audit-anchor/verify",
    { headers: { authorization: "Bearer " + adminToken } }
  );
  assert.equal(restoredVerifyResponse.status(), 200);
  const restoredVerifyBody = await restoredVerifyResponse.json();
  assert.equal(restoredVerifyBody.data.currentDataMatches, true,
    "Restoring the exact PostgreSQL ballot row must restore a matching live snapshot.");
  assert.equal(restoredVerifyBody.data.verified, true,
    "The original commitment must verify again after the test data is restored.");

  await adminPage.getByRole("button", { name: "Xác minh commitment" }).click();
  await adminPage.getByText("Dữ liệu hiện tại khớp snapshot đã neo và Commitment đã được xác nhận trên Blockchain.", { exact: true }).waitFor();
  console.log("PASS real Admin Blockchain audit workflow: unchanged data passes, tampered PostgreSQL data fails, restored data passes again without changing the on-chain commitment");
} finally {
  await adminPage.close();
  await browser.close();
}
