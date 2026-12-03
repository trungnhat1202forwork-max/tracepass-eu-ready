import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless: true });

try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      locale: "vi-VN",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(base + "/", { waitUntil: "domcontentloaded" });
      const footer = page.locator("footer.tp-home-footer");
      await footer.getByRole("heading", { name: "GIẢI PHÁP" }).waitFor();
      await footer.getByRole("heading", { name: "KHÔNG GIAN" }).waitFor();
      await footer.getByRole("heading", { name: "NỀN TẢNG" }).waitFor();
      for (const [name, href] of [
        ["Doanh nghiệp / SME", "/workspace/doanh-nghiep"],
        ["Nhà cung cấp / Supplier", "/workspace/nha-cung-cap"],
        ["Khách hàng / Buyer", "/workspace/khach-hang"],
      ]) {
        const link = footer.getByRole("link", { name });
        if (await link.getAttribute("href") !== href) throw new Error("Wrong footer route " + name);
      }
      const dimensions = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        vw: innerWidth,
      }));
      if (dimensions.sw > dimensions.vw + 1) throw new Error("Homepage footer overflow " + JSON.stringify(dimensions));
      console.log("PASS SaaS 4-column footer and three role routes " + width);
    } finally { await page.close(); }
  }

  const roles = [
    { path: "/workspace/doanh-nghiep", heading: "Workspace doanh nghiệp" },
    { path: "/workspace/nha-cung-cap", heading: "Workspace nhà cung cấp" },
    { path: "/workspace/khach-hang", heading: "Workspace khách hàng" },
  ];
  for (const role of roles) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    try {
      const response = await page.goto(base + role.path, { waitUntil: "domcontentloaded" });
      if (!response || response.status() !== 200) throw new Error(role.path + " status " + response?.status());
      await page.getByRole("heading", { name: role.heading, exact: true }).waitFor();
      await page.getByRole("link", { name: "Doanh nghiệp", exact: true }).first().waitFor();
      await page.getByRole("link", { name: "Nhà cung cấp", exact: true }).first().waitFor();
      const hasFakeOrganization = await page.locator(".tp-saas-shell").getByText("Vision Textile JSC").count();
      if (hasFakeOrganization) throw new Error(role.path + " leaked example organization into Cloud view");
      console.log("PASS role-specific Cloud navigation and no sample organization " + role.path);
    } finally { await page.close(); }
  }

  const auth = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  try {
    await auth.goto(base + "/dang-nhap", { waitUntil: "domcontentloaded" });
    await auth.getByRole("heading", { name: "Chào mừng đến TRACEPASS" }).waitFor();
    await auth.getByRole("tab", { name: "Tạo tài khoản" }).click();
    await auth.getByRole("button", { name: "Tạo tài khoản B2B" }).waitFor();
    await auth.getByRole("tab", { name: "Đăng nhập" }).click();
    await auth.getByRole("button", { name: "Hiện mật khẩu" }).click();
    const pass = auth.locator('input[autocomplete="current-password"]');
    if (await pass.getAttribute("type") !== "text") throw new Error("Password visibility toggle did not work");
    await auth.getByRole("button", { name: "Ẩn mật khẩu" }).click();
    if (await pass.getAttribute("type") !== "password") throw new Error("Password reveal toggle did not restore masking");
    console.log("PASS branded Auth with signup and working password visibility");
  } finally { await auth.close(); }

  const supplierExample = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  try {
    await supplierExample.goto(base + "/cong-nha-cung-cap", { waitUntil: "domcontentloaded" });
    await supplierExample.getByText(/KHÔNG GIAN MINH HỌA/).first().waitFor();
    await supplierExample.getByRole("link", { name: /Mở workspace trực tuyến/ }).first().waitFor();
    console.log("PASS old Supplier mock explicitly identified as local example");
  } finally { await supplierExample.close(); }
} finally {
  await browser.close();
}
