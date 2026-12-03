import { describe, expect, it } from "bun:test";
import { assessIso105C06, parseIsoGrade } from "../src/lib/tracepass/iso105c06";
import { buildPublicDpp, evidenceStatus, reuseCheck, seedWorkspace } from "../src/lib/tracepass/workspace";

describe("ISO 105-C06 — so sánh ngưỡng buyer, không cấp chứng nhận ISO", () => {
  it("chấp nhận cấp bán nguyên hợp lệ", () => {
    expect(parseIsoGrade("4")).toBe(4);
    expect(parseIsoGrade("4-5")).toBe(4.5);
    expect(parseIsoGrade("3–4")).toBe(3.5);
    expect(parseIsoGrade("4,5")).toBe(4.5);
    expect(parseIsoGrade("3-5")).toBeNull();
    expect(parseIsoGrade("5.5")).toBeNull();
    expect(parseIsoGrade("đạt ISO")).toBeNull();
  });
  const result = "Thay đổi màu: 4; Dây màu cotton: 4-5";
  it("đánh giá đạt chỉ khi cả hai kết quả đạt ngưỡng buyer", () => {
    const assessment = assessIso105C06(result, "Thay đổi màu ≥ 4; Dây màu cotton ≥ 3-4");
    expect(assessment.status).toBe("đạt tiêu chí buyer");
    expect(assessment.metrics).toHaveLength(2);
  });
  it("không đạt nếu một chỉ tiêu dưới ngưỡng", () => {
    const assessment = assessIso105C06(result, "Thay đổi màu >= 4-5; Dây màu cotton >= 4");
    expect(assessment.status).toBe("không đạt tiêu chí buyer");
    expect(assessment.metrics[0]?.meets).toBe(false);
  });
  it("không thể kết luận khi thiếu nhãn hoặc thiếu tiêu chí", () => {
    expect(assessIso105C06(result, "").status).toBe("thiếu dữ liệu");
    expect(assessIso105C06("Kết quả: 5", "Thay đổi màu ≥ 4; Dây màu cotton ≥ 4").status).toBe("cần xem lại");
  });
});

describe("Quyền chia sẻ và công bố DPP", () => {
  it("không coi tên tệp giả định là bằng chứng đã được tải", () => {
    const ws = seedWorkspace();
    expect(evidenceStatus(ws.evidence[0])).toBe("Chưa có bằng chứng");
  });

  it("chỉ công bố bằng chứng sau khi có tệp, QA và quyền chủ dữ liệu", () => {
    const ws = seedWorkspace();
    const e = ws.evidence[0];
    e.attachmentSaved = true;
    e.attachmentVerified = true;
    e.buyerCriteria = "Thay đổi màu ≥ 4; Dây màu cotton ≥ 4";
    e.confirmedBy = "QA";
    expect(evidenceStatus(e)).toBe("Đã đối chiếu với tiêu chí của buyer");
    const p = ws.products[0];
    p.dpp.status = "Đã công bố";
    p.dpp.publishedAt = new Date().toISOString();

    expect(buildPublicDpp(p, [e]).evidence).toHaveLength(0);
    e.ownerGrant = true;
    expect(buildPublicDpp(p, [e]).evidence).toHaveLength(1);
    e.ownerGrant = false;
    expect(buildPublicDpp(p, [e]).evidence).toHaveLength(0);
  });

  it("từ chối dùng lại liên doanh nghiệp khi chưa có quyền phù hợp", () => {
    const ws = seedWorkspace();
    const e = ws.evidence[0];
    const r = ws.requests[0];
    const invalid = reuseCheck(e, r, ws.org);
    expect(invalid.allowed).toBe(false);
    expect(invalid.reasons.join(" ")).toContain("chưa");
  });
});
