import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/tracepass/auth";
import { checkTracepassCloud, supabase } from "@/integrations/supabase/client";
import { RealQr } from "@/components/tracepass/RealQr";
import { DemoEntryLink, useDemoMode } from "@/lib/tracepass/demo-mode";
import { DemoCollabPortal } from "@/components/tracepass/DemoSaasWorkspaces";

export const Route = createFileRoute("/hop-tac")({
  validateSearch: (query: Record<string, unknown>) => {
    const workspace: OrgKind | undefined = query["workspace"] === "sme" || query["workspace"] === "supplier" || query["workspace"] === "buyer" ? query["workspace"] : undefined;
    const module: SmeWorkstream | undefined = query["module"] === "trace" || query["module"] === "dpp" ? query["module"] : undefined;
    const org = typeof query["org"] === "string" && query["org"].length <= 200 ? query["org"] : undefined;
    const request = typeof query["request"] === "string" && query["request"].length <= 200 ? query["request"] : undefined;
    const invite = typeof query["invite"] === "string" && query["invite"].length <= 200 ? query["invite"] : undefined;
    return {
      ...(workspace ? { workspace } : {}),
      ...(module ? { module } : {}),
      ...(org ? { org } : {}),
      ...(request ? { request } : {}),
      ...(invite ? { invite } : {}),
    };
  },
  head: () => ({ meta: [
    { title: "Workspace cộng tác trực tuyến | TRACEPASS" },
    { name: "description", content: "B2B traceability on Supabase Auth, RLS and private Storage." },
  ] }),
  component: PortalEntry,
});

function PortalEntry() {
  const isDemo = useDemoMode();
  return isDemo ? <DemoCollabPortal /> : <Portal />;
}

type OrgKind = "sme" | "supplier" | "buyer";
type SmeWorkstream = "trace" | "dpp";
type Org = { id: string; name: string; kind: OrgKind; owner_id: string; discoverable: boolean };
type Member = { org_id: string; user_id: string; role: "owner" | "admin" | "qa" | "member" };
type Inquiry = {
  id: string; buyer_org_id: string; sme_org_id: string;
  product_name: string; sku: string; po: string; lot: string; deadline: string;
  buyer_color_min: number; buyer_staining_min: number; accepted_request_id: string | null;
};
type TraceReq = {
  id: string; owner_org_id: string; supplier_org_id: string; buyer_org_id: string | null;
  product_name: string; sku: string; po: string; lot: string; deadline: string;
  buyer_color_min: number; buyer_staining_min: number; created_at: string;
};
type IsoDoc = {
  id: string; request_id: string; supplier_org_id: string; lot: string; standard: string;
  sample_code: string; report_id: string; report_date: string; lab: string;
  method: string; color_grade: number; staining_grade: number; storage_path: string;
  filename: string; allow_sme_review: boolean; uploaded_by: string;
};
type Review = { id: string; request_id: string; document_id: string; result: "meets_buyer" | "below_buyer"; reviewed_at: string };
type Publication = { id: string; request_id: string; version: number; share_token: string; published_at: string; revoked_at: string | null };

const kindText: Record<OrgKind, string> = { sme: "Doanh nghiệp sản xuất / SME", supplier: "Nhà cung cấp", buyer: "Khách hàng / Buyer" };
function errMessage(e: unknown): string { return e instanceof Error ? e.message : "Không thực hiện được thao tác."; }
function rows<T>(r: { data: unknown; error: { message: string } | null }): T[] {
  if (r.error) throw new Error(r.error.message);
  return (r.data ?? []) as T[];
}
function LabelField({ label, value, onChange, type = "text", placeholder = "", min, max, step }: {
  label: string; value: string; onChange: (x: string) => void;
  type?: string; placeholder?: string; min?: string; max?: string; step?: string;
}) {
  return (
    <label className="block space-y-1 text-[13.5px] font-medium">
      <span>{label}</span>
      <Input value={value} type={type} placeholder={placeholder} min={min} max={max} step={step}
        className="h-11" onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
function NativeSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (x: string) => void;
  options: { value: string; label: string }[];
}) {
  return <label className="block space-y-1 text-[13.5px] font-medium">
    <span>{label}</span>
    <select className="h-11 w-full rounded-md border border-input bg-background px-3"
      value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— Chọn —</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>;
}
const emptyForm = {
  product_name: "Áo thun cotton", sku: "TS-COT-001", po: "", lot: "",
  deadline: "", color: "4", staining: "4",
};
export function Portal({ preferredKind }: { preferredKind?: OrgKind } = {}) {
  // Navigation does not confer authorization; RLS still governs access.
  const search = Route.useSearch();
  const effectiveKind = preferredKind ?? search.workspace;
  const { user, loading: authLoading } = useAuth();
  const [cloud, setCloud] = useState<{ ok: boolean; message: string } | null>(null);
  useEffect(() => {
    let live = true;
    void checkTracepassCloud().then((result) => { if (live) setCloud(result); });
    return () => { live = false; };
  }, []);

  return (
    <AppShell>
      <PageHeader
        title={effectiveKind === "sme" ? "Không gian doanh nghiệp" :
          effectiveKind === "supplier" ? "Không gian nhà cung cấp" :
          "Cổng cộng tác theo tổ chức"}
        description={effectiveKind === "sme"
          ? "Tiếp nhận yêu cầu Buyer, giao nhiệm vụ cho Supplier, kiểm tra chứng từ ISO và quản lý DPP theo quyền doanh nghiệp."
          : effectiveKind === "supplier"
          ? "Tiếp nhận yêu cầu được SME giao, nộp báo cáo đúng PO/LOT và kiểm soát bằng chứng trước khi chia sẻ."
          : "Chọn tổ chức mà bạn thực sự là thành viên để làm việc theo vai trò được Supabase cấp quyền."} />
      {authLoading ? <p role="status" className="surface-card p-6">Đang xác minh phiên đăng nhập…</p>
        : !user ? <div className="surface-card max-w-3xl p-6">
            <h2 className="text-xl font-semibold">Đăng nhập để bắt đầu cộng tác</h2>
            <p className="mt-2 text-[14px] leading-7 text-muted-foreground">
              Để truy cập workspace, bạn cần đăng nhập và xác nhận email. Tổ chức SME, Supplier và Buyer
              có quyền truy cập khác nhau, do Supabase kiểm tra trên máy chủ.
            </p>
            <p className="mt-2 text-[13px] text-muted-foreground">Bạn có thể đăng ký tài khoản hoặc tham gia tổ chức bằng mã mời sau khi đăng nhập.</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button asChild><a href={search.invite
                ? "/dang-nhap?next=" + encodeURIComponent("/hop-tac?invite=" + encodeURIComponent(search.invite))
                : "/dang-nhap"}>Đăng nhập / Tạo tài khoản</a></Button>
              <DemoEntryLink destination="/quy-trinh" className="inline-flex items-center rounded-lg border border-primary/25 px-4 py-2.5 text-sm font-bold text-primary hover:bg-primary/5">
                Trải nghiệm demo không cần đăng nhập
              </DemoEntryLink>
            </div>
          </div>
        : !cloud ? <p role="status" className="surface-card p-6">Đang kiểm tra kết nối TRACEPASS Cloud…</p>
        : !cloud.ok ? <div role="alert" className="surface-card max-w-3xl border-l-4 border-l-destructive p-6">
            <h2 className="text-lg font-bold">Chưa kết nối frontend đúng TRACEPASS Cloud</h2>
            <p className="mt-2 text-[14px] text-muted-foreground">{cloud.message}</p>
            <p className="mt-2 text-[13px] text-muted-foreground">
              Hãy kiểm tra Lovable Cloud được kết nối đúng dự án. TRACEPASS sẽ không dùng project cũ để thay thế.
            </p>
            <DemoEntryLink destination="/quy-trinh" className="mt-5 inline-flex items-center rounded-lg border border-primary/25 bg-primary/5 px-4 py-2.5 text-sm font-bold text-primary hover:bg-primary/10">
              Mở dữ liệu demo riêng biệt để trình diễn
            </DemoEntryLink>
          </div>
        : <OnlineConsole userId={user.id} email={user.email ?? ""} preferredKind={effectiveKind} preferredModule={search.module} />}
    </AppShell>
  );
}

