import { assessIso105C06 } from "./iso105c06";
import { saveEvidenceFile } from "./evidence-files";
import {
  buildPublicDpp, downloadFile, evidenceStatus, mutate, requestConfirmationIssues,
  reuseLevelForRequest, type Workspace, type TraceRequest, type Evidence
} from "./workspace";
import { demoEnabledInBrowser } from "./demo-mode";

export const DEMO_REQUEST_ID = "TR-0001";
export const DEMO_EVIDENCE_ID = "ev-c06-001";
export const DEMO_BUYER_CRITERIA = "Thay đổi màu >= 4; Dây màu cotton >= 4";

function ensureDemo() {
  if (!demoEnabledInBrowser()) throw new Error("Chỉ được thao tác trong chế độ dữ liệu demo.");
}

function addHistory(request: TraceRequest, actor: string, action: string): TraceRequest {
  return { ...request, history: [...request.history, { at: new Date().toISOString(), actor, action }] };
}

function updateRequest(ws: Workspace, fn: (r: TraceRequest) => TraceRequest): Workspace {
  return { ...ws, requests: ws.requests.map((r) => r.id === DEMO_REQUEST_ID ? fn(r) : r) };
}

function updateEvidence(ws: Workspace, fn: (e: Evidence) => Evidence): Workspace {
  return { ...ws, evidence: ws.evidence.map((e) => e.id === DEMO_EVIDENCE_ID ? fn(e) : e) };
}

export function workflowSnapshot(ws: Workspace) {
  const request = ws.requests.find((r) => r.id === DEMO_REQUEST_ID);
  const iso = ws.evidence.find((e) => e.id === DEMO_EVIDENCE_ID);
  const product = ws.products.find((p) => p.id === request?.productId);
  if (!request || !iso || !product) return null;
  const supplierDone = request.history.some((h) => h.action.startsWith("DEMO: Supplier gửi bộ hồ sơ"));
  const warehouseDone = Boolean(request.checklist.find((c) => c.id === "c2")?.documentSaved);
  const isoAssessment = assessIso105C06(iso.result, iso.buyerCriteria);
  const blockers = requestConfirmationIssues(request, ws);
  const reuse = reuseLevelForRequest(iso, request, ws.org);
  const steps = [
    { title: "Tiếp nhận Buyer", owner: "Buyer → SME", done: true },
    { title: "Giao việc PO/LOT", owner: "SME / RACI", done: supplierDone || warehouseDone },
    { title: "Nhận chứng từ Supplier", owner: "Supplier", done: supplierDone },
    { title: "Đối chiếu ISO & QA", owner: "QA / SME", done: Boolean(request.confirmedBy) },
    { title: "Xuất phản hồi Buyer", owner: "SME → Buyer", done: Boolean(request.exportedAt) },
    { title: "Tạo DPP & tái sử dụng", owner: "SME / DPP", done: Boolean(product.dpp.publishedSnapshot) },
  ];
  return { request, iso, product, supplierDone, warehouseDone, isoAssessment, blockers, reuse, steps };
}

export function updateDemoSla(hours: 24 | 48) {
  ensureDemo();
  mutate(ws => updateRequest(ws, r => addHistory({
    ...r,
    deadline: new Date(Date.now() + hours * 3600 * 1000).toISOString().slice(0,16),
    deadlineSource: "Demo: thời hạn " + hours + " giờ theo yêu cầu Buyer",
  }, "SME", "DEMO: Buyer cấu hình hạn phản hồi " + hours + " giờ")));
}

