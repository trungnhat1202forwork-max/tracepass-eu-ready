/**
 * Gói ngữ cảnh AI chỉ đọc từ workspace DEMO.
 * References là metadata có thể mở lại trong app; không chứa nội dung PDF/ảnh
 * hoặc bằng chứng đã được máy chủ/QA xác thực.
 */
import { assessIso105C06 } from "./iso105c06";
import {
  evidenceStatus, requestConfirmationIssues, requestStatus,
  reuseLevelForRequest, type Workspace,
} from "./workspace";

export type AiFocus = "request" | "iso" | "dpp" | "workflow";
export type AiReference = {
  id: string;
  title: string;
  kind: "Yêu cầu Buyer" | "Hạng mục" | "Báo cáo ISO" | "Đối chiếu QA" | "DPP" | "Nhật ký";
  status: string;
  detail: string;
  href: string;
};
export type AiContextPack = {
  focus: AiFocus;
  referenceId: string;
  heading: string;
  returnTo: string;
  summary: {
    buyer: string; po: string; lot: string; product: string;
    deadline: string; status: string; checklist: string[];
    iso: string; buyerCriteria: string; qa: string; dpp: string;
    proofStates?: string[];
  };
  blockers: string[];
  references: AiReference[];
  prompts: string[];
};

/** Validate navigation inputs independently from any actual Cloud permissions. */
export function parseAiFocus(value: unknown): AiFocus {
  return value === "iso" || value === "dpp" || value === "workflow" ? value : "request";
}
export function parseAiRef(value: unknown): string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value) ? value : "";
}

function fmt(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString("vi-VN") : value || "Chưa cấu hình";
}