function OnlineConsole({ userId, email, preferredKind, preferredModule }: { userId: string; email: string; preferredKind?: OrgKind | undefined; preferredModule?: SmeWorkstream | undefined }) {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [requests, setRequests] = useState<TraceReq[]>([]);
  const [docs, setDocs] = useState<IsoDoc[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState("");
  const [orgId, setOrgId] = useState(() =>
    typeof window==="undefined" ? "" : new URLSearchParams(window.location.search).get("org") ?? "");
  const [workstream, setWorkstream] = useState<SmeWorkstream>(preferredModule ?? "trace");
  useEffect(() => setWorkstream(preferredModule ?? "trace"), [preferredModule]);
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgKind, setNewOrgKind] = useState<OrgKind>(preferredKind ?? "sme");
  useEffect(() => {
    if (preferredKind) setNewOrgKind(preferredKind);
    // Respect selected org/request when returning from an authorized AI answer.
    // RLS and permittedOrgs still determine what can actually be displayed.
    if (typeof window !== "undefined" && !new URLSearchParams(window.location.search).has("org")) {
      setOrgId("");
      setSelectedReqId("");
    }
  }, [preferredKind]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [invitation, setInvitation] = useState("");
  const [invitationCode, setInvitationCode] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [partnerOrgId, setPartnerOrgId] = useState("");
  const [buyerOrgId, setBuyerOrgId] = useState("");
  const [supplierOrgId, setSupplierOrgId] = useState("");
  const [selectedReqId, setSelectedReqId] = useState(() =>
    typeof window==="undefined" ? "" : new URLSearchParams(window.location.search).get("request") ?? "");
  const [docForm, setDocForm] = useState({
    sample: "", report: "", reportDate: new Date().toLocaleDateString("sv-SE"), lab: "", method: "A1S",
    color: "4", staining: "4",
  });
  const [file, setFile] = useState<File | null>(null);
  // Metadata must exist before private Storage upload because Storage RLS
  // authorizes the object using the corresponding document row.
  // If Storage fails, retry the SAME row/path rather than duplicating it.
  const [pendingEvidenceUpload, setPendingEvidenceUpload] = useState<{
    orgId:string;requestId:string;id:string;path:string;
    filename:string;size:number;lastModified:number;
  } | null>(null);
  const [grant, setGrant] = useState(false);
  const [qaConfirmedDocId, setQaConfirmedDocId] = useState<string | null>(null);
  const [qaOpenedDocId, setQaOpenedDocId] = useState<string | null>(null);
  const [latestToken, setLatestToken] = useState("");

  useEffect(() => {
    try {
      const token = new URL(window.location.href).searchParams.get("invite");
      if (token) setInvitationCode(token);
    } catch { /* SSR or restricted iframe */ }
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [o, m, i, r, d, q, p] = await Promise.all([
        supabase.from("tp_orgs").select("id,name,kind,owner_id,discoverable").order("name"),
        supabase.from("tp_members").select("org_id,user_id,role"),
        supabase.from("tp_buyer_inquiries").select("*").order("created_at", { ascending: false }),
        supabase.from("tp_requests").select("*").order("created_at", { ascending: false }),
        supabase.from("tp_documents").select("*").order("created_at", { ascending: false }),
        supabase.from("tp_qa_reviews").select("id,request_id,document_id,result,reviewed_at"),
        supabase.from("tp_dpp_publications").select("id,request_id,version,share_token,published_at,revoked_at"),
      ]);
      setOrgs(rows<Org>(o)); setMembers(rows<Member>(m)); setInquiries(rows<Inquiry>(i));
      setRequests(rows<TraceReq>(r)); setDocs(rows<IsoDoc>(d));
      setReviews(rows<Review>(q)); setPublications(rows<Publication>(p));
      setFailure("");
    } catch (error) {
      setOrgs([]);setMembers([]);setInquiries([]);setRequests([]);
      setDocs([]);setReviews([]);setPublications([]);
      setFailure(errMessage(error));
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const membershipOrgIds = useMemo(() => new Set(members.filter((m) => m.user_id === userId).map((m) => m.org_id)), [members, userId]);
  const myOrgs = useMemo(() => orgs.filter((o) => membershipOrgIds.has(o.id)), [orgs, membershipOrgIds]);
  const permittedOrgs = preferredKind ? myOrgs.filter((o) => o.kind === preferredKind) : myOrgs;
  const active = permittedOrgs.find((o) => o.id === orgId) ?? permittedOrgs[0] ?? null;
  const member = members.find((m) => m.org_id === active?.id && m.user_id === userId);
  const isAdmin = member?.role === "owner" || member?.role === "admin";
  const isQa = isAdmin || member?.role === "qa";
  const visibleRequests = useMemo(() => requests.filter((r) =>
    Boolean(active && (r.owner_org_id === active.id || r.supplier_org_id === active.id || r.buyer_org_id === active.id))),
    [requests, active]);
  const selectedRequest = visibleRequests.find((r) => r.id === selectedReqId) ?? visibleRequests[0];
  const relevantDocs = docs.filter((d) => d.request_id === selectedRequest?.id);
  const relevantReviews = reviews.filter((r) => r.request_id === selectedRequest?.id);
  const relevantPublications = publications.filter((p) => p.request_id === selectedRequest?.id && !p.revoked_at);
  useEffect(()=>{
    if(!selectedRequest?.id || typeof window==="undefined")return;
    const hash=window.location.hash.slice(1);
    if(!/^tracepass-(?:doc-[a-f0-9-]{36}|qa|dpp|request|evidence)$/.test(hash))return;
    requestAnimationFrame(()=>{
      document.getElementById(hash)?.scrollIntoView({block:"center",behavior:"smooth"});
    });
  },[selectedRequest?.id,relevantDocs.length,relevantReviews.length,relevantPublications.length,loading]);

  const publicUrl = (token: string) => typeof window === "undefined" ? "" :
    new URL("/dpp/ho-so/" + token, window.location.origin).href;
  const inviteUrl = (token: string) => typeof window === "undefined" ? "" :
    new URL("/hop-tac?invite=" + encodeURIComponent(token), window.location.origin).href;

  async function act(work: () => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true);
    try { await work(); toast.success(success); await reload(); }
    catch (error) { toast.error(errMessage(error)); }
    finally { setBusy(false); }
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); toast.success("Đã sao chép."); }
    catch { toast.error("Trình duyệt chặn sao chép; hãy sao chép trong ô văn bản."); }
  }
  async function createOrg() {
    if (!newOrgName.trim()) return;
    await act(async () => {
      const { data, error } = await supabase.from("tp_orgs")
        .insert({ name: newOrgName.trim(), kind: preferredKind ?? newOrgKind, owner_id: userId })
        .select("id").single();
      if (error) throw error;
      setOrgId(data.id as string);
      setNewOrgName("");
    }, "Đã tạo tổ chức và gán chủ sở hữu bằng Supabase RLS.");
  }
  async function invite() {
    if (!active || !isAdmin || !inviteEmail.includes("@")) return;
    await act(async () => {
      const { data, error } = await supabase.rpc("tp_make_invite", {
        _org: active.id, _email: inviteEmail.trim().toLowerCase(), _role: inviteRole,
      });
      if (error) throw error;
      setInvitation(String(data));
    }, "Mã mời đã tạo. Hãy gửi riêng cho người nhận; hệ thống chưa gửi email tự động.");
  }
  async function acceptInvite() {
    if (!invitationCode.trim()) return;
    await act(async () => {
      const { data, error } = await supabase.rpc("tp_accept_invite", { _token: invitationCode.trim() });
      if (error) throw error;
      setOrgId(String(data));
      setInvitationCode("");
    }, "Đã tham gia tổ chức bằng email xác minh.");
  }
  function requestFields() {
    const f = form;
    const date = new Date(f.deadline);
    const color = Number(f.color), staining = Number(f.staining);
    if (!f.po.trim() || !f.lot.trim() || !f.sku.trim() || !f.product_name.trim()
      || !Number.isFinite(date.getTime())
      || !Number.isFinite(color) || color < 1 || color > 5
      || !Number.isFinite(staining) || staining < 1 || staining > 5)
      throw new Error("Điền đủ PO, LOT, sản phẩm, hạn phản hồi và ngưỡng buyer hợp lệ (1–5).");
    return {
      product_name: f.product_name.trim(), sku: f.sku.trim(),
      po: f.po.trim(), lot: f.lot.trim(), deadline: date.toISOString(),
      buyer_color_min: color, buyer_staining_min: staining,
    };
  }
  async function sendBuyerInquiry() {
    if (!active || active.kind !== "buyer" || !partnerOrgId) return;
    await act(async () => {
      const payload = requestFields();
      const { error } = await supabase.from("tp_buyer_inquiries").insert({
        ...payload, sme_org_id: partnerOrgId, buyer_org_id: active.id, created_by: userId,
      });
      if (error) throw error;
      setForm(emptyForm);
    }, "Buyer đã gửi yêu cầu truy xuất. SME cần tiếp nhận và chọn nhà cung cấp.");
  }
  async function acceptInquiry(inquiryId: string) {
    if (!supplierOrgId) { toast.error("Hãy chọn tổ chức Supplier trước."); return; }
    await act(async () => {
      const { error } = await supabase.rpc("tp_accept_buyer_inquiry", {
        _inquiry: inquiryId, _supplier_org: supplierOrgId,
      });
      if (error) throw error;
    }, "SME đã tiếp nhận yêu cầu buyer và chuyển sang nhà cung cấp.");
  }
  async function createRequestDirect() {
    if (!active || !isAdmin || active.kind !== "sme" || !supplierOrgId) return;
    await act(async () => {
      const { error } = await supabase.from("tp_requests").insert({
        ...requestFields(), owner_org_id: active.id, supplier_org_id: supplierOrgId,
        buyer_org_id: buyerOrgId || null, deadline_source: "SME ghi nhận từ hợp đồng buyer",
        created_by: userId,
      });
      if (error) throw error;
    }, "SME đã tạo yêu cầu trực tiếp cho Supplier.");
  }
  async function uploadIso() {
    if (!active || active.kind !== "supplier" || !selectedRequest || !file) return;
    if (file.size > 15 * 1024 * 1024 || !["application/pdf", "image/png", "image/jpeg"].includes(file.type)) {
      toast.error("Chỉ nhận PDF/PNG/JPG tối đa 15 MB."); return;
    }
    await act(async () => {
      const retry = pendingEvidenceUpload?.orgId === active.id &&
        pendingEvidenceUpload.requestId === selectedRequest.id ? pendingEvidenceUpload : null;
      if(retry && (
        retry.filename !== file.name || retry.size !== file.size ||
        retry.lastModified !== file.lastModified
      )){
        throw new Error("Có lần tải tệp trước chưa hoàn tất. Hãy chọn lại đúng tệp " +
          retry.filename + " để tiếp tục, không tạo bản ghi trùng.");
      }
      const id = retry?.id ?? crypto.randomUUID();
      const filename = file.name.replace(/[^A-Za-z0-9_.-]/g, "_").slice(0,150) || "lab-report.pdf";
      const storagePath = retry?.path ?? active.id + "/" + id + "/" + filename;
      if(!retry){
        const { error: metadataError } = await supabase.from("tp_documents").insert({
          id, request_id: selectedRequest.id, supplier_org_id: active.id,
          lot: selectedRequest.lot, sample_code: docForm.sample.trim(),
          report_id: docForm.report.trim(), report_date: docForm.reportDate,
          lab: docForm.lab.trim(), method: docForm.method.trim(),
          color_grade: Number(docForm.color), staining_grade: Number(docForm.staining),
          storage_path: storagePath, filename: file.name,
          allow_sme_review: false, uploaded_by: userId,
        });
        if(metadataError)throw metadataError;
        setPendingEvidenceUpload({
          orgId:active.id,requestId:selectedRequest.id,id,path:storagePath,
          filename:file.name,size:file.size,lastModified:file.lastModified,
        });
      }
      const { error: uploadError } = await supabase.storage.from("tp-evidence")
        .upload(storagePath, file, { upsert: false, contentType: file.type });
      if(uploadError){
        // No fake success: metadata is NOT proof that the PDF was saved.
        // Keep the original document ID so the user can safely retry.
        throw new Error("Storage chưa lưu tệp. Bản ghi đã được giữ để thử lại đúng tệp " +
          file.name + ". Chi tiết: " + uploadError.message);
      }
      setPendingEvidenceUpload(null);
      setFile(null);
      setDocForm({ sample: "", report: "", reportDate: new Date().toLocaleDateString("sv-SE"), lab: "", method: "A1S", color: "4", staining: "4" });
      // Only share after Storage confirms the object exists. If sharing fails,
      // the uploaded file remains private, never "shared" by a stale checkbox.
      if(grant){
        const {data:shared,error:shareError}=await supabase.rpc("tp_set_document_review_access",{
          _document:id,_allow:true,
        });
        if(shareError || shared!==true){
          toast.warning("Tệp đã lưu thành công nhưng CHƯA cấp được quyền SME/QA. Hãy cấp quyền trong danh sách chứng từ.");
        }
      }
      setGrant(false);
    }, "Đã lưu tệp vào Storage riêng tư. Quyền SME/QA chỉ có hiệu lực khi Cloud xác nhận chia sẻ.");
  }
  async function cancelIncompleteUpload(){
    const pending=pendingEvidenceUpload;
    if(!pending || !active || pending.orgId!==active.id)return;
    if(!window.confirm("Hủy bản ghi báo cáo đang tải dở? Thao tác chỉ xóa metadata khi Cloud xác nhận chưa có tệp thực và chưa có QA."))return;
    await act(async()=>{
      const {data,error}=await supabase.rpc("tp_cancel_incomplete_document",{
        _document:pending.id,
      });
      if(error)throw new Error("Cloud chưa hủy được metadata chưa tải. Không xóa tệp đã lưu. "+error.message);
      if(data!==true)throw new Error("Bản ghi không còn tồn tại; vui lòng làm mới dữ liệu.");
      setPendingEvidenceUpload(null);
      setFile(null);
    },"Đã hủy metadata tải dở; không xóa bất cứ PDF/QA/DPP nào.");
  }

  async function openFile(d: IsoDoc) {
    // Reserve a preview tab synchronously, before the async signed URL arrives.
    const preview = window.open("about:blank", "_blank");
    if (!preview) {
      toast.error("Trình duyệt đã chặn tab PDF. Hãy cho phép cửa sổ bật lên rồi thử lại.");
      return;
    }
    preview.opener = null;
    try {
      const { data, error } = await supabase.storage.from("tp-evidence").createSignedUrl(d.storage_path, 60);
      if (error || !data?.signedUrl) throw new Error(error?.message ?? "Không lấy được tệp có quyền.");
      preview.location.replace(data.signedUrl);
      setQaOpenedDocId(d.id);
      setQaConfirmedDocId(null);
    } catch (cause) {
      preview.close();
      toast.error(errMessage(cause));
    }
  }
  async function changeDocumentPermission(d:IsoDoc,allow:boolean){
    await act(async()=>{
      const {data,error}=await supabase.rpc("tp_set_document_review_access",{
        _document:d.id,_allow:allow,
      });
      if(error||data!==true)throw new Error(error?.message??"Chưa thay đổi được quyền chia sẻ.");
    },allow
      ? "Supplier đã cấp quyền SME xem báo cáo theo LOT."
      : "Supplier đã thu hồi quyền. Các DPP công khai liên quan cũng bị thu hồi để tránh lộ dữ liệu.");
  }

  async function reviewIso(d: IsoDoc) {
    if (qaOpenedDocId !== d.id || qaConfirmedDocId !== d.id) {
      toast.error("QA cần mở PDF gốc và xác nhận đúng chứng từ đang đối chiếu.");
      return;
    }
    await act(async () => {
      const { data, error } = await supabase.rpc("tp_review_iso", {
        _document: d.id, _checked_original_pdf: true,
      });
      if (error) throw error;
      setQaConfirmedDocId(null);
      setQaOpenedDocId(null);
      toast.message(data === "meets_buyer" ? "Đạt ngưỡng buyer" : "Dưới ngưỡng buyer — không được công bố");
    }, "Đã lưu đánh giá QA thực bằng Supabase.");
  }
  async function publishDpp() {
    if (!selectedRequest) return;
    await act(async () => {
      const { data, error } = await supabase.rpc("tp_publish_dpp", { _request: selectedRequest.id });
      if (error) throw error;
      setLatestToken(String(data));
    }, "Đã công bố snapshot DPP và tạo URL công khai có thể thu hồi.");
  }
  async function revokeDpp(token: string) {
    await act(async () => {
      const { data, error } = await supabase.rpc("tp_revoke_dpp", { _token: token });
      if (error || data !== true) throw new Error(error?.message ?? "Không thu hồi được DPP.");
      if (latestToken === token) setLatestToken("");
    }, "Đã thu hồi DPP; đường dẫn cũ không còn trả dữ liệu.");
  }

  const orgOptions = (kind: OrgKind) => orgs.filter((o) => o.kind === kind && o.id !== active?.id)
    .map((o) => ({ value: o.id, label: o.name + " (" + o.id.slice(0, 8) + ")" }));

  return (
    <>
      <section className="surface-card mb-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wide text-primary">Đang đăng nhập bằng Supabase Auth</p>
            <h2 className="mt-1 text-lg font-semibold">{active ? active.name : "Chưa chọn tổ chức"}</h2>
            <p className="mt-1 break-all text-[12px] text-muted-foreground">Tài khoản: {email}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Dữ liệu và chức năng phụ thuộc vai trò thành viên đã xác thực; không chuyển quyền bằng nút đổi vai trò.
            </p>
          </div>
          <Button variant="outline" onClick={() => void reload()} disabled={loading || busy}>Làm mới từ máy chủ</Button>
        </div>
        {failure ? <p role="alert" className="mt-3 rounded-lg bg-destructive/10 p-3 text-destructive">
          Không tải được Supabase: {failure}
        </p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <NativeSelect label="Tổ chức đang làm việc" value={active?.id ?? ""} onChange={(v) => { setOrgId(v); setSelectedReqId(""); setLatestToken("");
              setQaConfirmedDocId(null);setQaOpenedDocId(null);setFile(null);setGrant(false);setPartnerOrgId("");
              setBuyerOrgId("");setSupplierOrgId(""); }}
            options={permittedOrgs.map((o) => ({ value: o.id, label: o.name + " — " + kindText[o.kind] }))} />
          <p className="self-end text-[13px] text-muted-foreground">
            {active ? "Quyền thật: " + member?.role : "Chưa gia nhập tổ chức"}
          </p>
        </div>
      </section>

      {active && <section className={"tp-workspace-banner tp-workspace-banner-" + active.kind} aria-label="Bảng điều khiển theo vai trò tổ chức">
        <div className="tp-workspace-banner-heading">
          <div>
            <p className="tp-workspace-banner-eyebrow">{active.kind === "sme" ? "WORKSPACE / DOANH NGHIỆP" :
              active.kind === "supplier" ? "WORKSPACE / NHÀ CUNG CẤP" : "WORKSPACE / BUYER"}</p>
            <h2>{active.name}</h2>
            <p>{active.kind === "sme"
              ? "Điều phối yêu cầu Buyer, xác nhận báo cáo từ Supplier và quản lý phiên bản DPP."
              : active.kind === "supplier"
                ? "Chỉ xử lý yêu cầu được giao; gửi báo cáo kiểm nghiệm và cho phép tái sử dụng theo đúng phạm vi."
                : "Gửi yêu cầu truy xuất theo PO/LOT và theo dõi phản hồi từ doanh nghiệp."}</p>
          </div>
          <span className="tp-workspace-role">{kindText[active.kind]} · {member?.role ?? "thành viên"}</span>
        </div>
        <div className="tp-workspace-steps">
          {(active.kind === "sme"
            ? ["Nhận Buyer & PO/LOT", "Chỉ định Supplier", "QA và quản lý DPP"]
            : active.kind === "supplier"
              ? ["Xem yêu cầu được giao", "Đối chiếu LOT & hồ sơ", "Nộp bằng chứng có quyền"]
              : ["Tạo yêu cầu truy xuất", "Theo dõi hạn phản hồi", "Xem DPP được chia sẻ"]
          ).map((step, index) => <span key={step}><strong>0{index + 1}</strong>{step}</span>)}
        </div>
      </section>}

      {!active && !loading && !failure && <div className="mb-5 rounded-2xl border border-emerald/30 bg-emerald/5 p-5">
        <h3 className="font-semibold">Chưa có không gian làm việc được cấp quyền</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {preferredKind === "supplier"
            ? "Bạn chưa thuộc tổ chức nhà cung cấp. Hãy tạo tổ chức Supplier hoặc nhập mã mời từ người quản trị."
            : preferredKind === "sme"
              ? "Bạn chưa thuộc doanh nghiệp SME. Hãy tạo tổ chức SME hoặc nhập mã mời từ doanh nghiệp."
              : "Hãy tạo tổ chức phù hợp hoặc tham gia tổ chức đã có bằng mã mời."}
        </p>
      </div>}

      <details className="surface-card mb-5 p-5" open={!active}>
        <summary className="cursor-pointer text-[15px] font-semibold">Thiết lập tổ chức và quản lý thành viên</summary>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border p-5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-primary">01 / Khởi tạo tổ chức</p>
          <h2 className="mt-1 text-[19px] font-semibold">{preferredKind ? kindText[preferredKind] : "SME – Supplier – Buyer"}</h2>
          <div className="mt-4 space-y-3">
            <LabelField label="Tên tổ chức" value={newOrgName} onChange={setNewOrgName} placeholder="Tên doanh nghiệp thực hoặc tổ chức thử nghiệm" />
            {!preferredKind && <NativeSelect label="Loại tổ chức" value={newOrgKind} onChange={(v) => setNewOrgKind(v as OrgKind)}
              options={(Object.keys(kindText) as OrgKind[]).map((k) => ({ value: k, label: kindText[k] }))} />}
            <Button disabled={!newOrgName.trim() || busy} onClick={() => void createOrg()}>Tạo tổ chức</Button>
          </div>
        </section>
        <section className="rounded-xl border border-border p-5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-primary">02 / Thành viên & lời mời</p>
          <h2 className="mt-1 text-[19px] font-semibold">Phân quyền người dùng thật</h2>
          <div className="mt-4 space-y-3">
            {active && isAdmin ? <>
              <LabelField label="Email người được mời" value={inviteEmail} onChange={setInviteEmail} type="email" />
              <NativeSelect label="Vai trò" value={inviteRole} onChange={setInviteRole}
                options={[{ value: "member", label: "Thành viên" }, { value: "qa", label: "QA" }, { value: "admin", label: "Quản trị viên" }]} />
              <Button disabled={!inviteEmail.includes("@") || busy} onClick={() => void invite()}>Tạo mã mời có thời hạn 7 ngày</Button>
              {invitation ? <div className="rounded-md border border-border bg-muted/40 p-3 text-[13px]">
                <p className="mb-2 font-semibold">Mã mời riêng (chưa gửi email tự động)</p>
                <Input value={invitation} readOnly />
                <div className="mt-2 flex flex-wrap gap-2">
                   <Button variant="outline" size="sm" onClick={() => void copy(invitation)}>Sao chép mã</Button>
                   <Button variant="outline" size="sm" onClick={() => void copy(inviteUrl(invitation))}>Sao chép liên kết mời</Button>
                 </div>
                 <p className="mt-2 text-xs text-muted-foreground">
                   Chỉ gửi liên kết này trực tiếp cho đúng email đã được mời. Người nhận phải xác thực email và chấp nhận lời mời trong workspace.
                 </p>
              </div> : null}
            </> : <p className="text-[13px] text-muted-foreground">Chỉ chủ sở hữu hoặc admin có thể mời thành viên.</p>}
            <LabelField label="Mã mời được nhận" value={invitationCode} onChange={setInvitationCode} placeholder="Dán mã UUID mời từ tổ chức" />
            <Button variant="outline" disabled={!invitationCode || busy} onClick={() => void acceptInvite()}>Tham gia bằng email đã xác minh</Button>
          </div>
        </section>
      </div>
      </details>

      {active?.kind === "sme" && <nav aria-label="Hai phân hệ chính của doanh nghiệp" className="surface-card mb-5 flex flex-wrap gap-3 p-4">
        <Link to="/hop-tac" search={(prev) => ({ ...prev, workspace: "sme" as const, module: "trace" as const })}
          aria-current={workstream === "trace" ? "page" : undefined}
          className={"inline-flex flex-1 items-center justify-center rounded-xl px-4 py-3 text-sm font-bold transition " +
            (workstream === "trace" ? "bg-primary text-primary-foreground" : "border border-border bg-background text-foreground hover:bg-muted")}>
          01 · Quản lý & phản hồi truy xuất
        </Link>
        <Link to="/hop-tac" search={(prev) => ({ ...prev, workspace: "sme" as const, module: "dpp" as const })}
          aria-current={workstream === "dpp" ? "page" : undefined}
          className={"inline-flex flex-1 items-center justify-center rounded-xl px-4 py-3 text-sm font-bold transition " +
            (workstream === "dpp" ? "bg-primary text-primary-foreground" : "border border-border bg-background text-foreground hover:bg-muted")}>
          02 · Tạo & quản lý DPP
        </Link>
      </nav>}
      {active && <section className="surface-card mt-5 p-5">
        <p className="text-[12px] font-bold uppercase tracking-wide text-primary">
          {active.kind === "sme" && workstream === "dpp" ? "02 / Hộ chiếu số sản phẩm"
            : "01 / " + (active.kind === "supplier" ? "Bằng chứng được yêu cầu" : "Yêu cầu truy xuất theo PO–LOT")}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="mt-1 text-[21px] font-bold">{active.kind === "sme" ? (workstream === "dpp" ? "Tạo & quản lý phiên bản DPP" : "Điều phối & phản hồi Buyer") :
            active.kind === "supplier" ? "Phản hồi bằng chứng cho SME" : "Yêu cầu từ Buyer"}</h2>
          <span className="rounded-full border border-border px-3 py-1 text-[12px] text-muted-foreground">
            {visibleRequests.length} yêu cầu được cấp quyền xem
          </span>
        </div>

        {active.kind === "buyer" && isAdmin ? <div className="mt-5 rounded-lg border border-border p-4">
          <h3 className="text-[16px] font-semibold">Buyer gửi yêu cầu cho SME</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            SME phải tiếp nhận và chọn Supplier trước khi nhà cung cấp nhìn thấy yêu cầu.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <NativeSelect label="Doanh nghiệp SME tiếp nhận" value={partnerOrgId} onChange={setPartnerOrgId} options={orgOptions("sme")} />
            <LabelField label="Sản phẩm" value={form.product_name} onChange={(x) => setForm({ ...form, product_name: x })} />
            <LabelField label="Mã SKU" value={form.sku} onChange={(x) => setForm({ ...form, sku: x })} />
            <LabelField label="Mã PO" value={form.po} onChange={(x) => setForm({ ...form, po: x })} />
            <LabelField label="Mã LOT" value={form.lot} onChange={(x) => setForm({ ...form, lot: x })} />
            <LabelField label="Hạn phản hồi buyer" type="datetime-local" value={form.deadline} onChange={(x) => setForm({ ...form, deadline: x })} />
            <LabelField label="Ngưỡng thay đổi màu ISO 105-C06" type="number" min="1" max="5" step=".5" value={form.color} onChange={(x) => setForm({ ...form, color: x })} />
            <LabelField label="Ngưỡng dây màu ISO 105-C06" type="number" min="1" max="5" step=".5" value={form.staining} onChange={(x) => setForm({ ...form, staining: x })} />
          </div>
          <Button className="mt-4" disabled={!partnerOrgId || busy} onClick={() => void sendBuyerInquiry()}>Buyer gửi yêu cầu truy xuất</Button>
        </div> : null}

        {active.kind === "sme" && isAdmin && workstream === "trace" ? <div className="mt-5 rounded-lg border border-border p-4">
          <h3 className="text-[16px] font-semibold">Tiếp nhận từ Buyer và chỉ định Supplier</h3>
          <div className="mt-3 max-w-md">
            <NativeSelect label="Nhà cung cấp được giao xử lý" value={supplierOrgId} onChange={setSupplierOrgId} options={orgOptions("supplier")} />
          </div>
          {inquiries.filter((i) => i.sme_org_id === active.id).map((i) => (
            <div key={i.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-[13.5px]">
              <div><strong>{i.po} · LOT {i.lot}</strong><p className="text-muted-foreground">{i.product_name} · Buyer {orgs.find((o) => o.id === i.buyer_org_id)?.name}</p></div>
              {i.accepted_request_id ? <span className="text-emerald">Đã tiếp nhận</span> :
                <Button variant="outline" size="sm" disabled={!supplierOrgId || busy} onClick={() => void acceptInquiry(i.id)}>SME tiếp nhận & giao Supplier</Button>}
            </div>
          ))}
          {!inquiries.some((i) => i.sme_org_id === active.id) ? <p className="mt-3 text-[13px] text-muted-foreground">Chưa có yêu cầu Buyer gửi đến tổ chức này.</p> : null}
          <details className="mt-4 border-t border-border pt-3">
            <summary className="cursor-pointer text-[13.5px] font-semibold">Hoặc SME ghi nhận yêu cầu từ hợp đồng</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <NativeSelect label="Buyer (nếu có)" value={buyerOrgId} onChange={setBuyerOrgId} options={orgOptions("buyer")} />
              <LabelField label="Sản phẩm" value={form.product_name} onChange={(x) => setForm({ ...form, product_name: x })} />
              <LabelField label="SKU" value={form.sku} onChange={(x) => setForm({ ...form, sku: x })} />
              <LabelField label="PO" value={form.po} onChange={(x) => setForm({ ...form, po: x })} />
              <LabelField label="LOT" value={form.lot} onChange={(x) => setForm({ ...form, lot: x })} />
              <LabelField label="Deadline" type="datetime-local" value={form.deadline} onChange={(x) => setForm({ ...form, deadline: x })} />
              <LabelField label="Buyer color ≥" type="number" min="1" max="5" step=".5" value={form.color} onChange={(x) => setForm({ ...form, color: x })} />
              <LabelField label="Buyer staining ≥" type="number" min="1" max="5" step=".5" value={form.staining} onChange={(x) => setForm({ ...form, staining: x })} />
            </div>
            <Button className="mt-3" variant="outline" disabled={!supplierOrgId || busy} onClick={() => void createRequestDirect()}>Ghi nhận và gửi Supplier</Button>
          </details>
        </div> : null}

        <div className="mt-5 grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="space-y-2">
            <h3 className="text-[15px] font-semibold">Yêu cầu được phép xem</h3>
            {visibleRequests.map((r) => (
              <button type="button" key={r.id} onClick={() => { setSelectedReqId(r.id);setQaConfirmedDocId(null);setQaOpenedDocId(null);setFile(null);
                setGrant(false);setLatestToken(""); }}
                className={"block w-full rounded-lg border p-3 text-left text-[14px] " +
                  (selectedRequest?.id === r.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40")}>
                <strong>{r.po} · {r.lot}</strong>
                <span className="mt-1 block text-[13px] text-muted-foreground">{r.product_name}</span>
                <span className="mt-1 block text-[12px] text-muted-foreground">Hạn: {new Date(r.deadline).toLocaleString("vi-VN")}</span>
              </button>
            ))}
            {!visibleRequests.length ? <p className="text-[13px] text-muted-foreground">
              {active.kind === "sme" && workstream === "dpp"
                ? "Chưa có yêu cầu truy xuất. Hãy mở phân hệ 01 để tiếp nhận PO/LOT và kiểm tra chứng từ trước khi tạo DPP."
                : "Chưa có yêu cầu. Tổ chức phải được mời/tham gia quy trình để nhìn thấy dữ liệu."}
            </p> : null}
          </div>
          {selectedRequest ? <div id="tracepass-request" className="scroll-mt-24 rounded-lg border border-border p-4">
            <h3 className="text-[17px] font-bold">{selectedRequest.product_name} · {selectedRequest.sku}</h3>
            <p className="mt-1 text-[13px] text-muted-foreground">
              PO {selectedRequest.po} · LOT {selectedRequest.lot} · Hạn theo Buyer: {new Date(selectedRequest.deadline).toLocaleString("vi-VN")}
            </p>
            <p className="mt-2 text-[13px]">
              ISO 105-C06: màu ≥ {selectedRequest.buyer_color_min}, dây màu ≥ {selectedRequest.buyer_staining_min}.
              Đây là ngưỡng Buyer; ISO chỉ xác định phương pháp thử, không tự chứng nhận sản phẩm đạt chuẩn EU.
            </p>
            {active?.kind==="sme" && selectedRequest && <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-200 bg-violet-50/70 p-5">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[.14em] text-violet-700">Trợ lý AI dành cho doanh nghiệp thật</p>
          <h3 className="mt-1 text-lg font-bold">Hỏi AI về {selectedRequest.po} · {selectedRequest.lot}</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Chỉ đọc hồ sơ có quyền từ Cloud; cần doanh nghiệp cho phép trước khi gửi dữ liệu cho mô hình. Kết quả AI phải được QA duyệt.</p>
        </div>
        <a href={"/tro-ly-ai?mode=live&org="+encodeURIComponent(active.id)+"&request="+encodeURIComponent(selectedRequest.id)}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-800 px-5 py-3 text-sm font-bold text-white hover:bg-violet-900">
          Mở Trợ lý AI có dẫn nguồn
        </a>
      </section>}
            <span id="tracepass-qa" className="block scroll-mt-28" aria-hidden="true"/>
            <div id="tracepass-evidence" className="mt-3 space-y-2 text-[13px]">
              {relevantDocs.map((d) => <div key={d.id} id={"tracepass-doc-"+d.id} className="scroll-mt-28 rounded-lg border border-border px-3 py-2 target:border-violet-500 target:bg-violet-50">
                <p className="font-semibold">Báo cáo {d.report_id} · {d.standard ?? "ISO 105-C06:2010"}</p>
                <p className="text-muted-foreground">Kết quả màu {d.color_grade} · dây màu {d.staining_grade}</p>
                {active.kind !== "buyer" ? <p className="text-muted-foreground">Phòng thử: {d.lab} · {d.filename}</p> : null}
                {active.kind === "supplier" && (d.uploaded_by===userId || isAdmin) ? <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="text-xs font-bold">{d.allow_sme_review?"Đang chia sẻ cho SME":"Đã thu hồi / chưa cấp quyền"}</p>
                  <Button variant="outline" size="sm" disabled={busy}
                    onClick={()=>void changeDocumentPermission(d,!d.allow_sme_review)}>
                    {d.allow_sme_review?"Thu hồi quyền SME và DPP liên quan":"Cấp quyền SME xem báo cáo"}
                  </Button>
                </div>:null}
                {active.kind === "sme" && isQa && !relevantReviews.some((v) => v.document_id === d.id) ? (
                  <div className="mt-2 flex flex-col gap-2">
                    <Button variant="outline" size="sm" onClick={() => void openFile(d)}>Mở PDF gốc (liên kết 60 giây)</Button>
                    <label className="flex gap-2 text-[12.5px]">
                      <input type="checkbox" disabled={qaOpenedDocId !== d.id} checked={qaConfirmedDocId === d.id}
                        onChange={(e) => setQaConfirmedDocId(e.target.checked ? d.id : null)} />
                      QA đã đọc PDF gốc và đối chiếu đúng mẫu/LOT/method/result
                    </label>
                    <Button size="sm" disabled={qaOpenedDocId !== d.id || qaConfirmedDocId !== d.id || busy}
                      onClick={() => void reviewIso(d)}>QA xác nhận đối chiếu</Button>
                  </div>
                ) : null}
                {relevantReviews.filter((v) => v.document_id === d.id).map((v) => (
                  <p className={"mt-2 text-[13px] font-semibold " + (v.result === "meets_buyer" ? "text-emerald" : "text-destructive")} key={v.id}>
                    QA đã xác nhận: {v.result === "meets_buyer" ? "Đạt ngưỡng Buyer" : "Dưới ngưỡng Buyer"}
                  </p>
                ))}
              </div>)}
              {!relevantDocs.length ? <p className="text-muted-foreground">Chưa nhận PDF ISO từ Supplier.</p> : null}
            </div>

            {active.kind === "supplier" && <div className="mt-5 border-t border-border pt-4">
              <h4 className="font-semibold">Supplier nộp báo cáo thử nghiệm ISO 105-C06</h4>
              <p className="mt-1 text-[12.5px] text-muted-foreground">File được lưu trong Supabase Storage riêng tư, không thể giả lập bằng cách chỉ nhập tên file.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <LabelField label="Mã mẫu thử" value={docForm.sample} onChange={(x) => setDocForm({ ...docForm, sample: x })} />
                <LabelField label="Mã báo cáo" value={docForm.report} onChange={(x) => setDocForm({ ...docForm, report: x })} />
                <LabelField label="Ngày thử nghiệm" type="date" value={docForm.reportDate} onChange={(x) => setDocForm({ ...docForm, reportDate: x })} />
                <LabelField label="Phòng thử nghiệm" value={docForm.lab} onChange={(x) => setDocForm({ ...docForm, lab: x })} />
                <LabelField label="Phương pháp thử" value={docForm.method} onChange={(x) => setDocForm({ ...docForm, method: x })} />
                <LabelField label="Độ bền màu" type="number" min="1" max="5" step=".5" value={docForm.color} onChange={(x) => setDocForm({ ...docForm, color: x })} />
                <LabelField label="Dây màu" type="number" min="1" max="5" step=".5" value={docForm.staining} onChange={(x) => setDocForm({ ...docForm, staining: x })} />
                <label className="space-y-1 text-[13px] font-semibold">Báo cáo PDF/PNG/JPG (≤ 15 MB)
                  <Input type="file" accept=".pdf,.png,.jpg,.jpeg" className="mt-1" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>
              <label className="mt-3 flex items-start gap-2 text-[13px]">
                <input type="checkbox" className="mt-1" checked={grant} onChange={(e) => setGrant(e.target.checked)} />
                Cho phép SME và QA xem báo cáo của LOT này ngay sau khi tải lên.
              </label>
              <p className="mt-1 text-xs text-muted-foreground">Nếu không chọn, tệp vẫn được lưu trong Storage riêng tư của Supplier. Bạn có thể cấp hoặc thu hồi quyền sau này.</p>
               {pendingEvidenceUpload?.orgId===active.id &&
                pendingEvidenceUpload.requestId===selectedRequest.id &&
                <p role="status" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                  Lần tải trước chưa hoàn tất: {pendingEvidenceUpload.filename}.
                  Hãy chọn lại đúng tệp và nhấn “Tải lại tệp đang dở”. Không tạo thêm một bản ghi báo cáo mới.
                  <button type="button" disabled={busy} className="mt-2 block font-semibold underline underline-offset-2"
                    onClick={()=>void cancelIncompleteUpload()}>
                    Hủy metadata tải dở (chỉ khi chưa có tệp)
                  </button>
                </p>}
               <Button className="mt-4" disabled={!file || busy} onClick={() => void uploadIso()}>
                 {pendingEvidenceUpload?.orgId===active.id &&
                  pendingEvidenceUpload.requestId===selectedRequest.id
                   ? "Tải lại tệp đang dở"
                   : grant ? "Tải lên và chia sẻ cho SME" : "Tải lên riêng tư (chưa chia sẻ)"}
               </Button>
            </div>}

            {active.kind === "sme" && isAdmin && workstream === "dpp" && <div id="tracepass-dpp" className="mt-5 scroll-mt-28 border-t border-border pt-4">
              <h4 className="font-semibold">Tạo phiên bản DPP từ kết quả QA</h4>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Chỉ công bố sau khi có PDF thực, quyền Supplier và QA xác nhận ngưỡng Buyer.
                Bản công khai không chứa tên file, mã mẫu thử hay tài liệu nội bộ.
              </p>
              <Button className="mt-3" disabled={busy || !relevantReviews.some((v) => v.result === "meets_buyer")}
                onClick={() => void publishDpp()}>Công bố DPP phiên bản mới</Button>
              {relevantPublications.map((pub) => (
                <div key={pub.id} className="mt-3 flex flex-wrap gap-3 rounded-lg border border-border p-3">
                  <div className="flex-1 text-[13px]">
                    <p className="font-semibold">DPP phiên bản {pub.version}</p>
                    <a className="break-all text-primary underline" href={publicUrl(pub.share_token)} target="_blank" rel="noopener noreferrer">
                      {publicUrl(pub.share_token)}
                    </a>
                    <div className="mt-2">
                      <Button variant="outline" size="sm" onClick={() => void copy(publicUrl(pub.share_token))}>Sao chép QR link cho Buyer</Button>
                      <Button variant="ghost" size="sm" onClick={() => void revokeDpp(pub.share_token)}>Thu hồi</Button>
                    </div>
                  </div>
                  <RealQr value={publicUrl(pub.share_token)} className="size-28" />
                </div>
              ))}
              {latestToken ? <p className="mt-2 text-[12px] text-muted-foreground">Mã chia sẻ gần nhất: {latestToken}</p> : null}
            </div>}
            {active.kind === "buyer" && <p className="mt-4 border-t border-border pt-3 text-[13px] text-muted-foreground">
              Buyer xem yêu cầu và hạn phản hồi; PDF gốc chỉ dành cho Supplier và SME/QA.
              DPP được chia sẻ qua đường dẫn QR riêng sau khi SME công bố.
            </p>}
          </div> : <div className="rounded-lg border border-dashed border-border p-5 text-[14px] text-muted-foreground">Chọn một yêu cầu để xem và phản hồi.</div>}
        </div>
      </section>}
      <p className="mt-6 text-[13px] text-muted-foreground">
        TRACEPASS Cloud · Quyền truy cập theo tổ chức và LOT, sử dụng Supabase Auth/RLS. ISO 105-C06 là phương pháp kiểm nghiệm,
        không phải giấy chứng nhận. DPP nguyên mẫu chưa được đăng ký với EU và không hàm ý tuân thủ đầy đủ ESPR.
        Phân hệ demo cũ vẫn lưu cục bộ và không tự chuyển dữ liệu lên Cloud.
      </p>
    </>
  );
}
