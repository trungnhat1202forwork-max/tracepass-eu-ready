/**
 * Kho làm việc cục bộ của TRACEPASS: lưu trên thiết bị này (localStorage).
 * Không phải lưu trữ doanh nghiệp đa tài khoản. Khi backend có quyền ghi,
 * thay các hàm mutate* bằng server function / bảng tương ứng.
 */
import { useEffect, useSyncExternalStore } from "react";
import { assessIso105C06 } from "./iso105c06";
import { DEMO_WORKSPACE_KEY, demoEnabledInBrowser } from "./demo-mode";

export type ShareScope = "noi-bo" | "yeu-cau" | "lien-doanh-nghiep";
export type StandardKind = "Phương pháp thử" | "Hệ thống quản lý" | "Chứng nhận tư nhân" | "Yêu cầu pháp lý";

export type Evidence = {
  id: string;
  productId: string;
  sku: string;
  lot: string;
  standard: string;
  standardKind: StandardKind;
  sampleCode: string;
  method: string;
  lab: string;
  reportId: string;
  reportVersion: string;
  testDate: string;
  result: string;
  conditions: string;
  buyerCriteria: string;
  attachmentName: string;
  /** Bản tệp có trong IndexedDB trên thiết bị hiện tại. */
  attachmentSaved?: boolean;
  attachmentVerified: boolean;
  confirmedBy: string;
  confirmedAt: string;
  ownerOrg: string;
  shareScope: ShareScope;
  ownerGrant: boolean;
  allowedLots: string[];
  demo?: boolean;
};

export type ChecklistItem = {
  id: string;
  label: string;
  kind: "Chứng từ" | "Dữ liệu nguồn";
  owner: string;
  supplierTask: string;
  status: "Chưa có" | "Đã nhận" | "Đã kiểm tra";
  evidenceId?: string;
  /** Tên tệp checklist đã lưu tại IndexedDB, riêng trên trình duyệt hiện tại. */
  documentName?: string;
  documentSaved?: boolean;
};

export type HistoryEntry = { at: string; actor: string; action: string };

export type TraceRequest = {
  id: string;
  buyer: string;
  buyerOrg: string;
  po: string;
  lots: string[];
  productId: string;
  deadline: string;
  deadlineSource: string;
  template: string;
  assignee: string;
  checklist: ChecklistItem[];
  confirmedBy: string;
  confirmedAt: string;
  exportedAt: string;
  history: HistoryEntry[];
  createdAt: string;
  demo?: boolean;
};

export type Composition = { material: string; percent: number; origin: string };
export type SourceStep = { stage: string; supplier: string; country: string };
export type EnvClaim = { label: string; value: string; evidenceId: string };

export type Dpp = {
  version: number;
  status: "Bản nháp" | "Đã công bố";
  publishedAt: string;
  composition: Composition[];
  sources: SourceStep[];
  environment: EnvClaim[];
  share: { composition: boolean; sources: boolean; environment: boolean; evidenceIds: string[] };
  history: { version: number; at: string; note: string }[];
  /** Snapshot bất biến của lần công bố gần nhất; bản nháp có thể tiếp tục chỉnh sửa riêng. */
  publishedSnapshot?: PublicDpp;
};

export type WsProduct = {
  id: string;
  name: string;
  sku: string;
  category: string;
  market: string;
  country: string;
  gtin: string;
  commodityCode: string;
  description: string;
  createdAt: string;
  dpp: Dpp;
  demo?: boolean;
};

export type Workspace = {
  org: string;
  products: WsProduct[];
  evidence: Evidence[];
  requests: TraceRequest[];
};

const KEY = "tracepass.workspace.v1";
function activeStorageKey() { return demoEnabledInBrowser() ? DEMO_WORKSPACE_KEY : KEY; }

/* ---------------- Pure rules (được kiểm thử) ---------------- */

export type EvidenceStatus = "Chưa có bằng chứng" | "Cần xem lại" | "Không đạt tiêu chí của buyer" | "Đã đối chiếu với tiêu chí của buyer";

