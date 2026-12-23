import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";

const browserName = process.env.PLAYWRIGHT_BROWSER || "chromium";
const browserTypes = { chromium, firefox, webkit };
const browserType = browserTypes[browserName];
if (!browserType) throw new Error(`Unsupported PLAYWRIGHT_BROWSER: ${browserName}`);
const browser = await browserType.launch({ headless: true });
const failures = [];

async function runRole(role, viewportWidth) {
  const page = await browser.newPage({ viewport: { width: viewportWidth, height: 844 } });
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

  async function assertNoHorizontalOverflow(context) {
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth
    }));
    assert.ok(
      dimensions.document <= dimensions.viewport + 1 && dimensions.body <= dimensions.viewport + 1,
      `Horizontal overflow at ${viewportWidth}px after ${context}: ${JSON.stringify(dimensions)}`
    );
  }

  await page.goto("http://127.0.0.1:5173");
  await page.getByLabel("Mã sinh viên / Tài khoản").fill(role === "ADMIN" ? "ADMIN" : "SV001");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("password123");
  await page.getByRole("button", { name: /ĐĂNG NHẬP/i }).click();
  await page.getByRole("button", { name: /Tổng quan/i }).waitFor({ state: "visible", timeout: 15000 });
  await assertNoHorizontalOverflow("login");

  const expected = role === "ADMIN"
    ? ["Cuộc bầu cử", "Ứng viên", "Sinh viên", "Lớp học", "Báo cáo", "Quản lý Rules"]
    : ["Cuộc bầu cử", "Lá phiếu", "Lịch sử bỏ phiếu", "Hồ sơ cá nhân"];

  for (const label of expected) {
    const menu = page.getByRole("button", { name: new RegExp(label, "i") }).first();
    await menu.waitFor({ state: "visible", timeout: 10000 });
    await menu.click();
    await page.waitForTimeout(100);
    await assertNoHorizontalOverflow(`navigation to ${label}`);
  }

  const bodyText = await page.locator("body").innerText();
  assert.match(bodyText, /E-VOTING/);
  assert.match(bodyText, /Tổng quan/);
  assert.doesNotMatch(bodyText, /Overview|Switch to English|Switch to Vietnamese/);
  await page.locator('button[title="Switch to English"], button[title="Switch to Vietnamese"]').waitFor({ state: "detached" });

  await page.getByRole("button", { name: "Đổi giao diện sáng tối" }).click();
  assert.ok(await page.locator("main.dashboard").evaluate(element => element.classList.contains("theme-dark")));
  await assertNoHorizontalOverflow("theme toggle");

  console.log(`PASS ${browserName}: responsive navigation ${role} at ${viewportWidth}px, Vietnamese-only interface, dark mode, no horizontal overflow`);
  await page.close();
}

try {
  for (const viewportWidth of [390, 768, 1280]) {
    for (const role of ["ADMIN", "STUDENT"]) {
      try {
        await runRole(role, viewportWidth);
      } catch (error) {
        failures.push({ role, viewportWidth, error: error instanceof Error ? error.message : String(error) });
        console.error(`FAIL responsive browser navigation: ${role} at ${viewportWidth}px`, error);
      }
    }
  }
} finally {
  await browser.close();
}
if (failures.length) process.exit(1);
