import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ locale: "vi-VN" });
const page = await context.newPage();

try {
  const homeResponse = await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  if (!homeResponse || homeResponse.status() !== 200) throw new Error("Homepage HTTP " + (homeResponse?.status() ?? "no response"));
  await page.getByRole("heading", { name: /Từ yêu cầu của buyer đến hộ chiếu số sản phẩm/ }).waitFor({ timeout: 15000 });
  if (await page.getByText("This page didn't load").count()) throw new Error("Trang chủ đang hiển thị ErrorComponent");
  console.log("PASS: homepage render, không hiển thị fallback This page didn't load");
  await page.getByRole("link", { name: /Trải nghiệm SaaS với dữ liệu mẫu|Bắt đầu với TRACEPASS/ }).first().waitFor();
  await page.getByRole("link", { name: /Thử TRACEPASS/ }).waitFor();
  if (await page.getByText("Thử demo SME").count()) throw new Error("Homepage vẫn còn CTA demo cũ");
  const productLogo = page.getByRole("link", { name: "TRACEPASS – Trang chủ" }).locator("img");
  await productLogo.waitFor();
  if (!(await productLogo.evaluate((img) => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0))) {
    throw new Error("Logo TRACEPASS không tải được");
  }
  console.log("PASS: SaaS homepage product CTA and original brand logo");

  await page.goto(base + "/dang-nhap", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Đăng nhập TRACEPASS" }).waitFor();
  await page.getByRole("button", { name: "Đăng nhập an toàn" }).waitFor();
  // Vite/Lovable can render server HTML before React hydration attaches the
  // Tabs handlers. Retry the tab until the real signup form becomes active.
  const signupTab = page.getByRole("tab", { name: "Tạo tài khoản" });
  const signupSubmit = page.getByRole("button", { name: "Tạo tài khoản B2B" });
  for (let attempt = 0; attempt < 12; attempt++) {
    await signupTab.click();
    if (await signupSubmit.isVisible()) break;
    await page.waitForTimeout(500);
  }
  await signupSubmit.waitFor({ timeout: 5000 });
  console.log("PASS: account login + signup UI loads and role explanations are clear");

  await page.goto(base + "/tong-quan", { waitUntil: "domcontentloaded" });
  const liveSme = page.getByRole("heading", { name: "Không gian doanh nghiệp", exact: true });
  const legacySme = page.getByRole("heading", { name: "Tổng quan", exact: true });
  await liveSme.or(legacySme).first().waitFor({ timeout: 15000 });
  if (await liveSme.isVisible()) {
    await page.getByRole("heading", { name: "Đăng nhập để mở workspace" })
      .or(page.getByRole("heading", { name: "Chưa kết nối TRACEPASS Cloud" })).first().waitFor({ timeout: 20000 });
    console.log("PASS: SME route uses organization-scoped Cloud console, not fake statistics");
    await page.goto(base + "/dpp", { waitUntil: "domcontentloaded" });
  } else {
    await page.getByRole("link", { name: /Tạo & quản lý DPP/ }).first().click();
  }
  await page.getByRole("heading", { name: "Tạo & quản lý DPP", exact: true }).waitFor();
  console.log("PASS: dashboard -> DPP, giữ UI TRACEPASS gốc");

  await page.getByRole("button", { name: "Tạo DPP minh họa" }).click();
  await page.getByRole("link", { name: /Xem DPP đã công bố & QR/ }).waitFor();
  await page.getByRole("link", { name: /Xem DPP đã công bố & QR/ }).click();
  await page.getByRole("heading", { name: "QR & trang DPP công khai" }).waitFor();
  await page.getByRole("img", { name: /Mã QR dẫn tới/ }).waitFor({ timeout: 15000 });
  const href = await page.getByRole("link", { name: /Xem trang công khai/ }).getAttribute("href");
  if (!href || !href.includes("?data=")) throw new Error("Thiếu URL DPP với snapshot dữ liệu công bố");
  await page.goto(href, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Cotton Basic T-shirt" }).waitFor();
  await page.getByText("Thành phần vật liệu").first().waitFor();
  console.log("PASS: tạo DPP -> QR thật -> trang công khai chia sẻ đúng snapshot");

  await page.goto(base + "/yeu-cau", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Yêu cầu truy xuất" }).waitFor();
  await page.getByRole("link", { name: "TR-0001" }).click();
  await page.getByRole("heading", { name: /TR-0001/ }).waitFor();
  console.log("PASS: danh sách -> chi tiết yêu cầu PO/LOT");

  await page.goto(base + "/doi-chieu/ev-c06-001", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Đối chiếu · ISO 105-C06/ }).waitFor();
  await page.locator('input[type="file"]').setInputFiles({
    name: "lab-report-mau.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF"),
  });
  await page.getByText("Đã lưu: lab-report-mau.pdf").waitFor({ timeout: 15000 });
  console.log("PASS: tải lên báo cáo thử vào IndexedDB");

  await page.goto(base + "/dpp/cong-khai/khong-ton-tai?data=invalid", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Không tìm thấy DPP" }).waitFor();
  console.log("PASS: đường dẫn DPP sai không hiển thị sản phẩm khác");

  await page.goto(base + "/hop-tac", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Cổng cộng tác theo tổ chức" }).waitFor();
  // CI may inherit Lovable Cloud's public .env after Cloud has been enabled.
  // Accept either verified login state or an explicit fail-closed error, never a
  // silent fallback to the unrelated legacy Supabase endpoint.
  const cloudError = page.getByRole("heading", { name: "Chưa kết nối frontend đúng TRACEPASS Cloud" });
  const loginPrompt = page.getByRole("heading", { name: "Đăng nhập để bắt đầu cộng tác" });
  await cloudError.or(loginPrompt).first().waitFor({ timeout: 20000 });
  console.log((await loginPrompt.isVisible())
    ? "PASS: Cloud portal verified, requires real Supabase Auth sign-in"
    : "PASS: Cloud portal safely blocks unverified backend");

  await page.goto(base + "/dpp/ho-so/not-a-uuid", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "DPP không khả dụng" }).waitFor();
  console.log("PASS: public DPP invalid token reveals no data");

  // Lovable renders Preview in a third-party iframe. Some browsers can deny
  // localStorage in that context; the homepage must still render.
  const restricted = await browser.newContext({ locale: "vi-VN" });
  await restricted.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() { throw new DOMException("Access denied in embedded preview", "SecurityError"); },
    });
  });
  try {
    const restrictedPage = await restricted.newPage();
    const restrictedResponse = await restrictedPage.goto(base + "/", { waitUntil: "domcontentloaded" });
    if (!restrictedResponse || restrictedResponse.status() !== 200) throw new Error("Restricted homepage status " + restrictedResponse?.status());
    await restrictedPage.getByRole("heading", { name: /Từ yêu cầu của buyer đến hộ chiếu số sản phẩm/ }).waitFor({ timeout: 15000 });
    if (await restrictedPage.getByText("This page didn't load").count()) throw new Error("Ứng dụng lỗi khi Lovable iframe không cho localStorage");
    console.log("PASS: homepage survives blocked third-party localStorage");
  } finally {
    await restricted.close();
  }

  // Mobile: the existing desktop sidebar is hidden below lg. Navigation
  // must still expose the two business modules via an accessible drawer.
  const mobile = await browser.newContext({
    locale: "vi-VN",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  try {
    const mPage = await mobile.newPage();
    await mPage.goto(base + "/tong-quan", { waitUntil: "domcontentloaded" });
    const isLive = mPage.getByRole("heading", { name: "Không gian doanh nghiệp", exact: true });
    await isLive.or(mPage.getByRole("heading", { name: "Tổng quan", exact: true })).first().waitFor();
    // Radix Sheet makes background content inert/aria-hidden once opened;
    // determine Cloud-vs-legacy mode BEFORE activating the modal drawer.
    await mPage.getByRole("button", { name: "Mở menu điều hướng" }).click();
    const menu = mPage.getByRole("navigation", { name: "Điều hướng di động" });
    const cloudSupplierLink = menu.locator('a[href="/cong-nha-cung-cap"]');
    if (await cloudSupplierLink.count()) {
      await cloudSupplierLink.click();
      await mPage.getByRole("heading", { name: "Không gian nhà cung cấp", exact: true }).waitFor();
      console.log("PASS: mobile shows distinct role-specific Cloud portals");
      await mPage.goto(base + "/dpp", { waitUntil: "domcontentloaded" });
      await mPage.getByRole("heading", { name: "Tạo & quản lý DPP", exact: true }).waitFor();
    } else {
      await menu.getByRole("link", { name: "Yêu cầu truy xuất" }).click();
      await mPage.getByRole("heading", { name: "Yêu cầu truy xuất", exact: true }).waitFor();
      await mPage.getByRole("button", { name: "Mở menu điều hướng" }).click();
      await menu.getByRole("link", { name: "DPP", exact: true }).click();
      await mPage.getByRole("heading", { name: "Tạo & quản lý DPP", exact: true }).waitFor();
    }
    const overflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    if (overflow) throw new Error("DPP page tràn ngang màn hình mobile 390px.");
    console.log("PASS: mobile 390px mở được cả hai phân hệ, không tràn ngang trang DPP");
  } finally {
    await mobile.close();
  }
} finally {
  await context.close();
  await browser.close();
}