export function evidenceStatus(e: Evidence | undefined): EvidenceStatus {
  if (!e || !e.reportId.trim() || !e.result.trim() || !e.attachmentName.trim() || !e.attachmentSaved) return "Chưa có bằng chứng";
  if (!e.attachmentVerified || !e.buyerCriteria.trim() || !e.confirmedBy.trim() || !e.method.trim() || !e.lab.trim() || !e.sampleCode.trim()) return "Cần xem lại";
  if (!/ISO\s*105\s*[-–]\s*C06/i.test(e.standard)) return "Cần xem lại";
  const assessed = assessIso105C06(e.result, e.buyerCriteria);
  if (assessed.status === "không đạt tiêu chí buyer") return "Không đạt tiêu chí của buyer";
  return assessed.status === "đạt tiêu chí buyer" ? "Đã đối chiếu với tiêu chí của buyer" : "Cần xem lại";
}

export type RequestStatus = "Đang thu thập" | "Chờ xác nhận" | "Đã xác nhận" | "Đã xuất phản hồi";

export function requestStatus(r: TraceRequest): RequestStatus {
  if (r.exportedAt) return "Đã xuất phản hồi";
  if (r.confirmedBy) return "Đã xác nhận";
  if (r.checklist.length > 0 && r.checklist.every((c) => c.status === "Đã kiểm tra")) return "Chờ xác nhận";
  return "Đang thu thập";
}

export function isOverdue(r: TraceRequest, now: Date = new Date()) {
  if (!r.deadline || r.exportedAt) return false;
  return new Date(r.deadline).getTime() < now.getTime();
}

export type CodeIssue = { level: "lỗi" | "cảnh báo"; message: string };

export function checkPoLot(r: Pick<TraceRequest, "id" | "po" | "lots">, all: TraceRequest[]): CodeIssue[] {
  const issues: CodeIssue[] = [];
  if (!r.po.trim()) issues.push({ level: "lỗi", message: "Thiếu mã PO." });
  const lots = r.lots.map((l) => l.trim()).filter(Boolean);
  if (lots.length === 0) issues.push({ level: "lỗi", message: "Thiếu mã LOT." });
  const seen = new Set<string>();
  for (const l of lots) {
    if (seen.has(l.toUpperCase())) issues.push({ level: "lỗi", message: `LOT ${l} bị nhập trùng.` });
    seen.add(l.toUpperCase());
  }
  for (const other of all) {
    if (other.id === r.id) continue;
    if (other.po.trim().toUpperCase() !== r.po.trim().toUpperCase()) continue;
    const overlap = other.lots.filter((l) => seen.has(l.trim().toUpperCase()));
    if (overlap.length)
      issues.push({
        level: "cảnh báo",
        message: `PO ${r.po} / LOT ${overlap.join(", ")} đã có trong yêu cầu ${other.id} (${other.buyer}).`,
      });
  }
  return issues;
}

/**
 * Bước cuối trước khi QA xác nhận yêu cầu truy xuất.
 * Đánh dấu select "Đã kiểm tra" không thay thế sự tồn tại của tệp và báo cáo QA.
 */
export function requestConfirmationIssues(r: TraceRequest, ws: Workspace): string[] {
  const errors = checkPoLot(r, ws.requests).filter((i) => i.level === "lỗi").map((i) => i.message);
  if (r.checklist.length === 0) errors.push("Chưa có hạng mục checklist nào.");
  if (!r.deadline.trim() || Number.isNaN(new Date(r.deadline).getTime())) errors.push("Hạn phản hồi không hợp lệ.");
  for (const item of r.checklist) {
    if (item.status !== "Đã kiểm tra") {
      errors.push(item.label + ": chưa được đánh dấu đã kiểm tra.");
      continue;
    }
    if (/ISO\s*105\s*[-–]\s*C06/i.test(item.label)) {
      const evidence = ws.evidence.find((e) => e.id === item.evidenceId);
      if (!evidence) {
        errors.push(item.label + ": chưa liên kết báo cáo ISO của LOT.");
        continue;
      }
      const reuse = reuseLevelForRequest(evidence, r, ws.org);
      if (!reuse.allowed) errors.push(item.label + ": " + reuse.reasons.join(" "));
      if (evidenceStatus(evidence) !== "Đã đối chiếu với tiêu chí của buyer")
        errors.push(item.label + ": chưa đạt đối chiếu buyer và xác nhận QA.");
    } else if (!item.documentSaved || !item.documentName?.trim()) {
      errors.push(item.label + ": chưa tải tệp chứng từ nguồn để QA kiểm tra.");
    }
  }
  return errors;
}

