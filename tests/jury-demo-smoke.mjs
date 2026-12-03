import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ locale: "vi-VN", viewport: { width: 1360, height: 900 } });
try {
  // The old 5-step link must no longer compete with the real SaaS workflow.
  await page.goto(base + "/trai-nghiem", { waitUntil: "domcontentloaded" });
  await page.waitForURL(/\/quy-trinh\?demo=1/, { timeout: 20000 });
  await page.getByRole("heading", { name: /Một yêu cầu Buyer\. Một chuỗi dữ liệu/ }).waitFor({ timeout: 20000 });
  await page.getByText("PO-45812").first().waitFor();
  await page.getByText("LOT-2611-A").first().waitFor();
  console.log("PASS: legacy demo URL redirects to the single six-step SaaS workflow");

  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.locator('a[href="/quy-trinh?demo=1"]').first().waitFor();
  console.log("PASS: homepage links to canonical guided workflow");
} finally {
  await page.close();
  await browser.close();
}
