import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ locale: "vi-VN", viewport: { width: 1360, height: 900 } });

try {
  await page.goto(base + "/trai-nghiem", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Từ yêu cầu Buyer đến DPP/ }).waitFor({ timeout: 20000 });
  await page.getByText("PO-45812").first().waitFor();
  await page.getByText("LOT-2611-A").first().waitFor();

  const supplierTab = page.getByRole("button", { name: "Nhà cung cấp", exact: true });
  await supplierTab.click();
  const submit = page.getByRole("button", { name: "Mô phỏng gửi hồ sơ cho SME" });
  await submit.waitFor();
  await submit.click();

  const qa = page.getByRole("button", { name: "Mô phỏng QA đối chiếu" });
  await qa.waitFor();
  await qa.click();

  const draftBtn = page.getByRole("button", { name: "Tạo bản nháp minh họa" });
  await draftBtn.click();
  await page.getByText("Bản nháp phản hồi Buyer").waitFor();
  const draft = page.getByText("Kính gửi Nordic Apparel AB,", { exact: false });
  await draft.waitFor();
  await page.getByText("CHƯA gọi mô hình AI thật").waitFor();

  const dppBtn = page.getByRole("button", { name: "Tạo DPP & QR minh họa" });
  await dppBtn.click();
  const link = page.getByRole("link", { name: /Mở DPP công khai minh họa/ });
  await link.waitFor();
  const url = await link.getAttribute("href");
  if (!url || !url.includes("/dpp/cong-khai/") || !url.includes("?data=")) {
    throw new Error("Demo must produce a real public demo DPP link with a selected snapshot");
  }
  await page.getByRole("img", { name: /Mã QR dẫn tới/ }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /Đặt lại/ }).click();
  await page.getByRole("button", { name: "Nhà cung cấp", exact: true }).click();
  await page.getByRole("button", { name: "Mô phỏng gửi hồ sơ cho SME" }).waitFor();
  console.log("PASS: jury demo without login, role journey, QA gate, truthful draft, DPP QR and reset");

  // The walkthrough must remain accessible from the public homepage.
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: /Trải nghiệm minh họa/ }).first().waitFor();
  console.log("PASS: homepage links to isolated jury demo");
} finally {
  await page.close();
  await browser.close();
}