/** Generates a visibly watermarked sample image; no original ISO report is claimed. */
async function sampleImageFile(title: string, detail: string, name: string): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 980; canvas.height = 570;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Không thể tạo tài liệu mẫu trên trình duyệt.");
  ctx.fillStyle = "#f6faf9"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#073b49"; ctx.fillRect(0, 0, canvas.width, 90);
  ctx.font = "bold 28px sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText("TRACEPASS · MINH CHỨNG MÔ PHỎNG", 35, 57);
  ctx.fillStyle = "#16384a"; ctx.font = "bold 30px sans-serif"; ctx.fillText(title, 40, 156);
  ctx.font = "22px sans-serif"; ctx.fillText(detail, 40, 219);
  ctx.fillText("PO-45812 / LOT-2611-A / Vision Textile – GreenWeave", 40, 269);
  ctx.fillStyle = "#b45309"; ctx.font = "bold 30px sans-serif"; ctx.fillText("DỮ LIỆU DEMO – KHÔNG PHẢI CHỨNG TỪ THẬT", 40, 364);
  ctx.font = "18px sans-serif"; ctx.fillText("Chỉ phục vụ kiểm thử thao tác; không có giá trị chứng nhận ISO / EU.", 40, 409);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("Không xuất được ảnh mẫu")), "image/png"));
  return new File([blob], name, { type: "image/png" });
}

export async function submitDemoSupplier(lot: string, buyerCriteria: string, ownerGrant: boolean) {
  ensureDemo();
  if (!lot.trim() || !buyerCriteria.trim()) throw new Error("Cần nhập LOT và ngưỡng Buyer.");
  const sample = await sampleImageFile("Phiếu kiểm nghiệm ISO 105-C06 (MẪU)", "Thay đổi màu: 4; Dây màu cotton: 4-5", "ISO_105_C06_MAU_DEMO.png");
  const source = await sampleImageFile("Khai báo nguồn sợi (MẪU)", "Cotton, Gujarat – dữ liệu khai báo chưa chứng thực", "NGUON_SOI_MAU_DEMO.png");
  await saveEvidenceFile(DEMO_EVIDENCE_ID, sample);
  await saveEvidenceFile("req-" + DEMO_REQUEST_ID + "-c3", source);
  const assessment = assessIso105C06("Thay đổi màu: 4; Dây màu cotton: 4-5", buyerCriteria);
  mutate(ws => {
    let next = updateEvidence(ws, e => ({
      ...e, lot: lot.trim(), result: "Thay đổi màu: 4; Dây màu cotton: 4-5",
      buyerCriteria, lab: "Phòng thử mô phỏng – KHÔNG PHẢI PHÒNG THỬ THẬT",
      method: "ISO 105-C06:2010 (mô phỏng dữ liệu)", conditions: "Chỉ kiểm thử thao tác",
      attachmentName: sample.name, attachmentSaved: true, attachmentVerified: false,
      confirmedBy: "", confirmedAt: "", ownerGrant,
    }));
    next = updateRequest(next, r => addHistory({
      ...r, confirmedBy: "", confirmedAt: "", exportedAt: "",
      checklist: r.checklist.map(c => c.id === "c3" ? {
        ...c, documentSaved: true, documentName: source.name, status: "Đã nhận"
      } : c),
    }, "GreenWeave (demo)", "DEMO: Supplier gửi bộ hồ sơ LOT " + lot + ", ngưỡng Buyer: " +
      buyerCriteria + "; kết quả kiểm tra theo quy tắc: " + assessment.status));
    return next;
  });
}

export async function attachDemoWarehouse() {
  ensureDemo();
  const file = await sampleImageFile("Phiếu xuất kho vải (MẪU)", "Lô nguyên liệu LOT-2611-A", "PHIEU_KHO_MAU_DEMO.png");
  await saveEvidenceFile("req-" + DEMO_REQUEST_ID + "-c2", file);
  mutate(ws => updateRequest(ws, r => addHistory({
    ...r, confirmedBy: "", confirmedAt: "", exportedAt: "",
    checklist: r.checklist.map(c => c.id === "c2" ? {
      ...c, documentSaved: true, documentName: file.name, status: "Đã nhận"
    } : c),
  }, "Kho – SME (demo)", "DEMO: Kho gửi phiếu xuất kho mẫu theo LOT")));
}

