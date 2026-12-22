import { chromium } from "playwright";
import assert from "node:assert/strict";

const baseUrl = "http://127.0.0.1:5173";
const apiUrl = "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
let studentToken = "";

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
  const election = page.locator(".voting-election-card").filter({ hasText: "Browser E2E Voting Flow" });
  await election.waitFor({ state: "visible", timeout: 15000 });
  await election.getByRole("button", { name: "Xem ứng viên và bỏ phiếu" }).click();
  await election.getByRole("button", { name: /Candidate Browser E2E/ }).click();

  page.once("dialog", dialog => dialog.accept());
  await election.getByRole("button", { name: "Xác nhận bỏ phiếu" }).click();
  await page.getByText("Bỏ phiếu thành công. Phiếu của bạn đã được ghi nhận.").waitFor({ timeout: 15000 });
  const receiptDialog = page.getByRole("dialog", { name: "Ghi nhận bỏ phiếu thành công" });
  await receiptDialog.getByText("Mã biên nhận", { exact: true }).waitFor({ timeout: 15000 });

  const historyResponse = await page.request.get(apiUrl + "/api/elections/my/participations", {
    headers: { authorization: "Bearer " + studentToken }
  });
  assert.equal(historyResponse.status(), 200);
  const historyBody = await historyResponse.json();
  const receipt = historyBody.data.find(item => item.election.title === "Browser E2E Voting Flow");
  assert.ok(receipt?.receiptId, "Voting history must expose a receipt ID.");
  assert.ok(historyBody.data.every(item => !("candidateId" in item)), "History must not reveal the selected candidate.");

  const electionResponse = await page.request.get(apiUrl + "/api/elections", {
    headers: { authorization: "Bearer " + studentToken }
  });
  const electionBody = await electionResponse.json();
  const fixtureElection = electionBody.data.find(item => item.title === "Browser E2E Voting Flow");
  assert.ok(fixtureElection, "Student election list must include the fixture election.");
  const candidateId = fixtureElection.candidates[0].id;
  const duplicateResponse = await page.request.post(apiUrl + "/api/elections/" + fixtureElection.id + "/vote", {
    headers: { authorization: "Bearer " + studentToken },
    data: { candidateId }
  });
  assert.equal(duplicateResponse.status(), 409, "A second vote must be rejected.");

  await receiptDialog.getByRole("button", { name: "Hoàn tất", exact: true }).click();
  await receiptDialog.waitFor({ state: "hidden", timeout: 5000 });

  await page.getByRole("button", { name: "Lịch sử bỏ phiếu" }).click();
  await page.getByText("Browser E2E Voting Flow").waitFor({ timeout: 15000 });
  await page.getByText(receipt.receiptId).waitFor();
  console.log("PASS real browser voting flow: login, ballot submission, receipt, history, duplicate-vote rejection");
} finally {
  await browser.close();
}