export type ReuseResult = { allowed: boolean; level: 1 | 2 | 3; reasons: string[] };

/** Ba cấp tái sử dụng có điều kiện. */
export function reuseCheck(e: Evidence, r: TraceRequest, requesterOrg: string): ReuseResult {
  const reasons: string[] = [];
  const lotOk = r.lots.some((l) => l.trim().toUpperCase() === e.lot.trim().toUpperCase());
  if (!lotOk) reasons.push(`Bằng chứng thuộc LOT ${e.lot}, không nằm trong yêu cầu.`);
  if (e.productId !== r.productId) reasons.push("Bằng chứng gắn với sản phẩm khác.");
  const verified = evidenceStatus(e);
  if (verified !== "Đã đối chiếu với tiêu chí của buyer") {
    reasons.push(verified === "Không đạt tiêu chí của buyer"
      ? "Bằng chứng có chỉ tiêu không đạt ngưỡng buyer."
      : "Bằng chứng chưa được QA đối chiếu đầy đủ với ngưỡng buyer.");
  }
  const crossOrg = e.ownerOrg !== requesterOrg;
  if (!crossOrg) {
    return { allowed: reasons.length === 0, level: 1, reasons };
  }
  if (e.shareScope !== "lien-doanh-nghiep") reasons.push("Chủ dữ liệu chưa mở phạm vi liên doanh nghiệp.");
  if (!e.ownerGrant) reasons.push("Chủ dữ liệu chưa cấp phép chia sẻ.");
  if (!e.allowedLots.map((l) => l.toUpperCase()).includes(e.lot.toUpperCase()))
    reasons.push("LOT không nằm trong phạm vi được cấp phép.");
  if (!e.reportVersion.trim()) reasons.push("Thiếu phiên bản báo cáo.");
  return { allowed: reasons.length === 0, level: 3, reasons };
}

export function reuseLevelForRequest(e: Evidence, r: TraceRequest, org: string): ReuseResult {
  const base = reuseCheck(e, r, org);
  if (base.level === 1 && e.shareScope !== "noi-bo") return { ...base, level: 2 };
  return base;
}

/* ---------------- Public DPP payload ---------------- */

export type PublicDpp = {
  id: string;
  name: string;
  sku: string;
  category: string;
  version: number;
  status: Dpp["status"];
  publishedAt: string;
  /** Minh họa, không xác nhận tuân thủ pháp lý của EU. */
  demo: true;
  composition?: Composition[];
  sources?: SourceStep[];
  environment?: { label: string; value: string }[];
  evidence: { standard: string; kind: StandardKind; lot: string; lab: string; reportId: string; testDate: string; result: string; status: EvidenceStatus }[];
};

export function buildPublicDpp(p: WsProduct, evidence: Evidence[]): PublicDpp {
  const shared = evidence.filter((e) => p.dpp.share.evidenceIds.includes(e.id) && e.productId === p.id && e.ownerGrant && evidenceStatus(e) === "Đã đối chiếu với tiêu chí của buyer");
  const out: PublicDpp = {
    id: p.id,
    name: p.name,
    sku: p.sku,
    category: p.category,
    version: p.dpp.version,
    status: p.dpp.status,
    publishedAt: p.dpp.publishedAt,
    demo: true,
    evidence: shared.map((e) => ({
      standard: e.standard,
      kind: e.standardKind,
      lot: e.lot,
      lab: e.lab,
      reportId: e.reportId,
      testDate: e.testDate,
      result: e.result,
      status: evidenceStatus(e),
    })),
  };
  if (p.dpp.share.composition) out.composition = p.dpp.composition;
  if (p.dpp.share.sources) out.sources = p.dpp.sources;
  if (p.dpp.share.environment)
    out.environment = p.dpp.environment
      .filter((c) => c.evidenceId && shared.some((e) => e.id === c.evidenceId))
      .map(({ label, value }) => ({ label, value }));
  return out;
}

