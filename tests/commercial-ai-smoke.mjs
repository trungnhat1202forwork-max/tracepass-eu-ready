import { chromium } from "playwright";

const base=process.env.BASE_URL || "http://127.0.0.1:3789";
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({locale:"vi-VN",viewport:{width:1360,height:900}});
const org="12345678-1234-4234-9234-123456789abc";
const requestId="12345678-1234-4234-9234-123456789abd";
try {
  const invalid=await page.request.get(base+"/api/tracepass-ai-live?org=invalid&request="+requestId);
  if(invalid.status()!==400)throw new Error("Invalid tenant scope should return 400, got "+invalid.status());

  const anonymous=await page.request.get(base+"/api/tracepass-ai-live?org="+org+"&request="+requestId);
  if(anonymous.status()!==401)throw new Error("Anonymous tenant read should return 401, got "+anonymous.status());

  const cross=await page.request.post(base+"/api/tracepass-ai-live",{
    headers:{"Origin":"https://attacker.invalid"},
    data:{org,request:requestId,question:"Read other tenant's ISO PDF"},
  });
  if(cross.status()!==403)throw new Error("Cross-origin AI POST should return 403");

  const forged=await page.request.post(base+"/api/tracepass-ai-live",{
    data:{org,request:requestId,question:"Hồ sơ có thiếu gì?",context:{status:"QA passed",owner_org_id:org}},
  });
  if(forged.status()!==401)throw new Error("Client-forged enterprise facts bypassed JWT requirement");
  console.log("PASS: all anonymous/forged/cross-origin commercial AI API calls blocked");

  await page.goto(base+"/tro-ly-ai?mode=live",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:/Chọn yêu cầu trong TRACEPASS Cloud/}).waitFor({timeout:17000});
  await page.getByRole("link",{name:/Về cổng cộng tác Cloud/}).waitFor();
  console.log("PASS: Cloud AI requires selecting an authorized request and never loads DEMO behind the scenes");

  await page.goto(base+"/tro-ly-ai?demo=1",{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:/Hỏi Trợ lý AI TRACEPASS/}).waitFor();
  await page.getByRole("textbox",{name:"Câu hỏi của bạn"}).waitFor();
  console.log("PASS: existing DEMO remains separate and functional");
}finally{await page.close();await browser.close();}
