import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight, Building2, CheckCircle2, ClipboardCheck, ClipboardList,
  FileCheck2, FileText, LockKeyhole, Network, Package, QrCode,
  RotateCcw, Send, ShieldCheck, Sparkles, Users
} from "lucide-react";
import { AppShell } from "@/components/tracepass/AppShell";
import { WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { SupplyNetwork } from "@/components/tracepass/SupplyNetwork";
import { useWorkspaceRole } from "@/lib/tracepass/role";
import { type Workspace } from "@/lib/tracepass/workspace";
import { DEMO_BUYER_CRITERIA, submitDemoSupplier, workflowSnapshot } from "@/lib/tracepass/demo-workflow";
import { resetDemoWorkspace } from "@/lib/tracepass/demo-mode";
import { toast } from "sonner";

function Metric({ label, value, hint, Icon }: {
  label: string; value: number | string; hint: string; Icon: typeof Building2;
}) {
  return <article className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
    <div className="flex justify-between gap-3"><span className="text-sm font-semibold text-muted-foreground">{label}</span><Icon className="size-5 shrink-0 text-primary"/></div>
    <p className="mt-4 text-3xl font-extrabold tabular-nums">{value}</p>
    <p className="mt-2 text-xs leading-5 text-muted-foreground">{hint}</p>
  </article>;
}
function DemoLabel() {
  return <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/45 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
    <span className="size-2 rounded-full bg-amber-500"/> DỮ LIỆU DEMO · KHÔNG PHẢI HỒ SƠ THẬT
  </span>;
}
function DemoHeader({ variant, label, title, description }: {
  variant: "sme" | "supplier" | "portal"; label: string; title: string; description: string;
}) {
  return <header className={"relative overflow-hidden rounded-[28px] px-6 py-9 text-white shadow-lg sm:px-9 lg:px-11 lg:py-11 "+(variant==="supplier"?"bg-[#0b493c]":"bg-[#073954]")}>
    <span aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 size-96 rounded-full bg-emerald-300/10 blur-3xl"/>
    <div className="relative max-w-[790px]">
      <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-extrabold tracking-[.13em]">{label}</span>
      <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-white/80">{description}</p>
    </div>
  </header>;
}
function Module({ number, icon: Icon, title, description, items, to, cta, tone }: {
  number: string; icon: typeof Building2; title: string; description: string;
  items: string[]; to: string; cta: string; tone: "blue" | "green";
}) {
  return <article className="flex flex-col rounded-[24px] border border-border bg-card p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg sm:p-7">
    <div className="flex items-center justify-between gap-2"><span className={"flex size-12 items-center justify-center rounded-2xl "+(tone==="blue"?"bg-sky-50 text-sky-700":"bg-emerald-50 text-emerald-700")}><Icon size={24}/></span><span className="text-xs font-extrabold tracking-wider text-muted-foreground">PHÂN HỆ {number}</span></div>
    <h3 className="mt-6 text-[20px] font-bold tracking-tight">{title}</h3>
    <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">{items.map(x=><li className="flex items-start gap-2" key={x}><CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald-700"/>{x}</li>)}</ul>
    <Link to={to} className={"mt-auto flex items-center justify-between rounded-xl border px-5 py-3 pt-3 text-sm font-bold transition hover:bg-muted "+(tone==="blue"?"border-sky-200 text-sky-800":"border-emerald-200 text-emerald-800")} style={{marginTop:24}}>{cta}<ArrowRight size={17}/></Link>
  </article>;
}

