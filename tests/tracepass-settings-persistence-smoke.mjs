import { chromium } from "playwright";

const base=process.env.BASE_URL||"http://127.0.0.1:3789";
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({locale:"vi-VN",viewport:{width:1280,height:760}});
try{
  await page.goto(base+"/cai-dat?demo=1",{waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:"Lưu thay đổi"}).waitFor({timeout:15000});
  await page.getByLabel("Tên doanh nghiệp").fill("TRACEPASS QA DEMO LOCAL");
  await page.getByRole("button",{name:"Lưu thay đổi"}).click();
  const saved=await page.evaluate(()=>JSON.parse(
    window.localStorage.getItem("tracepass.demo.settings.v1")||"null"
  ));
  if(saved?.companyName!=="TRACEPASS QA DEMO LOCAL")
    throw new Error("Demo settings button reported save without persisting the value.");
  await page.reload({waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:"Lưu thay đổi"}).waitFor({timeout:12000});
  const company=await page.getByLabel("Tên doanh nghiệp").inputValue();
  if(company!=="TRACEPASS QA DEMO LOCAL")
    throw new Error("Demo settings were not restored from the browser after reload.");
  // Demo is session-scoped. Explicitly exit it before testing Cloud mode.
  await page.evaluate(()=>window.sessionStorage.removeItem("tracepass.demo.active.v1"));
  await page.goto(base+"/cai-dat",{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:"Mở workspace doanh nghiệp thật"}).waitFor({timeout:15000});
  if(await page.getByRole("button",{name:"Lưu thay đổi"}).isVisible().catch(()=>false))
    throw new Error("A fake organization save button was exposed in Cloud mode.");
  console.log("PASS: demo preferences persist locally; live Cloud mode never fakes an organization save");
}finally{
  await page.close();
  await browser.close();
}
