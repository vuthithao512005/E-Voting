import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ headless: true });
const failures = [];

async function runRole(role) {
  const page = await browser.newPage();
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const user = role === "ADMIN"
      ? { id: "admin-e2e", studentCode: "ADMIN", fullName: "Admin E2E", email: "admin@example.test", role: "ADMIN" }
      : { id: "student-e2e", studentCode: "SV001", fullName: "Student E2E", email: "student@example.test", role: "STUDENT" };
    let body = [];
    if (path.endsWith("/health")) body = { database: "ok" };
    else if (path.endsWith("/auth/login")) body = { token: "e2e-token", user };
    else if (path.endsWith("/auth/me")) body = { user };
    else if (path.endsWith("/elections/my/participations")) body = { data: [] };
    else body = { data: [] };
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });

  await page.goto("http://127.0.0.1:5173");
  await page.getByLabel("Mã sinh viên / Tài khoản").fill(role === "ADMIN" ? "ADMIN" : "SV001");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("password123");
  await page.getByRole("button", { name: /ĐĂNG NHẬP/i }).click();
  await page.getByRole("button", { name: /Tổng quan/i }).waitFor({ state: "visible", timeout: 15000 });

  const expected = role === "ADMIN"
    ? ["Cuộc bầu cử", "Ứng viên", "Sinh viên", "Lớp học", "Báo cáo", "Quản lý Rules"]
    : ["Cuộc bầu cử", "Lá phiếu", "Lịch sử bỏ phiếu", "Hồ sơ cá nhân"];

  for (const label of expected) {
    const menu = page.getByRole("button", { name: new RegExp(label, "i") }).first();
    await menu.waitFor({ state: "visible", timeout: 10000 });
    await menu.click();
    await page.waitForTimeout(150);
  }

  const bodyText = await page.locator("body").innerText();
  assert.match(bodyText, /E-VOTING/);
  if (role === "ADMIN") assert.match(bodyText, /Quản lý sinh viên|Student Management/);
  else assert.match(bodyText, /Lá phiếu|Voting/);
  await page.close();
}

try {
  for (const role of ["ADMIN", "STUDENT"]) {
    try {
      await runRole(role);
      console.log(`PASS browser navigation smoke: ${role}`);
    } catch (error) {
      failures.push({ role, error: error instanceof Error ? error.message : String(error) });
      console.error(`FAIL browser navigation smoke: ${role}`, error);
    }
  }
} finally {
  await browser.close();
}
if (failures.length) process.exit(1);