export function buildAiContextPack(ws: Workspace, focus: AiFocus, referenceId = ""): AiContextPack {
  const requestFromEvidence = ws.requests.find(r => r.checklist.some(c => c.evidenceId === referenceId));
  const requestFromProduct = ws.requests.find(r => r.productId === referenceId);
  // Explicit references must resolve to THAT dossier, never silently fall back
  // to the first request in another PO/LOT.
  const selectedRequest = focus === "request" || focus === "workflow"
    ? (referenceId ? ws.requests.find(r=>r.id===referenceId) : ws.requests[0])
    : focus === "iso"
      ? (referenceId ? requestFromEvidence : ws.requests[0])
      : (referenceId ? requestFromProduct : ws.requests[0]);
  const product = focus === "dpp"
    ? (referenceId ? ws.products.find(p=>p.id===referenceId) : ws.products.find(p=>p.id===selectedRequest?.productId))
    : ws.products.find(p=>p.id===selectedRequest?.productId);
  const iso = focus === "iso"
    ? (referenceId ? ws.evidence.find(e=>e.id===referenceId) : ws.evidence.find(e=>e.productId===product?.id))
    : ws.evidence.find(e=>selectedRequest?.checklist.some(c=>c.evidenceId===e.id)) ??
      (product ? ws.evidence.find(e=>e.productId===product.id) : undefined);
  const request = selectedRequest;
  const issues = request ? requestConfirmationIssues(request, ws) : [];
  const refs: AiReference[] = [];

  if (request) {
    refs.push({
      id: "YC-" + request.id,
      title: "Yêu cầu " + request.po + " · " + request.lots.join(", "),
      kind: "Yêu cầu Buyer",
      status: requestStatus(request),
      detail: "Buyer: " + request.buyer + "; hạn: " + fmt(request.deadline) +
        "; người phụ trách: " + request.assignee + "; xuất phản hồi: " +
        (request.exportedAt ? "Đã xuất bản mẫu" : "Chưa xuất"),
      href: "/yeu-cau/" + encodeURIComponent(request.id),
    });
    for (const item of request.checklist) {
      refs.push({
        id: "CT-" + request.id + "-" + item.id,
        title: item.label,
        kind: "Hạng mục",
        status: item.status,
        detail: "Phụ trách: " + item.owner + "; tệp trên trình duyệt: " +
          (item.documentSaved ? item.documentName ?? "Có tệp" : "Chưa lưu") +
          "; trạng thái 'Đã nhận' không có nghĩa đã kiểm tra hợp lệ.",
        href: "/yeu-cau/" + encodeURIComponent(request.id),
      });
    }
    refs.push({
      id: "QA-" + request.id,
      title: "Điều kiện xác nhận QA của " + request.po,
      kind: "Đối chiếu QA",
      status: request.confirmedBy ? "Đã xác nhận trong bản demo" : "Chưa xác nhận",
      detail: issues.length ? issues.slice(0, 8).join("; ") :
        "Không có lỗi chặn trong checklist DEMO; vẫn cần kiểm tra chứng từ gốc khi vận hành thật.",
      href: "/yeu-cau/" + encodeURIComponent(request.id),
    });
    if (request.history.length) {
      refs.push({
        id: "NK-" + request.id, title: "Nhật ký xử lý " + request.po,
        kind: "Nhật ký", status: "Ghi nhận trong trình duyệt",
        detail: request.history.slice(-3).map(h => h.actor + ": " + h.action).join("; "),
        href: "/yeu-cau/" + encodeURIComponent(request.id),
      });
    }
  }

  if (iso) {
    const assessment = /^ISO\s*105\s*[-–]\s*C06/i.test(iso.standard) ? assessIso105C06(iso.result, iso.buyerCriteria) : null;
    const reuse = request ? reuseLevelForRequest(iso, request, ws.org) : null;
    refs.push({
      id: "ISO-" + iso.id,
      title: iso.standard + " · " + (iso.reportId || "Chưa có mã báo cáo"),
      kind: "Báo cáo ISO",
      status: evidenceStatus(iso),
      detail: "LOT: " + iso.lot + "; phiên bản: " + (iso.reportVersion || "Thiếu") +
        "; tệp cục bộ: " + (iso.attachmentSaved ? iso.attachmentName || "Có tệp" : "Chưa lưu") +
        "; đã QA kiểm tra tệp: " + (iso.attachmentVerified ? "Có (demo)" : "Chưa") +
        "; kết quả tự khai: " + (iso.result || "Thiếu") +
        "; ngưỡng Buyer: " + (iso.buyerCriteria || "Thiếu") +
        "; đối chiếu dữ liệu: " + (assessment?.status ?? "Chưa hỗ trợ tự đánh giá cho tiêu chuẩn này; cần QA đối chiếu") +
        "; chủ dữ liệu cấp quyền: " + (iso.ownerGrant ? "Có" : "Chưa") +
        (reuse ? "; tái sử dụng: " + (reuse.allowed ? "Được phép trong dữ liệu demo" : reuse.reasons.join(", ")) : "") +
        ". Không đọc nội dung tệp gốc.",
      href: "/doi-chieu/" + encodeURIComponent(iso.id),
    });
  }

  if (product) {
    const dpp = product.dpp;
    const compositionTotal = dpp.composition.reduce((n, c) => n + Number(c.percent || 0), 0);
    refs.push({
      id: "DPP-" + product.id,
      title: "DPP " + product.sku + " · " + product.name,
      kind: "DPP",
      status: dpp.status,
      detail: "Phiên bản: " + dpp.version +
        "; thành phần: " + compositionTotal + "%; mắt xích nguồn: " + dpp.sources.length +
        "; công bố: " + (dpp.publishedSnapshot ? "Có snapshot mẫu" : "Chưa") +
        "; bằng chứng được chọn chia sẻ: " + dpp.share.evidenceIds.length +
        ". Đây là nguyên mẫu hướng đến ESPR, không phải DPP được EU chứng nhận.",
      href: "/dpp",
    });
  }

  const selectedId = focus === "iso" ? iso?.id : focus === "dpp" ? product?.id : request?.id;
  const heading = focus === "iso" ? "Đối chiếu ISO · " + (iso?.standard ?? "Chưa có bằng chứng") :
    focus === "dpp" ? "DPP · " + (product?.sku ?? "Chưa có sản phẩm") :
    focus === "workflow" ? "Quy trình 6 bước · " + (request?.po ?? "Chưa có yêu cầu") :
    "Yêu cầu Buyer · " + (request?.po ?? "Chưa có yêu cầu");
  const returnTo = focus === "iso" && iso ? "/doi-chieu/" + encodeURIComponent(iso.id) :
    focus === "dpp" ? "/dpp" : focus === "workflow" ? "/quy-trinh" :
    request ? "/yeu-cau/" + encodeURIComponent(request.id) : "/tong-quan";

  const prompts: string[] = focus === "iso" ? [
    "Báo cáo ISO này còn thiếu gì trước khi QA xác nhận?",
    "Kết quả thử đáp ứng ngưỡng của Buyer chưa? Căn cứ ở đâu?",
    "Tạo bản nháp yêu cầu Supplier bổ sung tài liệu còn thiếu.",
    "Có thể tái sử dụng chứng từ này cho DPP chưa?",
  ] : focus === "dpp" ? [
    "DPP của sản phẩm còn thiếu dữ liệu gì?",
    "Những bằng chứng nào đủ điều kiện tái sử dụng và chia sẻ?",
    "Soạn checklist bổ sung dữ liệu DPP để SME kiểm tra.",
    "Vì sao DPP chưa được coi là tuân thủ ESPR?",
  ] : [
    "Yêu cầu Buyer này còn thiếu chứng từ nào? Dẫn nguồn.",
    "Những lỗi nào đang chặn QA xác nhận?",
    "Soạn bản nháp phản hồi Buyer theo dữ liệu hiện có.",
    "Tôi phải thực hiện hành động nào tiếp theo trong quy trình?",
  ];

  return {
    focus, referenceId: selectedId ?? "", heading, returnTo,
    summary: {
      buyer: request?.buyer ?? "", po: request?.po ?? "",
      lot: request?.lots.join(", ") ?? "", product: product?.name ?? "",
      deadline: request?.deadline ?? "", status: request ? requestStatus(request) : "",
      checklist: request?.checklist.map(item => item.label + " — " + item.status +
        (item.documentSaved ? " (có tệp cục bộ)" : " (chưa xác nhận có tệp)")) ?? [],
      iso: iso ? iso.standard + ": " + iso.result + "; " + evidenceStatus(iso) : "",
      buyerCriteria: iso?.buyerCriteria ?? "",
      qa: request?.confirmedBy ? "Đã xác nhận (demo): " + request.confirmedBy : "Chưa QA xác nhận",
      dpp: product ? product.dpp.status + " · phiên bản " + product.dpp.version : "",
      // Explicit three-stage evidence state: a report record, a saved file,
      // and independent QA verification are never interchangeable.
      proofStates: [
        ...(request?.checklist ?? []).map(item =>
          item.label + " | bản ghi checklist: " + item.status +
          " | tệp đính kèm: " + (item.documentSaved ? "ĐÃ LƯU" : "CHƯA LƯU") +
          " | phụ trách: " + item.owner
        ),
        ...(iso ? [
          "ISO " + (iso.reportId || "chưa có mã") +
          " | mã bản ghi báo cáo: " + (iso.reportId ? "CÓ" : "CHƯA CÓ") +
          " | PDF báo cáo: " + (iso.attachmentSaved ? "ĐÃ LƯU" : "CHƯA LƯU") +
          " | QA xác minh tệp: " + (iso.attachmentVerified ? "ĐÃ XÁC MINH" : "CHƯA XÁC MINH") +
          " | quyền chủ dữ liệu: " + (iso.ownerGrant ? "ĐÃ CẤP" : "CHƯA CẤP"),
        ] : []),
      ].slice(0,10),
    },
    blockers: issues,
    references: refs.slice(0, 12),
    prompts,
  };
}