function SmeContent({ ws }: { ws: Workspace }) {
  const [draft,setDraft] = useState("");
  const activeRequests = ws.requests.filter(r=>!r.exportedAt);
  const flow = workflowSnapshot(ws);
  const approved = ws.requests.filter(r=>Boolean(r.confirmedBy));
  const published = ws.products.filter(p=>Boolean(p.dpp.publishedSnapshot));
  const pendingEvidence = ws.evidence.filter(e=>!e.attachmentVerified);
  const req = activeRequests[0];
  const product = ws.products.find(p=>p.id===req?.productId);
  function generateDraft(){
    if(!req)return;
    const fileSummary = req.checklist.map(item=>item.label+": "+item.status).join("; ");
    const next = [
      "Kính gửi "+req.buyer+",",
      "Về yêu cầu truy xuất của Quý công ty theo PO "+req.po+", LOT "+req.lots.join(", ")+
        ", sản phẩm "+(product?.name??"đang rà soát")+", "+ws.org+" xin cập nhật:",
      "Hạn phản hồi hiện ghi nhận: "+(req.deadline.replace("T"," ")||"chưa có")+".",
      "Tình trạng hồ sơ theo checklist: "+fileSummary+".",
      "Bằng chứng còn cần đối chiếu: "+ws.evidence.filter(e=>!e.attachmentVerified).map(e=>e.reportId+" / "+e.lot).join(", ")+".",
      "Tài liệu và kết quả kiểm nghiệm chỉ được xác nhận sau khi QA kiểm tra tệp gốc theo tiêu chí Buyer.",
      "Trân trọng.",
      "[BẢN NHÁP TẠO THEO QUY TẮC TRONG DEMO — CHƯA KẾT NỐI MÔ HÌNH AI TẠO SINH]"
    ].join("\n\n");
    setDraft(next);
  }
  return <div className="mt-6">
    <DemoLabel/>
    <section className="mt-5 flex flex-wrap items-center justify-between gap-5 rounded-[24px] border border-primary/20 bg-gradient-to-r from-[#e8f5f1] to-[#f7fbff] p-5 sm:p-7">
      <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.15em] text-emerald-800">Bắt đầu từ một luồng làm việc</p>
        <h2 className="mt-2 text-xl font-bold">Buyer → SME → Supplier → ISO/QA → DPP</h2>
        <p className="mt-2 text-sm leading-7 text-muted-foreground">Một tình huống PO/LOT có phân công, bộ chứng từ, ngưỡng ISO và tái sử dụng dữ liệu theo quyền. Thao tác tại đây cập nhật cùng kho demo với các phân hệ.</p>
        <p className="mt-2 text-xs font-semibold text-emerald-800">{flow?.steps.filter(x=>x.done).length??0}/6 công đoạn đã hoàn thành</p>
      </div>
      <Link to="/quy-trinh" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:-translate-y-0.5">Tiếp tục quy trình mẫu <ArrowRight size={17}/></Link>
    </section>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Sản phẩm quản lý" value={ws.products.length} hint="Dữ liệu từ kho demo riêng" Icon={Package}/>
      <Metric label="Yêu cầu Buyer" value={activeRequests.length} hint="Theo PO/LOT và deadline" Icon={ClipboardList}/>
      <Metric label="Bằng chứng chờ kiểm tra" value={pendingEvidence.length} hint="Chưa xác thực tệp gốc" Icon={ShieldCheck}/>
      <Metric label="DPP đã công bố" value={published.length} hint="Chỉ tính bản công bố ở kho demo" Icon={QrCode}/>
    </div>
    <div className="mt-10 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-primary">Hai phân hệ có giá trị ngang cấp</p><h2 className="mt-2 text-2xl font-extrabold">Công việc của doanh nghiệp</h2></div><span className="text-xs text-muted-foreground">{approved.length} yêu cầu đã được QA xác nhận</span></div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <Module number="01" icon={ClipboardList} title="Quản lý & phản hồi yêu cầu truy xuất"
        description="Theo dõi Buyer, deadline, PO/LOT, phối hợp Supplier và kiểm tra tài liệu trước khi gửi hồ sơ."
        items={["Theo dõi yêu cầu Nordic Apparel AB","Thu thập chứng từ nguồn đúng LOT","QA rà soát và xuất phản hồi"]} to="/yeu-cau" cta="Mở yêu cầu mẫu" tone="blue"/>
      <Module number="02" icon={QrCode} title="Tạo & quản lý hộ chiếu số DPP"
        description="Tập hợp trường dữ liệu sản phẩm, chứng cứ, version và lựa chọn dữ liệu được công bố qua QR."
        items={["DPP nguyên mẫu cho TS-COT-001","Chọn phạm vi công khai có phân quyền","Lưu bản nháp và phiên bản"]} to="/dpp" cta="Mở DPP mẫu" tone="green"/>
    </div>
    <div className="mt-8 grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <section className="rounded-[24px] border border-violet-200 bg-[#faf8ff] p-6 sm:p-7">
        <div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><Sparkles size={22}/></span><div><h2 className="text-xl font-bold">Trợ lý AI tạo sinh cho SME</h2><p className="mt-1 text-xs font-semibold text-violet-700">Bản minh họa soạn nháp theo quy tắc — chưa gọi AI thật</p></div></div>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">Dựa vào PO/LOT và checklist có sẵn, công cụ chuẩn bị bản nháp để nhân sự rà soát. Bản tích hợp AI thật sẽ cần nguồn dữ liệu có quyền, dẫn chứng và người duyệt.</p>
        <button type="button" onClick={generateDraft} disabled={!req} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-900 disabled:opacity-50"><Sparkles size={17}/> Tạo bản nháp phản hồi Buyer</button>
        {draft&&<div className="mt-5 rounded-xl border border-violet-100 bg-white p-4"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-bold">Nháp phản hồi có căn cứ từ dữ liệu demo</h3><button className="text-xs font-bold text-violet-800 hover:underline" onClick={()=>{void navigator.clipboard.writeText(draft).then(()=>toast.success("Đã sao chép bản nháp")).catch(()=>toast.error("Không sao chép được"));}}>Sao chép</button></div><pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-7 text-foreground">{draft}</pre><p className="mt-3 text-xs font-semibold text-amber-800">Không tự gửi email, không tự xác nhận tuân thủ EU.</p></div>}
      </section>
      <section className="rounded-[24px] border border-border bg-card p-6 sm:p-7"><h2 className="text-xl font-bold">Yêu cầu cần xử lý</h2>
        {activeRequests.length? <div className="mt-5 space-y-3">{activeRequests.map(r=><Link key={r.id} to="/yeu-cau" className="block rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/30"><p className="text-sm font-bold">{r.buyer}</p><p className="mt-1 text-xs text-muted-foreground">{r.po} · {r.lots.join(", ")}</p><div className="mt-3 flex justify-between text-xs"><span>{r.checklist.filter(x=>x.status==="Đã nhận"||x.status==="Đã kiểm tra").length}/{r.checklist.length} mục đã tiếp nhận</span><span className="font-bold text-primary">Xem →</span></div></Link>)}</div>
          : <p className="mt-3 text-sm text-muted-foreground">Chưa có yêu cầu cần xử lý trong dữ liệu demo.</p>}
        <Link to="/cong-nha-cung-cap" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Chuyển sang vai trò Supplier <ArrowRight size={16}/></Link>
        <Link to="/quy-trinh" className="mt-3 flex items-center gap-2 text-sm font-bold text-primary hover:underline">Xử lý luồng 6 bước có đối chiếu ISO <ArrowRight size={16}/></Link>
      </section>
    </div>
  </div>;
}

