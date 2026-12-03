import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import jsQR from "jsqr";
import { PNG } from "pngjs";

const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ locale: "vi-VN", acceptDownloads: true, deviceScaleFactor: 2 });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

async function edit(label, value) {
  const field = page.getByLabel(label, { exact: true });
  await field.fill(value);
  await field.press("Tab");
}

try {
  // 1. NEW BUYER REQUEST: do not rely on TR-0001 seed.
  await page.goto(base + "/yeu-cau/moi", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Tạo yêu cầu truy xuất" }).waitFor();
  await edit("Buyer", "EU Integration Test Buyer");
  await edit("Mã PO", "PO-E2E-2026");
  await edit("Mã LOT (phân tách bằng dấu phẩy)", "LOT-E2E-2026");
  await edit("Người phụ trách", "QA Tester");
  await page.getByLabel("Hạn phản hồi", { exact: true }).fill("2027-10-12T17:00");
  await page.getByRole("button", { name: "Tạo yêu cầu", exact: true }).click();
  await page.waitForURL(/\/yeu-cau\/TR-/);
  const requestId = page.url().split("/").pop();
  await page.getByRole("heading", { name: new RegExp(requestId) }).waitFor();
  console.log("PASS: tạo yêu cầu buyer, PO/LOT, hạn phản hồi, assignee: " + requestId);

  // 2. QA CANNOT CONFIRM IF TEST REPORT OR OTHER DOCUMENTS ARE MISSING.
  const confirm = page.getByRole("button", { name: "Xác nhận", exact: true });
  if (await confirm.isEnabled()) throw new Error("QA có thể xác nhận dù chưa có chứng từ.");
  await page.getByRole("button", { name: "Tạo hồ sơ ISO 105-C06 cho LOT" }).click();
  await page.waitForURL(/\/doi-chieu\/ev-c06-/);
  const evidenceId = page.url().split("/").pop();
  await page.getByRole("heading", { name: /Đối chiếu · ISO 105-C06/ }).waitFor();
  console.log("PASS: tạo hồ sơ ISO từ yêu cầu LOT mới: " + evidenceId);

  // 3. ENTER LAB META AND BUYER THRESHOLD, THEN STORE THE PDF IN INDEXEDDB.
  await edit("Mã mẫu thử", "SMP-E2E-SECRET-001");
  await edit("Phương pháp thử (ví dụ A1S)", "A1S");
  await edit("Phòng thử nghiệm", "Lab QA Demo");
  await edit("Report ID", "RPT-E2E-2026");
  await edit("Phiên bản báo cáo", "v1");
  await edit("Ngày thử nghiệm", "2026-11-30");
  await edit("Điều kiện thử ghi trên báo cáo", "40°C · theo chứng từ thử nghiệm giả định");
  await edit("Kết quả hai chỉ tiêu", "Thay đổi màu: 4; Dây màu cotton: 4-5");
  await edit("Ngưỡng chấp nhận của buyer", "Thay đổi màu ≥ 4; Dây màu cotton ≥ 4");
  await page.locator('input[type="file"]').setInputFiles({
    name: "integration-test-fixture.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF"),
  });
  await page.getByText("Đã lưu: integration-test-fixture.pdf").waitFor();
  // Uploading a new PDF deliberately revokes the previous QA sign-off.
  await edit("Nhân sự QA xác nhận", "QA Tester");
  await page.getByLabel(/QA đã kiểm tra báo cáo gốc/).check();
  await page.getByLabel(/Chủ dữ liệu .* đã cấp phép chia sẻ/).check();
  await page.getByText("Đã đối chiếu với tiêu chí của buyer", { exact: true }).first().waitFor();
  await page.getByRole("link", { name: new RegExp("Trở lại yêu cầu " + requestId) }).click();
  await page.waitForURL(new RegExp("/yeu-cau/" + requestId + "$"));
  console.log("PASS: upload PDF, ISO >= ngưỡng buyer và QA xác nhận bằng chứng");

  // 4. Upload generic supplier-related documents, not just flip mock checklist labels.
  const isoRow = page.locator("tr").filter({ hasText: "Báo cáo thử độ bền màu khi giặt" });
  await isoRow.getByRole("combobox", { name: "Trạng thái hạng mục" }).selectOption("Đã kiểm tra");
  for (const [label, filename] of [
    ["Phiếu xuất kho vải theo LOT", "phieu-xuat-kho.pdf"],
    ["Khai báo nguồn sợi", "khai-bao-nguon-soi.pdf"],
  ]) {
    const row = page.locator("tr").filter({ hasText: label });
    const state = row.getByRole("combobox", { name: "Trạng thái hạng mục" });
    if (await state.inputValue() !== "Chưa có") throw new Error("Unverified checklist unexpectedly completed: " + label);
    await row.locator('input[type="file"]').setInputFiles({
      name: filename,
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF"),
    });
    await row.getByText("Đã lưu: " + filename).waitFor();
    await state.selectOption("Đã kiểm tra");
  }
  await page.getByLabel("Người phụ trách xác nhận").fill("QA Tester");
  await confirm.waitFor({ state: "visible" });
  if (!(await confirm.isEnabled())) throw new Error("QA bị khóa dù đã có đủ chứng từ và đối chiếu ISO.");
  await confirm.click();
  await page.getByText(/Đã xác nhận bởi/).waitFor();
  console.log("PASS: QA chỉ xác nhận sau khi 3 hạng mục có bằng chứng");

  // 5. Export CSV and inspect content; the download must actually be generated.
  const csvEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất Excel/CSV theo checklist" }).click();
  const csvDownload = await csvEvent;
  if (!csvDownload.suggestedFilename().endsWith(".csv")) throw new Error("Không tải được CSV");
  const csvContent = await readFile(await csvDownload.path(), "utf8");
  for (const word of ["PO-E2E-2026", "LOT-E2E-2026", "RPT-E2E-2026"]) {
    if (!csvContent.includes(word)) throw new Error("CSV thiếu dữ liệu " + word);
  }
  console.log("PASS: xuất CSV có PO, LOT và ID báo cáo ISO thật trong workspace");

  // 6. DPP: explicitly consent to share the tested ISO result.
  await page.goto(base + "/dpp", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Tạo & quản lý DPP", exact: true }).waitFor();
  const share = page.getByRole("checkbox", { name: "Cho phép công bố kết quả" });
  await share.waitFor();
  await share.check();
  await page.getByRole("button", { name: "Tạo DPP minh họa" }).click();
  await page.getByRole("link", { name: /Xem DPP đã công bố & QR/ }).click();
  const qrRegion = page.getByRole("img", { name: /Mã QR dẫn tới/ });
  await qrRegion.waitFor();
  const href = await page.getByRole("link", { name: "Xem trang công khai" }).getAttribute("href");
  if (!href || !href.includes("?data=")) throw new Error("QR không có snapshot DPP");
  if (!href.includes(encodeURIComponent("data=")) && !href.includes("?data=")) throw new Error("Không có dữ liệu DPP");

  // 7. Scan the actual downloaded QR PNG using a decoder, not just check image exists.
  const pngEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải QR PNG" }).click();
  const pngDownload = await pngEvent;
  const png = PNG.sync.read(await readFile(await pngDownload.path()));
  const scanned = jsQR(new Uint8ClampedArray(png.data), png.width, png.height, { inversionAttempts: "dontInvert" });
  if (!scanned) throw new Error("QR PNG không thể giải mã; scan trên điện thoại có thể thất bại.");
  if (scanned.data !== href) throw new Error("QR giải mã ra URL khác bản DPP đã công bố.");
  console.log("PASS: quét và giải mã QR PNG 1024px khớp đường dẫn DPP");

  // 8. A separate unauthenticated browser must see only deliberately shared fields.
  const external = await browser.newContext({ locale: "vi-VN" });
  try {
    const externalPage = await external.newPage();
    await externalPage.goto(href, { waitUntil: "domcontentloaded" });
    await externalPage.getByRole("heading", { name: "Cotton Basic T-shirt" }).waitFor();
    const body = await externalPage.locator("body").innerText();
    if (!body.includes("RPT-E2E-2026")) throw new Error("Không hiển thị bằng chứng đã cho phép chia sẻ");
    if (body.includes("SMP-E2E-SECRET-001")) throw new Error("Lộ mã mẫu nội bộ trong DPP công khai");
    if (body.includes("integration-test-fixture.pdf")) throw new Error("Lộ tên tệp hồ sơ nội bộ");
    console.log("PASS: thiết bị khác đọc snapshot cho phép, không lộ mã mẫu và tên file nội bộ");
  } finally {
    await external.close();
  }

  // 9. Verify that updates to the draft do not mutate an already published snapshot.
  await page.goto(base + "/dpp", { waitUntil: "domcontentloaded" });
  const material = page.getByRole("textbox", { name: "Vật liệu" }).first();
  await material.fill("Hemp - CHỈ LÀ BẢN NHÁP");
  await material.press("Tab");
  await page.goto(base + "/dpp/qr", { waitUntil: "domcontentloaded" });
  const unchanged = await page.getByRole("link", { name: "Xem trang công khai" }).getAttribute("href");
  if (unchanged !== href) throw new Error("Sửa bản nháp đã làm thay đổi bản DPP đã công bố");
  console.log("PASS: cập nhật DPP draft không âm thầm sửa bản công bố");

  if (errors.length) throw new Error("Browser errors: " + errors.join(" | "));
} finally {
  await context.close();
  await browser.close();
}
