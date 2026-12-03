import { chromium } from "playwright";

const base = "https://id-preview--2292569a-97a5-4139-bb71-67625e071e18.lovable.app";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ locale: "vi-VN" });
const browserErrors = [];
page.on("pageerror", (e) => browserErrors.push(e.message));

try {
  const res = await page.goto(base + "/hop-tac", { waitUntil: "domcontentloaded", timeout: 40000 });
  if (!res || res.status() !== 200) throw new Error("Preview HTTP " + res?.status());
  await page.getByRole("heading", { name: "Cổng cộng tác trực tuyến" }).waitFor({ timeout: 20000 });
  await page.getByText("Đang kiểm tra kết nối Supabase và đăng nhập…").waitFor({ state: "hidden", timeout: 25000 });
  const disconnected = page.getByRole("heading", { name: "Chưa kết nối frontend đúng TRACEPASS Cloud" });
  if (await disconnected.isVisible()) {
    throw new Error("Lovable Preview vẫn chưa inject URL/key của Cloud cho frontend. Không thể xác nhận kết nối thật.");
  }
  await page.getByRole("heading", { name: "Đăng nhập để bắt đầu cộng tác" }).waitFor({ timeout: 15000 });
  console.log("PASS: Lovable Preview route /hop-tac kết nối đúng Cloud và yêu cầu đăng nhập.");

  await page.goto(base + "/dpp/ho-so/00000000-0000-0000-0000-000000000000", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "DPP không khả dụng" }).waitFor({ timeout: 20000 });
  console.log("PASS: token DPP không tồn tại không trả dữ liệu.");
  if (browserErrors.length) throw new Error("JS page errors: " + browserErrors.join(" | "));
} finally {
  await browser.close();
}