export function verifyDemoQa(ws: Workspace) {
  ensureDemo();
  const s = workflowSnapshot(ws);
  if (!s) throw new Error("Không tìm thấy dữ liệu quy trình.");
  if (!s.supplierDone || !s.warehouseDone) throw new Error("Supplier và Kho cần nộp đủ hồ sơ mẫu trước QA.");
  if (s.iso.lot !== s.request.lots[0]) throw new Error("Mã LOT báo cáo ISO không khớp yêu cầu. Yêu cầu Supplier sửa.");
  if (s.isoAssessment.status !== "đạt tiêu chí buyer") throw new Error("Hai chỉ tiêu ISO chưa đạt ngưỡng do Buyer cấu hình.");
  if (!s.iso.ownerGrant) throw new Error("Nhà cung cấp chưa cấp quyền chia sẻ bằng chứng.");
  mutate(ws2 => {
    let next = updateEvidence(ws2, e => ({
      ...e, attachmentVerified: true, confirmedBy: "QA MÔ PHỎNG",
      confirmedAt: new Date().toISOString(),
    }));
    next = updateRequest(next, r => addHistory({
      ...r, checklist: r.checklist.map(c => ({ ...c, status: c.documentSaved || c.id === "c1" ? "Đã kiểm tra" : c.status })),
    }, "QA (demo)", "DEMO: QA rà soát tệp mô phỏng, mã LOT và ngưỡng ISO theo Buyer"));
    const req = next.requests.find(r=>r.id===DEMO_REQUEST_ID)!;
    const blockers = requestConfirmationIssues(req, next);
    if (blockers.length) throw new Error(blockers.join(" "));
    return updateRequest(next, r => addHistory({
      ...r, confirmedBy: "QA MÔ PHỎNG", confirmedAt: new Date().toISOString(),
    }, "QA (demo)", "DEMO: Xác nhận hồ sơ mô phỏng – không chứng nhận pháp lý"));
  });
}

export function exportDemoBuyer(ws: Workspace) {
  ensureDemo();
  const s=workflowSnapshot(ws);
  if(!s?.request.confirmedBy || s.blockers.length) throw new Error("QA chưa xác nhận đủ bộ hồ sơ.");
  const lines = [
    "TRACEPASS – PHẢN HỒI MINH HỌA KHÔNG GỬI KHÁCH HÀNG",
    "Buyer: " + s.request.buyer, "PO: " + s.request.po,
    "LOT: " + s.request.lots.join(", "),
    "Hạn phản hồi: " + s.request.deadline + " (" + s.request.deadlineSource + ")",
    "ISO 105-C06: " + s.iso.result,
    "Ngưỡng Buyer: " + s.iso.buyerCriteria,
    "QA: đối chiếu trên dữ liệu mô phỏng, không có giá trị chứng nhận.",
    ...s.request.checklist.map(c=>c.label+": "+c.status+"; "+(c.documentName||s.iso.attachmentName)),
  ];
  downloadFile("TRACEPASS_PO-45812_PHAN_HOI_DEMO.txt", lines.join("\n"), "text/plain;charset=utf-8");
  mutate(w => updateRequest(w, r => addHistory({
    ...r, exportedAt: new Date().toISOString(),
  }, "SME (demo)", "DEMO: Xuất bộ hồ sơ mô phỏng, chưa gửi Buyer")));
}

export function publishDemoDpp(ws: Workspace) {
  ensureDemo();
  const s=workflowSnapshot(ws);
  if(!s?.request.exportedAt) throw new Error("Cần xuất bộ phản hồi trước khi kết thúc kịch bản.");
  if (!s.reuse.allowed) throw new Error("Không thể tái sử dụng ISO khi chưa đạt điều kiện LOT, QA và quyền chia sẻ: "+s.reuse.reasons.join("; "));
  if (s.product.dpp.composition.reduce((n,c)=>n+c.percent,0) !== 100) throw new Error("Thành phần DPP chưa đủ 100%.");
  mutate(w=>({
    ...w, products:w.products.map(p=>{
      if (p.id!==s.product.id) return p;
      const nextVersion=p.dpp.publishedSnapshot ? p.dpp.publishedSnapshot.version+1 : p.dpp.version;
      const next={...p.dpp,version:nextVersion,status:"Đã công bố" as const,publishedAt:new Date().toISOString()};
      const publishedSnapshot=buildPublicDpp({...p,dpp:next},w.evidence);
      return {...p,dpp:{...next,publishedSnapshot,history:[...next.history,{version:nextVersion,at:next.publishedAt,note:"Công bố DPP nguyên mẫu sau tái sử dụng ISO có quyền"}]}};
    })
  }));
}
