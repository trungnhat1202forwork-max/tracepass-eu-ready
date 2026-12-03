import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ locale: "vi-VN", viewport: { width: 1360, height: 900 } });
const page = await context.newPage();

try {
  const response = await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  if (!response || response.status() !== 200) throw new Error("Original SaaS homepage unavailable");
  await page.getByRole("img", { name: "Mô phỏng mạng lưới dữ liệu chuỗi cung ứng" }).waitFor();
  const cta = page.locator('a[data-demo-entry][href="/tong-quan?demo=1"]').first();
  await cta.waitFor({ timeout: 20000 });
  await cta.click();
  await page.waitForURL(/\/tong-quan$/, { timeout: 20000 });
  await page.getByRole("heading", { name: "Không gian doanh nghiệp" }).waitFor({ timeout: 20000 });
  await page.getByText("PO-45812").first().waitFor();
  await page.getByText("1/3 mục đã tiếp nhận").waitFor();
  const sampleFlag = await page.evaluate(() => window.sessionStorage.getItem("tracepass.demo.active.v1"));
  if (sampleFlag !== "1") throw new Error("CTA did not enable browser-isolated demo mode");
  const legacyKey = await page.evaluate(() => window.localStorage.getItem("tracepass.workspace.v1"));
  if (legacyKey) throw new Error("Demo must not write over existing non-demo browser workspace key");
  console.log("PASS: original animated SaaS homepage enters seeded SME demo without real authentication");

  await page.goto(base + "/cong-nha-cung-cap", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Không gian nhà cung cấp" }).waitFor();
  await page.getByText("LOT-2611-A").first().waitFor();
  await page.getByRole("button", { name: "Gửi khai báo demo cho SME" }).click();
  await page.getByText("1").first().waitFor();
  await page.goto(base + "/tong-quan", { waitUntil: "domcontentloaded" });
  await page.getByText("2/3 mục đã tiếp nhận").waitFor();
  console.log("PASS: Supplier submission updates only the same local demo workspace used by SME");

  await page.getByRole("button", { name: /Khôi phục dữ liệu demo/ }).click();
  await page.getByText("1/3 mục đã tiếp nhận").waitFor();
  console.log("PASS: demo reset restores seed in isolated browser storage");

  await page.getByRole("button", { name: /Thoát demo · Đăng nhập thật/ }).click();
  await page.waitForURL(/\/dang-nhap$/, { timeout: 20000 });
  await page.getByRole("heading", { name: "Đăng nhập TRACEPASS" }).waitFor();
  const current = await page.evaluate(() => window.sessionStorage.getItem("tracepass.demo.active.v1"));
  if (current !== null) throw new Error("Exit from demo did not clear session demo mode");
  console.log("PASS: exit returns to real Auth, without impersonating SME/Supplier server permissions");
} finally {
  await context.close();
  await browser.close();
}
