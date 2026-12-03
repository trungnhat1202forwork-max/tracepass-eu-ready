import { chromium } from "playwright";

const base = "https://id-preview--2292569a-97a5-4139-bb71-67625e071e18.lovable.app";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ locale: "vi-VN" });
const browserErrors = [];
page.on("pageerror", (e) => browserErrors.push(e.message));

try {
  const home = await page.goto(base + "/", { waitUntil: "domcontentloaded", timeout: 40000 });
  if (!home || home.status() !== 200) throw new Error("Preview Homepage HTTP " + home?.status());
  await page.getByRole("heading", { level: 1, name: /Từ yêu cầu của buyer/ }).waitFor({ timeout: 20000 });
  const links = page.locator(".tp-home-network-card");
  if (await links.count() !== 4) throw new Error("Lovable Preview is missing the four-card TRACEPASS motion hero");
  const styles = await page.evaluate(() => {
    const flow = document.querySelector(".tp-home-network-path-motion");
    const pulse = document.querySelector(".tp-home-network-signal");
    const hub = document.querySelector(".tp-home-network-center");
    return {
      dash: flow ? getComputedStyle(flow).animationName : "none",
      pulse: pulse ? getComputedStyle(pulse).animationName : "none",
      hub: Boolean(hub),
    };
  });
  if (!styles.hub || !styles.dash.includes("tp-home-network-dash")
    || !styles.pulse.includes("tp-home-network-signal")) {
    throw new Error("Lovable Preview has not loaded the connected TRACEPASS motion hero: "
      + JSON.stringify(styles));
  }
  console.log("PASS: real Lovable Preview shows four connected animated TRACEPASS cards");

  const res = await page.goto(base + "/hop-tac", { waitUntil: "domcontentloaded", timeout: 40000 });
  if (!res || res.status() !== 200) throw new Error("Preview HTTP " + res?.status());
  await page.getByRole("heading", { name: "Cổng cộng tác theo tổ chức" }).waitFor({ timeout: 20000 });
  await page.getByText("Đang kiểm tra kết nối Supabase và đăng nhập…").waitFor({ state: "hidden", timeout: 25000 });
  const disconnected = page.getByRole("heading", { name: "Chưa kết nối frontend đúng TRACEPASS Cloud" });
  if (await disconnected.isVisible()) {
    throw new Error("Lovable Preview vẫn chưa inject URL/key của Cloud cho frontend. Không thể xác nhận kết nối thật.");
  }
  await page.getByRole("heading", { name: "Đăng nhập để bắt đầu cộng tác" }).waitFor({ timeout: 15000 });
  console.log("PASS: Lovable Preview route /hop-tac kết nối đúng Cloud và yêu cầu đăng nhập.");

  for (const [path, heading] of [
    ["/tong-quan", "Không gian doanh nghiệp"],
    ["/cong-nha-cung-cap", "Không gian nhà cung cấp"],
  ]) {
    const route = await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 40000 });
    if (!route || route.status() !== 200) throw new Error("Cloud workspace HTTP " + route?.status() + " at " + path);
    await page.getByRole("heading", { name: heading, exact: true }).waitFor({ timeout: 20000 });
    await page.getByRole("heading", { name: "Đăng nhập để bắt đầu cộng tác" }).waitFor({ timeout: 15000 });
    if (await page.getByText("Vision Textile JSC").count()) throw new Error("Cloud workspace leaks mock organization name into unauthenticated UI");
  }
  console.log("PASS: SME and Supplier workspace URLs are distinct and require real authentication");
  await page.goto(base + "/dang-nhap", { waitUntil: "domcontentloaded", timeout: 40000 });
  await page.getByRole("heading", { name: "Đăng nhập TRACEPASS" }).waitFor({ timeout: 20000 });
  await page.getByRole("tab", { name: "Tạo tài khoản" }).waitFor();
  console.log("PASS: login/signup form is present, no credentials submitted");

  await page.goto(base + "/dpp/ho-so/00000000-0000-0000-0000-000000000000", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "DPP không khả dụng" }).waitFor({ timeout: 20000 });
  console.log("PASS: token DPP không tồn tại không trả dữ liệu.");
  if (browserErrors.length) throw new Error("JS page errors: " + browserErrors.join(" | "));
} finally {
  await browser.close();
}