export function DemoSmeDashboard() {
  const {setRole}=useWorkspaceRole();
  useEffect(()=>setRole("sme"),[setRole]);
  return <AppShell><div className="mx-auto max-w-[1320px]">
    <DemoHeader variant="sme" label="WORKSPACE · DOANH NGHIỆP SME" title="Không gian doanh nghiệp" description="Tài khoản demo Vision Textile JSC. Hai phân hệ ngang cấp: xử lý yêu cầu truy xuất PO/LOT và quản lý DPP, kết nối thông tin với nhà cung cấp và Buyer."/>
    <WorkspaceGate>{ws=><SmeContent ws={ws}/>}</WorkspaceGate>
  </div></AppShell>;
}

function SupplierContent({ ws }: {ws:Workspace}) {
  const [lot,setLot]=useState("LOT-2611-A");
  const [buyerCriteria,setBuyerCriteria]=useState(DEMO_BUYER_CRITERIA);
  const [granted,setGranted]=useState(false);
  const [busy,setBusy]=useState(false);
  const requests=ws.requests.filter(r=>r.checklist.some(c=>c.supplierTask.trim().length>0));
  const flow=workflowSnapshot(ws);
  const submitted=Boolean(flow?.supplierDone);
  async function submitEvidence(){
    setBusy(true);
    try {
      await submitDemoSupplier(lot,buyerCriteria,granted);
      toast.success("Đã lưu chứng từ MẪU theo LOT. SME có thể xem và QA tiếp tục đối chiếu.");
    }catch(e){toast.error(e instanceof Error?e.message:"Không nộp được chứng từ demo.");}
    finally{setBusy(false);}
  }
  return <div className="mt-6">
    <DemoLabel/>
    <div className="mt-5 grid gap-4 sm:grid-cols-3">
      <Metric label="Yêu cầu từ SME" value={requests.length} hint="Những yêu cầu có nhiệm vụ Supplier" Icon={ClipboardList}/>
      <Metric label="Phản hồi mẫu" value={submitted?1:0} hint="Tệp mẫu có watermark, chờ QA" Icon={Send}/>
      <Metric label="Chờ QA phía SME" value={requests.filter(r=>!r.confirmedBy).length} hint="Supplier không có quyền QA" Icon={ShieldCheck}/>
    </div>
    <div className="mt-8 grid gap-5 xl:grid-cols-[1.3fr_.7fr]">
      <section className="rounded-[24px] border border-emerald-200 bg-card p-6 sm:p-8">
        <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">Hàng đợi nhà cung cấp</p>
        <h2 className="mt-2 text-2xl font-bold">Phản hồi yêu cầu từ Vision Textile</h2>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">GreenWeave chỉ nhận nhiệm vụ được giao và khai báo nguồn theo LOT. Hồ sơ gốc phải được nộp và QA kiểm tra trong quy trình thật.</p>
        {requests.map(r=><div key={r.id} className="mt-5 grid gap-3 rounded-2xl border border-border bg-muted/25 p-4 sm:grid-cols-3">
          <div><p className="text-xs text-muted-foreground">Buyer</p><p className="font-bold">{r.buyer}</p></div>
          <div><p className="text-xs text-muted-foreground">Đơn hàng PO</p><p className="font-bold">{r.po}</p></div>
          <div><p className="text-xs text-muted-foreground">Mã LOT</p><p className="font-bold">{r.lots.join(", ")}</p></div></div>)}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">LOT trên báo cáo thử
            <input className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-4 text-sm" value={lot} onChange={e=>setLot(e.target.value)}/>
          </label>
          <label className="block text-sm font-semibold">Tiêu chí Buyer · ISO 105-C06
            <input className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-4 text-sm" value={buyerCriteria} onChange={e=>setBuyerCriteria(e.target.value)}/>
          </label>
        </div>
        <label className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6">
          <input type="checkbox" checked={granted} onChange={e=>setGranted(e.target.checked)} className="mt-1 size-4 accent-emerald-700"/>
          <span>Chủ dữ liệu đồng ý cấp quyền chia sẻ cho SME theo đúng LOT (chỉ mô phỏng, không phải RLS thật).</span>
        </label>
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900">Các tệp mẫu sẽ có dấu “KHÔNG PHẢI CHỨNG TỪ THẬT” và lưu trên trình duyệt; ISO chỉ được so sánh với ngưỡng Buyer, không phải chứng nhận ISO/EU.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button disabled={!requests.length||busy} onClick={submitEvidence} className="inline-flex items-center gap-2 rounded-xl bg-[#0d6b52] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#07543e] disabled:opacity-50"><Send size={16}/> {busy?"Đang lưu...":submitted?"Cập nhật hồ sơ mẫu":"Nộp chứng từ ISO mẫu cho SME"}</button>
          <Link to="/quy-trinh" className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-5 py-3 text-sm font-bold text-emerald-900 transition hover:bg-emerald-50">Xem quy trình & QA <ArrowRight size={16}/></Link>
        </div>
      </section>
      <aside className="flex flex-col rounded-[24px] border border-border bg-[#f1f8f5] p-6 sm:p-8">
        <span className="flex size-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800"><LockKeyhole size={23}/></span>
        <h2 className="mt-6 text-xl font-bold">Chỉ chia sẻ đúng phần được phép</h2>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">Trong sản phẩm thật, quyền do thành viên tổ chức, chính sách RLS và chủ dữ liệu quyết định. Chuyển vai trong demo không tạo thêm quyền trên máy chủ.</p>
        <div className="mt-4 space-y-3 text-sm">
          <p className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-800"/> Dữ liệu gắn đúng LOT</p>
          <p className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-800"/> Giới hạn theo yêu cầu SME</p>
          <p className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-800"/> QA thuộc phía doanh nghiệp</p>
        </div>
        <Link to="/quy-trinh" className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-bold text-emerald-900 hover:underline">Theo dõi quy trình 6 bước có ISO <ArrowRight size={16}/></Link>
      </aside>
    </div>
  </div>;
}

export function DemoSupplierDashboard() {
  const {setRole}=useWorkspaceRole();
  useEffect(()=>setRole("supplier"),[setRole]);
  return <AppShell><div className="mx-auto max-w-[1320px]">
    <DemoHeader variant="supplier" label="WORKSPACE · NHÀ CUNG CẤP" title="Không gian nhà cung cấp" description="Vai trò GreenWeave Mill: nhận yêu cầu từ SME, khai báo chứng từ và lựa chọn dữ liệu chia sẻ. Không có chức năng tự phê duyệt QA hoặc công bố DPP."/>
    <WorkspaceGate>{ws=><SupplierContent ws={ws}/>}</WorkspaceGate>
  </div></AppShell>;
}

export function DemoCollabPortal() {
  return <AppShell><div className="mx-auto max-w-[1320px]">
    <DemoHeader variant="portal" label="CỔNG CỘNG TÁC · TÌNH HUỐNG DEMO" title="Một mạng lưới, ba bên phối hợp" description="Chọn một góc nhìn để thao tác trên cùng yêu cầu PO-45812 / LOT-2611-A. Các vai trò này là mô phỏng trong trình duyệt, không phải quyền cấp trên Supabase."/>
    <div className="mt-6"><DemoLabel/></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-3">
      <Link to="/tong-quan" className="group rounded-2xl border border-border bg-card p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"><Building2 size={28} className="text-primary"/><h2 className="mt-4 text-xl font-bold">Doanh nghiệp SME</h2><p className="mt-2 text-sm text-muted-foreground">Vision Textile JSC · Điều phối Buyer, Supplier, QA và DPP</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">Mở workspace <ArrowRight size={16}/></span></Link>
      <Link to="/cong-nha-cung-cap" className="group rounded-2xl border border-emerald-200 bg-card p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"><Network size={28} className="text-emerald-700"/><h2 className="mt-4 text-xl font-bold">Nhà cung cấp</h2><p className="mt-2 text-sm text-muted-foreground">GreenWeave Mill · Khai báo chứng từ theo LOT đã giao</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-700">Mở workspace <ArrowRight size={16}/></span></Link>
      <Link to="/cong-khach-hang" className="group rounded-2xl border border-border bg-card p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"><Users size={28} className="text-primary"/><h2 className="mt-4 text-xl font-bold">Khách hàng Buyer</h2><p className="mt-2 text-sm text-muted-foreground">Nordic Apparel AB · Xem PO/LOT, thời hạn và thông tin được công bố</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">Mở không gian Buyer <ArrowRight size={16}/></span></Link>
    </div>
    <div className="mt-7 rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[.14em] text-primary">Một luồng dữ liệu – hai phân hệ</p>
      <h2 className="mt-2 text-xl font-bold">Theo dõi quy trình Buyer → SME → Supplier → ISO/QA → DPP</h2>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">Các không gian ở trên sử dụng cùng một tình huống và kho dữ liệu demo, không phải ba bản trình diễn rời nhau.</p>
      <Link to="/quy-trinh" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Chạy quy trình 6 bước <ArrowRight size={17}/></Link>
    </div>
    <div className="mt-8"><SupplyNetwork/></div>
    <div className="mt-7 flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-5"><ClipboardCheck size={22} className="text-primary"/><div className="min-w-0 flex-1"><p className="font-bold">Chuẩn bị tình huống trình bày</p><p className="mt-1 text-sm text-muted-foreground">Quay về dữ liệu mẫu chuẩn trước mỗi buổi demo. Thao tác chỉ ảnh hưởng bộ dữ liệu trình duyệt đang xem.</p></div><button onClick={resetDemoWorkspace} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-bold hover:bg-muted"><RotateCcw size={16}/> Đặt lại dữ liệu demo</button></div>
  </div></AppShell>;
}
