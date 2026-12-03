import { expect, test } from "bun:test";
import { buildAiContextPack, parseAiFocus, parseAiRef } from "../src/lib/tracepass/ai-context";
import { seedWorkspace } from "../src/lib/tracepass/workspace";

test("AI context uses the selected real demo request and lists missing evidence with deep links",()=>{
  const ws=seedWorkspace();
  const pack=buildAiContextPack(ws,"request","TR-0001");
  expect(pack.summary.po).toBe("PO-45812");
  expect(pack.summary.lot).toBe("LOT-2611-A");
  expect(pack.references.some(x=>x.id==="YC-TR-0001"&&x.href==="/yeu-cau/TR-0001")).toBe(true);
  expect(pack.references.some(x=>x.id==="CT-TR-0001-c2"&&x.status==="Chưa có")).toBe(true);
  expect(pack.blockers.length).toBeGreaterThan(0);
  expect(pack.references.some(x=>x.kind==="Báo cáo ISO"&&x.detail.includes("Không đọc nội dung tệp gốc"))).toBe(true);
});
test("ISO focus attaches to exact evidence and warns attachment is only a metadata flag",()=>{
  const ws=seedWorkspace();
  const pack=buildAiContextPack(ws,"iso","ev-c06-001");
  expect(pack.referenceId).toBe("ev-c06-001");
  expect(pack.returnTo).toBe("/doi-chieu/ev-c06-001");
  expect(pack.references.find(x=>x.id==="ISO-ev-c06-001")?.status).toBe("Chưa có bằng chứng");
  expect(pack.prompts.some(x=>x.includes("ISO"))).toBe(true);
});
test("DPP focus follows selected product, does not fabricate EU compliance",()=>{
  const pack=buildAiContextPack(seedWorkspace(),"dpp","ts-cot-001");
  expect(pack.referenceId).toBe("ts-cot-001");
  expect(pack.returnTo).toBe("/dpp");
  expect(pack.references.find(x=>x.id==="DPP-ts-cot-001")?.detail).toContain("nguyên mẫu hướng đến ESPR");
});
test("navigation references reject query-string injection or unrecognized focus",()=>{
  expect(parseAiFocus("<script>")).toBe("request");
  expect(parseAiRef("TR-0001?owner=other")).toBe("");
  expect(parseAiRef("TR-0001")).toBe("TR-0001");
});
