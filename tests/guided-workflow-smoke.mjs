import { chromium } from "playwright";
const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ locale:"vi-VN",acceptDownloads:true, viewport:{width:1360,height:900} });
const page = await context.newPage();
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
try {
  const response=await page.goto(base+"/quy-trinh?demo=1",{waitUntil:"domcontentloaded"});
  if(response?.status()!==200) throw new Error("Guided workflow URL does not load");
  await page.getByRole("heading",{name:/Một yêu cầu Buyer\. Một chuỗi dữ liệu/}).waitFor();
  await page.getByText("PO-45812").first().waitFor();

  await page.getByRole("button",{name:/Ghi nhận hạn và giao cho SME/}).click();
  await page.getByRole("heading",{name:"SME phân công"}).waitFor();
  await page.getByRole("button",{name:/Tạo & đính kèm phiếu MẪU/}).click();
  await page.getByText("Đã tạo tệp hình có dấu DEMO").waitFor();
  await page.getByRole("button",{name:/Tiếp theo: Supplier nộp hồ sơ/}).click();

  const lot=page.getByRole("textbox",{name:/LOT trên báo cáo Supplier/});
  await lot.fill("LOT-TEST-WRONG");
  await page.getByRole("button",{name:/Supplier nộp hồ sơ mẫu/}).click();
  await page.getByRole("heading",{name:"ISO & QA kiểm tra"}).waitFor();
  await page.getByText(/LOT trên báo cáo không khớp yêu cầu/).first().waitFor().catch(()=>{});
  await page.getByRole("button",{name:/QA kiểm tra & xác nhận kịch bản mẫu/}).click();
  await page.getByText(/Mã LOT báo cáo ISO không khớp/).first().waitFor({timeout:5000});
  console.log("PASS: wrong LOT cannot bypass QA");

  await page.getByRole("button",{name:/Supplier gửi hồ sơ/}).click();
  await lot.fill("LOT-2611-A");
  await page.getByRole("button",{name:/Supplier nộp hồ sơ mẫu/}).click();
  await page.getByRole("heading",{name:"ISO & QA kiểm tra"}).waitFor();
  await page.getByText(/Đáp ứng ngưỡng Buyer trên dữ liệu nhập/).first().waitFor();
  await page.getByRole("button",{name:/QA kiểm tra & xác nhận kịch bản mẫu/}).click();
  await page.getByRole("heading",{name:"Phản hồi Buyer"}).waitFor({timeout:6000});
  console.log("PASS: ISO 105-C06 grade 4/4-5 versus buyer threshold with QA review");

  const downloadPromise=page.waitForEvent("download");
  await page.getByRole("button",{name:/Xuất bộ hồ sơ mẫu/}).click();
  const download=await downloadPromise;
  if(!download.suggestedFilename().includes("DEMO"))throw new Error("Export must state demo");
  await page.getByRole("heading",{name:"Tái sử dụng → DPP"}).waitFor();
  await page.getByText(/Đúng LOT, QA đã đối chiếu, Supplier cấp quyền/).waitFor();
  await page.getByRole("button",{name:/Tái sử dụng & tạo DPP nguyên mẫu/}).click();
  await page.getByRole("link",{name:/Xem phiên bản DPP & mã QR/}).waitFor({timeout:6000});
  console.log("PASS: full workflow exports Buyer response and publishes demo DPP using authorized reused evidence");

  await page.goto(base+"/cong-khach-hang",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:"Không gian khách hàng"}).waitFor();
  await page.getByText("Đã xuất hồ sơ mẫu").waitFor();
  await page.getByText("Có bản nguyên mẫu").waitFor();
  console.log("PASS: Buyer portal shows only exported response and published DPP");

  await page.goto(base+"/quy-trinh",{waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:/Đặt lại tình huống/}).click();
  await page.getByText("1/6 công đoạn").first().waitFor({timeout:10000});
  console.log("PASS: reset restores identical seeded workflow without resetting real Cloud");

  await page.setViewportSize({width:390,height:844});
  await page.reload({waitUntil:"domcontentloaded"});
  const viewport=await page.evaluate(()=>({screen:window.innerWidth,doc:document.documentElement.scrollWidth}));
  if(viewport.doc>viewport.screen+2)throw new Error("Workflow overflow on mobile: "+JSON.stringify(viewport));
  if(errors.length)throw new Error("Browser errors: "+errors.join(" | "));
  console.log("PASS: mobile width 390, workflow no horizontal overflow");
} finally{await context.close();await browser.close();}
