import { chromium } from "playwright";
const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({locale:"vi-VN",viewport:{width:1280,height:900}});
const page=await context.newPage();
const expected=[
  "Quy trình chính · 6 bước",
  "Doanh nghiệp SME",
  "Nhà cung cấp Supplier",
  "Khách hàng Buyer",
  "Trợ lý AI doanh nghiệp",
  "01 · Yêu cầu truy xuất",
  "02 · Hộ chiếu DPP",
  "Hồ sơ và đối chiếu ISO",
];
try {
  await page.goto(base+"/quy-trinh?demo=1",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:/Một yêu cầu Buyer\. Một chuỗi dữ liệu/}).waitFor({timeout:20000});
  const sidebar=page.locator('nav[aria-label="Các phân hệ TRACEPASS"]');
  async function checkMenu(location) {
    const actual=await sidebar.locator("a").allTextContents();
    const names=actual.map(x=>x.trim());
    if(JSON.stringify(names)!==JSON.stringify(expected))throw Error("Demo sidebar changed on "+location+": "+JSON.stringify(names));
    const returnToFlow=page.getByRole("link",{name:/Quay về quy trình/}).first();
    if(location!=="workflow" && await returnToFlow.count()===0)throw Error("Missing back-to-workflow link at "+location);
  }
  await checkMenu("workflow");
  const step4=page.getByRole("button",{name:/ISO & QA kiểm tra/}).first();
  if(!(await step4.isDisabled()))throw Error("Stage four should be locked until Supplier submits");
  await page.getByRole("button",{name:/SME phân công/}).first().click();
  await page.getByRole("button",{name:/Tiếp theo: Supplier nộp hồ sơ/}).waitFor();
  if(!(await page.getByRole("button",{name:/Tiếp theo: Supplier nộp hồ sơ/}).isDisabled()))throw Error("Supplier handoff is enabled before SME warehouse document");
  console.log("PASS: workflow has single next action; future stages cannot be clicked early");
  
  for (const [path,label] of [
    ["/tong-quan","Không gian doanh nghiệp"],
    ["/cong-nha-cung-cap","Không gian nhà cung cấp"],
    ["/cong-khach-hang","Không gian khách hàng"],
  ]) {
    await page.goto(base+path,{waitUntil:"domcontentloaded"});
    await page.getByRole("heading",{name:label}).waitFor({timeout:20000});
    await checkMenu(path);
  }
  console.log("PASS: same sidebar and persistent return across SME, Supplier and Buyer");

  await page.goto(base+"/quy-trinh",{waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:/SME phân công/}).first().click();
  await page.getByRole("button",{name:/Tạo & đính kèm phiếu MẪU/}).click();
  await page.getByText("Đã tạo tệp hình có dấu DEMO").waitFor({timeout:10000});
  await page.goto(base+"/cong-nha-cung-cap",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:"Không gian nhà cung cấp"}).waitFor();
  await page.getByRole("link",{name:/Quay về quy trình/}).first().click();
  await page.waitForURL(/\/quy-trinh/);
  await page.getByRole("heading",{name:"Supplier gửi hồ sơ"}).waitFor({timeout:20000});
  console.log("PASS: returning to workflow resumes unfinished Supplier step instead of restarting Buyer");

  await page.goto(base+"/trai-nghiem",{waitUntil:"domcontentloaded"});
  await page.waitForURL(/\/quy-trinh\?demo=1/,{timeout:20000});
  console.log("PASS: legacy 5-step URL cannot fork the journey");
}finally{await context.close();await browser.close()}
