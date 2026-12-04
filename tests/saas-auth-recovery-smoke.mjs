import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ locale: "vi-VN", viewport: { width: 1280, height: 840 } });
try {
  await page.goto(base + "/dang-nhap", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Đăng nhập TRACEPASS" }).waitFor({ timeout: 16000 });
  await page.getByRole("button", { name: "Quên mật khẩu?" }).click();
  await page.getByRole("button", { name: "Gửi email khôi phục" }).waitFor();
  await page.getByLabel("Email công việc").waitFor();
  await page.getByRole("button", { name: "Quay lại đăng nhập" }).click();
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).waitFor();
  console.log("PASS: recover-password request UI and return to login are navigable");

  await page.goto(base + "/dang-nhap?mode=recover", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Mật khẩu mới").waitFor();
  if (!(await page.getByRole("button", { name: "Lưu mật khẩu mới" }).isDisabled())) {
    throw new Error("The update-password action must be disabled until a valid password is entered");
  }
  await page.getByLabel("Mật khẩu mới").fill("12345678");
  if (await page.getByRole("button", { name: "Lưu mật khẩu mới" }).isDisabled()) {
    throw new Error("A password with eight characters should enable the action");
  }
  console.log("PASS: recovery callback UI validates password length without touching real accounts");

  const invite = "12345678-1234-4234-9234-123456789abc";
  await page.goto(base + "/hop-tac?invite=" + invite, { waitUntil: "domcontentloaded" });
  const login = page.getByRole("link", { name: "Đăng nhập / Tạo tài khoản" });
  await login.waitFor({ timeout: 16000 });
  const href = await login.getAttribute("href");
  if (!href || !href.includes(encodeURIComponent("/hop-tac?invite=" + invite))) {
    throw new Error("The invite code was not preserved through login link");
  }
  console.log("PASS: verified organization invite can be resumed after login");
} finally {
  await page.close();
  await browser.close();
}
