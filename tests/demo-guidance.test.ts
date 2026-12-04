import { expect, test } from "bun:test";
import type { AiContextPack } from "../src/lib/tracepass/ai-context";
import { buildDemoRuleGuidance } from "../src/lib/tracepass/demo-guidance";

const pack: AiContextPack = {
  focus: "request",
  referenceId: "req-1",
  heading: "PO-45812 / LOT-24A",
  returnTo: "/yeu-cau/req-1",
  summary: {
    buyer: "Buyer EU", po: "PO-45812", lot: "LOT-24A",
    product: "Áo cotton", deadline: "2026-12-09",
    status: "Đang xử lý", checklist: ["Chứng từ nguồn gốc: Chưa có"],
    iso: "Chưa kiểm tra tệp", buyerCriteria: "Độ bền màu ≥ 4",
    qa: "Chưa xác nhận", dpp: "Chưa công bố",
  },
  blockers: ["Thiếu báo cáo ISO đúng LOT"],
  references: [
    { id: "YC-req-1", title: "Yêu cầu Buyer", kind: "Yêu cầu Buyer", status: "Đang xử lý", detail: "", href: "/yeu-cau/req-1" },
    { id: "QA-req-1", title: "QA", kind: "Đối chiếu QA", status: "Chưa xác nhận", detail: "", href: "/yeu-cau/req-1" },
    { id: "DPP-pr-1", title: "DPP", kind: "DPP", status: "Chưa công bố", detail: "", href: "/dpp" },
  ],
  prompts: ["Thiếu gì?"],
};

test("offline demo advice is explicitly not generative and cites real demo references", () => {
  const out=buildDemoRuleGuidance(pack,"Hồ sơ thiếu gì?");
  expect(out.answer).toContain("KHÔNG PHẢI AI TẠO SINH");
  expect(out.answer).toContain("Thiếu báo cáo ISO đúng LOT");
  expect(out.answer).toContain("PO-45812");
  expect(out.answer).toContain("LOT-24A");
  expect(out.citations.some(s=>s.id==="QA-req-1")).toBe(true);
});

test("DPP-specific offline questions do not assert compliance or approval", () => {
  const out=buildDemoRuleGuidance(pack,"DPP công bố được chưa?");
  expect(out.answer).toContain("Chưa công bố");
  expect(out.answer).toContain("Không tự kết luận");
  expect(out.citations.map(x=>x.id)).toContain("DPP-pr-1");
});
