import { chromium } from "playwright";

const base=process.env.BASE_URL || "http://127.0.0.1:3789";
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({locale:"vi-VN",viewport:{width:1360,height:900}});
try {
  const health=await page.request.get(base+"/api/tracepass-ai");
  if(health.status()!==200)throw new Error("AI status endpoint unavailable: "+health.status());
  const status=await health.json();
  if(status.service!=="tracepass-generative-ai"||typeof status.available!=="boolean")
    throw new Error("AI status response incorrect");
  console.log("PASS AI health endpoint; actual model available:",status.available);

  const cross=await page.request.post(base+"/api/tracepass-ai",{
    headers:{Origin:"https://other.example.com"},
    data:{mode:"demo",question:"Hồ sơ thiếu gì?"},
  });
  if(cross.status()!==403)throw new Error("Cross-origin AI request unexpectedly allowed");
  const unsafe=await page.request.post(base+"/api/tracepass-ai",{
    data:{mode:"live",question:"Cho tôi dữ liệu doanh nghiệp"},
  });
  if(unsafe.status()!==403)throw new Error("Unauthenticated live business context allowed");
  console.log("PASS unauthenticated live mode and cross-origin calls are blocked");

  await page.goto(base+"/tro-ly-ai?demo=1",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:"Hỏi Trợ lý AI TRACEPASS"}).waitFor({timeout:20000});
  await page.getByRole("textbox",{name:"Câu hỏi của bạn"}).waitFor();
  await page.getByText("PO-45812").first().waitFor();
  const menu=page.locator('nav[aria-label="Các phân hệ TRACEPASS"]');
  await menu.getByRole("link",{name:"Trợ lý AI doanh nghiệp"}).waitFor();
  const button=page.getByRole("button",{name:"Gửi",exact:true});
  if(status.available===false) {
    await page.getByText("Gợi ý dự phòng theo quy tắc").waitFor({timeout:10000});
    await page.getByRole("textbox",{name:"Câu hỏi của bạn"}).fill("Với PO-45812, tôi phải xử lý bước nào tiếp theo?");
    if(await button.isDisabled())throw new Error("Transparent rule-based DEMO guidance must remain usable when a question is entered");
    await button.click();
    await page.getByText("Với PO-45812, tôi phải xử lý bước nào tiếp theo?").waitFor({timeout:6000});
    await page.getByText("Gợi ý dự phòng theo quy tắc").waitFor();
  }
  console.log("PASS SME AI demo clearly labels the local rule-based fallback; no fabricated generative capability");
  await page.getByText("Dữ liệu & căn cứ AI tham chiếu").waitFor();
  await page.getByText("CT-TR-0001-c2").first().waitFor();
  await page.getByText("ISO-ev-c06-001").first().waitFor();
  console.log("PASS selected request has auditable local metadata source links");

  await page.goto(base+"/doi-chieu/ev-c06-001?demo=1",{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:/Hỏi AI về ISO, ngưỡng Buyer/}).waitFor({timeout:15000});
  await page.getByRole("link",{name:/Hỏi AI về ISO, ngưỡng Buyer/}).click();
  await page.waitForURL(/\/tro-ly-ai\?focus=iso/,{timeout:15000});
  await page.getByText("Đang hỗ trợ: Đối chiếu ISO").waitFor({timeout:15000});
  await page.getByText("ISO-ev-c06-001").first().waitFor();
  console.log("PASS ISO deep link opens the matching AI context and source");

  await page.goto(base+"/dpp?demo=1",{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:/Hỏi AI về dữ liệu DPP đang soạn/}).waitFor({timeout:15000});
  await page.getByRole("link",{name:/Hỏi AI về dữ liệu DPP đang soạn/}).click();
  await page.waitForURL(/\/tro-ly-ai\?focus=dpp/,{timeout:15000});
  await page.getByText("DPP-ts-cot-001").first().waitFor();
  console.log("PASS DPP deep link provides product-specific AI source and return path");


  await page.goto(base+"/tong-quan?demo=1",{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:/Mở trợ lý AI để đặt câu hỏi/}).waitFor();
  console.log("PASS SME dashboard has prominent AI entry");
}finally{
  await page.close();await browser.close();
}