import { describe, expect, it } from "bun:test";
import {
  buildPublicDpp, checkPoLot, decodePayload, encodePayload, evidenceStatus,
  reuseCheck, seedWorkspace, type Evidence,
} from "../src/lib/tracepass/workspace";

function confirmedEvidence(): Evidence {
  const e = seedWorkspace().evidence[0]!;
  return {
    ...e, reportId:"LAB-001", reportVersion:"v1", sampleCode:"S-001",
    result:"Mức độ thay đổi màu do phòng thử nghiệm ghi", method:"ISO 105-C06:2010 A1S",
    conditions:"Theo báo cáo phòng thử nghiệm", lab:"Lab A", testDate:"2026-12-01",
    attachmentName:"LAB-001.pdf", attachmentVerified:true,
    buyerCriteria:"Theo yêu cầu buyer B", confirmedBy:"QA A", confirmedAt:"2026-12-02T00:00:00.000Z",
    ownerGrant:true, shareScope:"lien-doanh-nghiep", allowedLots:["LOT-2611-A"],
  };
}

describe("ISO 105-C06 evidence gate",()=>{
  it("does not assert verification based on an empty or unconfirmed record",()=>{
    const blank=seedWorkspace().evidence[0]!;
    expect(evidenceStatus(blank)).toBe("Chưa có bằng chứng");
    expect(evidenceStatus({ ...confirmedEvidence(), confirmedBy:"" })).toBe("Cần xem lại");
    expect(evidenceStatus({ ...confirmedEvidence(), buyerCriteria:"" })).toBe("Cần xem lại");
    expect(evidenceStatus({ ...confirmedEvidence(), conditions:"" })).toBe("Cần xem lại");
    expect(evidenceStatus(confirmedEvidence())).toBe("Đã đối chiếu với tiêu chí của buyer");
  });
});

describe("PO/LOT identity checks",()=>{
  it("blocks missing identifiers, duplicate lots, and flags overlap with another request",()=>{
    const r=seedWorkspace().requests[0]!;
    const errs=checkPoLot({id:"new",po:"",lots:["A","a"]},[]);
    expect(errs.some(x=>x.message.includes("Thiếu mã PO"))).toBe(true);
    expect(errs.some(x=>x.message.includes("trùng"))).toBe(true);
    const overlap=checkPoLot({id:"other",po:r.po,lots:[r.lots[0]!] },[r]);
    expect(overlap.some(x=>x.level==="cảnh báo"&&x.message.includes("đã có"))).toBe(true);
  });
});

describe("Three-level reuse authorization",()=>{
  it("never allows unverified evidence or wrong LOT",()=>{
    const ws=seedWorkspace(), req=ws.requests[0]!;
    expect(reuseCheck(ws.evidence[0]!,req,ws.org).allowed).toBe(false);
    expect(reuseCheck(confirmedEvidence(),{...req,lots:["OTHER-LOT"]},ws.org).allowed).toBe(false);
  });
  it("requires explicit permission for cross-enterprise reuse",()=>{
    const ws=seedWorkspace(), req=ws.requests[0]!, e=confirmedEvidence();
    expect(reuseCheck({...e,ownerGrant:false},req,ws.org).allowed).toBe(false);
    expect(reuseCheck({...e,shareScope:"noi-bo"},req,ws.org).allowed).toBe(false);
    expect(reuseCheck(e,req,ws.org).allowed).toBe(true);
  });
});

describe("Public DPP output",()=>{
  it("does not expose unverified evidence even when selected",()=>{
    const ws=seedWorkspace();
    expect(buildPublicDpp(ws.products[0]!,ws.evidence,ws.org).evidence).toHaveLength(0);
  });
  it("only shares permitted, confirmed evidence and roundtrips Vietnamese data",()=>{
    const ws=seedWorkspace(),p=ws.products[0]!,e=confirmedEvidence();
    const published=buildPublicDpp(p,[e],ws.org);
    expect(published.evidence).toHaveLength(1);
    expect(buildPublicDpp(p,[{...e, ownerGrant:false}],ws.org).evidence).toHaveLength(0);
    expect(buildPublicDpp(p,[{...e, allowedLots:["OTHER"]}],ws.org).evidence).toHaveLength(0);
    expect(decodePayload(encodePayload({...published,name:"Áo thun dệt may"}))?.name).toBe("Áo thun dệt may");
  });
});
