import { chromium } from "playwright";
const base = process.env.BASE_URL || "http://127.0.0.1:3789";
const browser = await chromium.launch({ headless:true });
const context = await browser.newContext({ locale:"vi-VN", viewport:{width:1360,height:900} });
const page = await context.newPage();
try {
  await page.goto(base+"/",{waitUntil:"domcontentloaded"});
  await page.getByRole("img",{name:"Mô phỏng mạng lưới dữ liệu chuỗi cung ứng"}).waitFor();
  await page.locator('a[data-demo-entry][href="/quy-trinh?demo=1"]').first().click();
  await page.waitForURL(/\/quy-trinh/);
  await page.getByRole("heading",{name:/Một yêu cầu Buyer\. Một chuỗi dữ liệu/}).waitFor({timeout:20000});
  await page.getByText("PO-45812").first().waitFor();
  const flag=await page.evaluate(()=>sessionStorage.getItem("tracepass.demo.active.v1"));
  if(flag!=="1") throw new Error("Demo mode was not initialized");
  const normalStore=await page.evaluate(()=>localStorage.getItem("tracepass.workspace.v1"));
  if(normalStore)throw new Error("Demo overwrote production browser-local workspace");
  console.log("PASS original animated site -> guided 6-stage workflow without login");

  await page.goto(base+"/tong-quan",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:"Không gian doanh nghiệp"}).waitFor();
  await page.getByText("1/3 mục đã tiếp nhận").waitFor();
  await page.getByRole("link",{name:/Tiếp tục quy trình mẫu/}).waitFor();
  console.log("PASS SME overview shows seeded PO/LOT and linked workflow");

  await page.goto(base+"/cong-nha-cung-cap",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:"Không gian nhà cung cấp"}).waitFor();
  await page.getByRole("button",{name:/Nộp chứng từ ISO mẫu cho SME/}).waitFor();
  await page.getByText("LOT-2611-A").first().waitFor();
  console.log("PASS distinct Supplier dashboard with ISO upload");

  await page.goto(base+"/cong-khach-hang",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:"Không gian khách hàng"}).waitFor();
  await page.getByText("PO-45812").first().waitFor();
  console.log("PASS Buyer limited view uses same PO/LOT");

  await page.getByRole("button",{name:/Thoát demo · Đăng nhập thật/}).click();
  await page.waitForURL(/\/dang-nhap$/);
  if(await page.evaluate(()=>sessionStorage.getItem("tracepass.demo.active.v1"))!==null)throw new Error("Exit demo kept sample access active");
  console.log("PASS exit demo returns to true Auth without fake Cloud role");
}finally{await context.close();await browser.close();}
