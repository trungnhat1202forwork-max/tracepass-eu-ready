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
    await page.getByText("Chưa kích hoạt Gateway").waitFor({timeout:6000});
    if(!(await button.isDisabled()))throw new Error("Chat should be disabled without model key");
  }
  console.log("PASS SME has AI chat UI, meaningful PO/LOT context, no fake answers");

  await page.goto(base+"/tong-quan?demo=1",{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:/Mở trợ lý AI để đặt câu hỏi/}).waitFor();
  console.log("PASS SME dashboard has prominent AI entry");
}finally{
  await page.close();await browser.close();
}