export function encodePayload(d: PublicDpp): string {
  const bytes = new TextEncoder().encode(JSON.stringify(d));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function isText(value: unknown): value is string {
  return typeof value === "string" && value.length <= 2000;
}
/** URL demo do người dùng mang đến không có chữ ký máy chủ — luôn kiểm tra cấu trúc trước khi render. */
export function decodePayload(s: string): PublicDpp | null {
  if (!s || s.length > 12000) return null;
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const v: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!isRecord(v) || v["demo"] !== true || v["status"] !== "Đã công bố"
      || !isText(v["id"]) || !v["id"].trim() || !isText(v["name"]) || !v["name"].trim()
      || !isText(v["sku"]) || !isText(v["category"]) || !isText(v["publishedAt"])
      || !Number.isSafeInteger(v["version"]) || (v["version"] as number) < 1
      || !Array.isArray(v["evidence"]) || v["evidence"].length > 80) return null;
    if (!v["evidence"].every((e: unknown) =>
      isRecord(e) && isText(e["standard"]) && isText(e["kind"]) && isText(e["lot"])
      && isText(e["lab"]) && isText(e["reportId"]) && isText(e["testDate"])
      && isText(e["result"]) && isText(e["status"]))) return null;
    if (v["composition"] !== undefined && (!Array.isArray(v["composition"])
      || v["composition"].length > 80 || !v["composition"].every((c: unknown) =>
        isRecord(c) && isText(c["material"]) && typeof c["percent"] === "number"
        && Number.isFinite(c["percent"]) && c["percent"] >= 0 && c["percent"] <= 100
        && isText(c["origin"])))) return null;
    if (v["sources"] !== undefined && (!Array.isArray(v["sources"])
      || v["sources"].length > 80 || !v["sources"].every((x: unknown) =>
        isRecord(x) && isText(x["stage"]) && isText(x["supplier"]) && isText(x["country"])))) return null;
    if (v["environment"] !== undefined && (!Array.isArray(v["environment"])
      || v["environment"].length > 80 || !v["environment"].every((x: unknown) =>
        isRecord(x) && isText(x["label"]) && isText(x["value"])))) return null;
    return v as PublicDpp;
  } catch {
    return null;
  }
}

/* ---------------- Seed (dữ liệu minh họa) ---------------- */

export function seedWorkspace(): Workspace {
  const now = new Date();
  const inDays = (d: number) => new Date(now.getTime() + d * 86400000).toISOString().slice(0, 16);
  const productId = "ts-cot-001";
  return {
    org: "Vision Textile JSC",
    products: [
      {
        id: productId,
        name: "Cotton Basic T-shirt",
        sku: "TS-COT-001",
        category: "Áo thun",
        market: "EU",
        country: "Đức",
        gtin: "",
        commodityCode: "6109 10 00",
        description: "Áo thun cotton dệt kim.",
        createdAt: now.toISOString(),
        demo: true,
        dpp: {
          version: 1,
          status: "Bản nháp",
          publishedAt: "",
          composition: [{ material: "Cotton", percent: 100, origin: "Ấn Độ (khai báo nhà cung cấp)" }],
          sources: [
            { stage: "Kéo sợi", supplier: "Sunrise Yarn", country: "Ấn Độ" },
            { stage: "Dệt & nhuộm", supplier: "GreenWeave Mill", country: "Việt Nam" },
            { stage: "May", supplier: "Vision Textile JSC", country: "Việt Nam" },
          ],
          environment: [],
          share: { composition: true, sources: true, environment: false, evidenceIds: ["ev-c06-001"] },
          history: [{ version: 1, at: now.toISOString(), note: "Khởi tạo bản nháp" }],
        },
      },
    ],
    evidence: [
      {
        id: "ev-c06-001",
        productId,
        sku: "TS-COT-001",
        lot: "LOT-2611-A",
        standard: "ISO 105-C06:2010",
        standardKind: "Phương pháp thử",
        sampleCode: "SMP-C06-0412",
        method: "Theo phương pháp ghi trong báo cáo (cần xác minh)",
        lab: "Phòng thử nghiệm dệt may (nhập tên phòng thử)",
        reportId: "RPT-2611-0412",
        reportVersion: "v1",
        testDate: inDays(-6).slice(0, 10),
        result: "Thay đổi màu: 4 · Dây màu cotton: 4-5",
        conditions: "Điều kiện thử theo PDF gốc (chưa xác minh)",
        buyerCriteria: "",
        attachmentName: "RPT-2611-0412.pdf",
        attachmentSaved: false,
        attachmentVerified: false,
        confirmedBy: "",
        confirmedAt: "",
        ownerOrg: "GreenWeave Mill",
        shareScope: "lien-doanh-nghiep",
        ownerGrant: false,
        allowedLots: ["LOT-2611-A"],
        demo: true,
      },
    ],
    requests: [
      {
        id: "TR-0001",
        buyer: "Nordic Apparel AB",
        buyerOrg: "Nordic Apparel AB",
        po: "PO-45812",
        lots: ["LOT-2611-A"],
        productId,
        deadline: inDays(3),
        deadlineSource: "Theo hợp đồng / cấu hình của buyer",
        template: "Mẫu phản hồi truy xuất của buyer",
        assignee: "Nguyễn Minh Anh (QA)",
        checklist: [
          { id: "c1", label: "Báo cáo thử độ bền màu khi giặt (ISO 105-C06)", kind: "Chứng từ", owner: "QA", supplierTask: "GreenWeave Mill gửi báo cáo thử của LOT", status: "Đã nhận", evidenceId: "ev-c06-001" },
          { id: "c2", label: "Phiếu xuất kho vải theo LOT", kind: "Dữ liệu nguồn", owner: "Kho", supplierTask: "", status: "Chưa có" },
          { id: "c3", label: "Khai báo nguồn sợi", kind: "Chứng từ", owner: "Mua hàng", supplierTask: "Sunrise Yarn gửi khai báo nguồn sợi", status: "Chưa có" },
        ],
        confirmedBy: "",
        confirmedAt: "",
        exportedAt: "",
        history: [{ at: now.toISOString(), actor: "Hệ thống", action: "Tạo yêu cầu minh họa" }],
        createdAt: now.toISOString(),
        demo: true,
      },
    ],
  };
}

/* ---------------- Store ---------------- */

type StoreState = { status: "loading" } | { status: "ready"; ws: Workspace } | { status: "error"; message: string };

let store: StoreState = { status: "loading" };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load() {
  if (store.status !== "loading") return;
  try {
    const raw = window.localStorage.getItem(activeStorageKey());
    const ws = raw ? (JSON.parse(raw) as Workspace) : seedWorkspace();
    if (!raw) window.localStorage.setItem(activeStorageKey(), JSON.stringify(ws));
    store = { status: "ready", ws };
  } catch (e) {
    store = { status: "error", message: e instanceof Error ? e.message : "Không đọc được dữ liệu trên thiết bị" };
  }
  emit();
}

export function mutate(fn: (ws: Workspace) => Workspace) {
  if (store.status !== "ready") throw new Error("Kho dữ liệu chưa sẵn sàng");
  const next = fn(store.ws);
  window.localStorage.setItem(activeStorageKey(), JSON.stringify(next));
  store = { status: "ready", ws: next };
  emit();
}

export function resetWorkspace() {
  window.localStorage.removeItem(activeStorageKey());
  store = { status: "loading" };
  load();
}

const SERVER: StoreState = { status: "loading" };

export function useWorkspace(): StoreState {
  useEffect(() => load(), []);
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => store,
    () => SERVER,
  );
}

export function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function downloadFile(name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
