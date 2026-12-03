import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight, ArrowUpRight, Building2, CalendarClock, CheckCircle2, CircleAlert,
  ClipboardCheck, Clock3, Download, FileCheck2, FileText, Fingerprint,
  LockKeyhole, Network, PackageCheck, RefreshCcw, ShieldCheck, Sparkles,
  TestTubeDiagonal, Users, Workflow
} from "lucide-react";
import { AppShell } from "@/components/tracepass/AppShell";
import { AiContextLink } from "@/components/tracepass/AiContextLink";
import { ISO_STANDARD_CATALOG, addSupplementaryIsoToDemo } from "@/lib/tracepass/iso-standards";
import { WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { DemoEntryLink, resetDemoWorkspace, useDemoMode } from "@/lib/tracepass/demo-mode";
import {
  DEMO_BUYER_CRITERIA, attachDemoWarehouse, exportDemoBuyer,
  publishDemoDpp, submitDemoSupplier, updateDemoSla,
  verifyDemoQa, workflowSnapshot
} from "@/lib/tracepass/demo-workflow";
import type { Workspace } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/quy-trinh")({
  head:()=>({meta:[{title:"Luồng làm việc truy xuất · ISO · DPP | TRACEPASS"},
  {name:"description",content:"Trải nghiệm xuyên suốt Buyer → SME → Supplier → ISO 105-C06 → QA → phản hồi → DPP."}]}),
  component: GuidedFlowRoute,
});

const flowSteps = [
  {label:"Yêu cầu Buyer",short:"Buyer",Icon:Users},
  {label:"SME phân công",short:"SME",Icon:Building2},
  {label:"Supplier gửi hồ sơ",short:"Supplier",Icon:Network},
  {label:"ISO & QA kiểm tra",short:"ISO / QA",Icon:TestTubeDiagonal},
  {label:"Phản hồi Buyer",short:"Phản hồi",Icon:FileCheck2},
  {label:"Tái sử dụng → DPP",short:"DPP",Icon:PackageCheck},
] as const;

function GuidedFlowRoute() {
  const isDemo=useDemoMode();
  if(!isDemo) return <AppShell><div className="mx-auto max-w-4xl rounded-3xl border border-border bg-card p-8 sm:p-12">
    <span className="text-xs font-extrabold uppercase tracking-widest text-primary">TRACEPASS · Hướng dẫn sản phẩm</span>
    <h1 className="mt-4 text-3xl font-bold tracking-tight">Luồng công việc xuyên suốt</h1>
    <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">Bản diễn tập Buyer – SME – Supplier – ISO/QA – DPP dùng dữ liệu minh họa độc lập. Không cần đăng nhập, không chỉnh sửa dữ liệu Supabase thật.</p>
    <DemoEntryLink destination="/quy-trinh" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Mở luồng demo tương tác <ArrowRight size={17}/></DemoEntryLink>
  </div></AppShell>;
  return <AppShell><WorkspaceGate>{ws=><WorkflowBody ws={ws}/>}</WorkspaceGate></AppShell>;
}

function StepFlag({done}:{done:boolean}) {
  return done ? <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700"><CheckCircle2 size={15}/> Đã xong trong demo</span>
   : <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700"><Clock3 size={15}/> Chờ xử lý</span>;
}

function StatusCell({title,value,muted=false}:{title:string;value:string;muted?:boolean}) {
  return <div className="min-w-0 rounded-xl border border-border/80 bg-muted/25 p-3.5">
    <p className="text-xs font-medium text-muted-foreground">{title}</p>
    <p className={"mt-1 break-words text-sm font-semibold "+(muted?"text-amber-800":"text-foreground")}>{value}</p>
  </div>;
}

function WorkflowBody({ws}:{ws:Workspace}) {
  const firstSnapshot = workflowSnapshot(ws);
  // When coming back from SME/Supplier/Buyer, resume the first unfinished
  // action rather than restarting the entire on-screen explanation.
  const [active,setActive]=useState(()=>{
    const pending = firstSnapshot?.steps.findIndex(step=>!step.done) ?? 0;
    return pending < 0 ? 5 : pending <= 1 ? 0 : pending;
  });
  const stepPanelRef = useRef<HTMLElement>(null);
  const hasMounted = useRef(false);
  useEffect(()=>{
    if (!hasMounted.current) { hasMounted.current=true; return; }
    stepPanelRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  },[active]);
  const [hours,setHours]=useState<"24"|"48">("48");
  const [lot,setLot]=useState("LOT-2611-A");
  const [buyerCriteria,setBuyerCriteria]=useState(DEMO_BUYER_CRITERIA);
  const [share,setShare]=useState(true);
  const [busy,setBusy]=useState(false);
  const [moreIso,setMoreIso]=useState("ISO 105-X12:2016");
  const snapshot=workflowSnapshot(ws);
  if(!snapshot)return <div className="rounded-xl border border-destructive/30 p-8">Không tìm thấy tình huống mẫu. Hãy khôi phục dữ liệu demo.</div>;
  const {request:r,iso,product,supplierDone,warehouseDone,isoAssessment,blockers,reuse,steps}=snapshot;
  const doneCount=steps.filter(x=>x.done).length;
  // Only completed stages and the first pending action can be selected.
  // This protects the user from jumping randomly into QA/DPP.
  const firstPending=steps.findIndex(step=>!step.done);
  const maxAccessible=firstPending<0 ? 5 : firstPending;
  const lateMinutes=(new Date(r.deadline).getTime()-Date.now())/60000;
  const left=lateMinutes>=0? Math.ceil(lateMinutes/60)+" giờ": "Đã quá hạn";
  const workflowReady=supplierDone&&warehouseDone&&isoAssessment.status==="đạt tiêu chí buyer";
  async function perform(action:()=>void|Promise<void>,toStep?:number) {
    setBusy(true);
    try {await action(); if(toStep!==undefined)setActive(toStep);toast.success("Đã cập nhật dữ liệu DEMO.");}
    catch(e){toast.error(e instanceof Error?e.message:"Thao tác chưa thành công.");}
    finally{setBusy(false);}
  }
  const current=flowSteps[active] ?? flowSteps[0];
  const currentStep=steps[active] ?? steps[0]!;
  return <div className="mx-auto max-w-[1350px]">
    <header className="relative overflow-hidden rounded-[27px] bg-[#073950] px-6 py-8 text-white sm:px-9 lg:px-11 lg:py-10">
      <span className="pointer-events-none absolute -right-16 -top-28 size-96 rounded-full bg-emerald-300/15 blur-3xl" aria-hidden="true"/>
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide"><Workflow size={16}/> QUY TRÌNH LÀM VIỆC · DEMO</p>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">Một yêu cầu Buyer. Một chuỗi dữ liệu. Hai phân hệ TRACEPASS.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-200">Từ việc tiếp nhận PO/LOT, giao nhiệm vụ, đối chiếu ISO 105-C06 và QA, đến xuất phản hồi và dùng lại dữ liệu có quyền để tạo DPP nguyên mẫu.</p>
        </div>
        <button type="button" onClick={resetDemoWorkspace} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/20"><RefreshCcw size={16}/> Đặt lại tình huống</button>
      </div>
    </header>

    <div className="mt-5"><AiContextLink focus="workflow" referenceId={r.id} label="Hỏi AI về bước xử lý tiếp theo"/></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatusCell title="Buyer / Đơn hàng" value={r.buyer+" · "+r.po}/>
      <StatusCell title="LOT cần truy xuất" value={r.lots.join(", ")}/>
      <StatusCell title="Thời hạn theo Buyer" value={r.deadlineSource+" · "+left}/>
      <StatusCell title="Tiến độ mô phỏng" value={doneCount+"/6 công đoạn"}/>
    </div>

    <section className="mt-7" aria-label="Các bước quy trình">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><div>
        <p className="text-xs font-bold uppercase tracking-[.15em] text-emerald-700">Quy trình phối hợp ba phía</p>
        <h2 className="mt-1 text-xl font-bold">Làm theo thứ tự từ bước 1 đến bước 6</h2>
      </div><p className="max-w-sm text-xs leading-5 text-muted-foreground">Hoàn thành thao tác ở bước hiện tại để mở bước tiếp theo. Bạn luôn có thể xem lại những bước đã làm.</p></div>
      <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {flowSteps.map(({label,short,Icon},i)=><button key={short} type="button"
          onClick={()=>setActive(i)} disabled={i>maxAccessible}
          title={i>maxAccessible?"Hoàn tất bước trước để mở bước này":undefined}
          aria-current={active===i?"step":undefined}
          className={"min-w-0 rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 "+
            (active===i?"border-primary bg-primary text-primary-foreground shadow-md":steps[i]?.done?"border-emerald-200 bg-emerald-50 text-emerald-950":"border-border bg-card text-foreground hover:border-primary/30")}>
          <div className="flex items-center justify-between"><Icon size={20}/>{steps[i]?.done?<CheckCircle2 size={16}/>:<span className="text-xs font-bold opacity-70">{String(i+1).padStart(2,"0")}</span>}</div>
          <strong className="mt-5 block text-[13px] leading-5">{label}</strong>
          <span className="mt-2 block text-[11px] opacity-75">{i>maxAccessible?"Chưa mở":steps[i]?.done?"Đã hoàn tất":steps[i]?.owner??""}</span>
        </button>)}
      </div>
    </section>

    <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,.75fr)]">
      <section ref={stepPanelRef} className="min-w-0 scroll-mt-28 rounded-[24px] border border-border bg-card p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-extrabold uppercase tracking-[.15em] text-primary">Bước {String(active+1).padStart(2,"0")} / 06 · {current.short}</span>
          <StepFlag done={currentStep.done}/>
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight">{current.label}</h2>
        {active===0&&<>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">Buyer Nordic Apparel gửi yêu cầu theo PO và LOT. SME phải ghi hạn phản hồi dựa trên hợp đồng; thời hạn phản hồi không phải tổng giờ công xử lý.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2"><StatusCell title="PO" value={r.po}/><StatusCell title="LOT" value={r.lots[0]??"Chưa có LOT"}/><StatusCell title="Sản phẩm" value={product.name}/><StatusCell title="Mẫu phản hồi" value={r.template}/></div>
          <label className="mt-6 block text-sm font-semibold">Hạn phản hồi theo yêu cầu Buyer
            <select value={hours} onChange={e=>setHours(e.target.value as "24"|"48")} className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 sm:max-w-sm">
              <option value="24">24 giờ (mô phỏng)</option><option value="48">48 giờ (mô phỏng)</option>
            </select>
          </label>
          <p className="mt-2 text-xs text-muted-foreground">Không mặc định 24/48 giờ cho mọi đơn hàng; doanh nghiệp phải cấu hình theo Buyer hoặc hợp đồng thực tế.</p>
          <ActionButton busy={busy} onClick={()=>perform(()=>updateDemoSla(Number(hours) as 24|48),1)}>Ghi nhận hạn và giao cho SME <ArrowRight size={17}/></ActionButton>
        </>}
        {active===1&&<>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">Một lệnh truy xuất được xử lý như công việc có người chịu trách nhiệm, mã LOT, deadline và tài liệu từ nhiều bên. Màn hình dưới mô phỏng phân công RACI.</p>
          <div className="mt-5 overflow-hidden rounded-2xl border border-border">
            <div className="grid grid-cols-[120px_1fr_1fr] gap-2 bg-muted/60 p-3 text-xs font-bold sm:grid-cols-[110px_1fr_1fr]"><span>Vai trò</span><span>Phụ trách</span><span>Nhiệm vụ</span></div>
            {[["R","SME – mua hàng","Giao yêu cầu, tổng hợp PO/LOT"],["A","QA – Nguyễn Minh Anh","Xác nhận chứng từ và kết quả"],["C","GreenWeave / Sunrise Yarn","Nộp nguồn sợi, phiếu ISO"],["I","Buyer – Nordic Apparel","Nhận tiến độ, bộ phản hồi"]].map(x=><div key={x[0]} className="grid grid-cols-[120px_1fr_1fr] gap-2 border-t border-border p-3 text-xs leading-5 sm:grid-cols-[110px_1fr_1fr]"><strong>{x[0]}</strong><span>{x[1]}</span><span className="text-muted-foreground">{x[2]}</span></div>)}
          </div>
          <p className="mt-5 text-sm font-semibold">Chứng từ từ Kho SME</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
            <div><p className="text-sm font-medium">Phiếu xuất kho vải theo LOT</p><p className="text-xs text-muted-foreground">{warehouseDone?"Đã tạo tệp hình có dấu DEMO trong trình duyệt":"Chưa có tệp"}</p></div>
            <button disabled={busy||warehouseDone} onClick={()=>perform(attachDemoWarehouse)} className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-xs font-bold text-primary disabled:opacity-50">{warehouseDone?"Đã có phiếu mẫu":"Tạo & đính kèm phiếu MẪU"}</button>
          </div>
          <ActionButton busy={busy} disabled={!warehouseDone} onClick={()=>setActive(2)}>Tiếp theo: Supplier nộp hồ sơ <ArrowRight size={17}/></ActionButton>
          {!warehouseDone&&<p className="mt-2 text-xs font-semibold text-amber-800">Hãy tạo và đính kèm phiếu xuất kho mẫu phía trên trước khi chuyển bước.</p>}
        </>}
        {active===2&&<>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">Supplier GreenWeave nộp báo cáo ISO và khai báo nguồn sợi theo LOT. TRACEPASS kiểm tra <strong>khớp mã lô</strong>, sau đó chờ QA rà soát; không tự chấp nhận chứng nhận.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">LOT trên báo cáo Supplier
              <input value={lot} onChange={e=>setLot(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3"/>
            </label>
            <label className="text-sm font-semibold">Mã báo cáo / Phương pháp
              <input readOnly value="RPT-2611-0412 · ISO 105-C06:2010" className="mt-2 h-11 w-full rounded-xl border border-border bg-muted/40 px-3 text-sm"/>
            </label>
          </div>
          <p className={"mt-3 text-xs font-semibold "+(lot.trim().toUpperCase()===(r.lots[0] ?? "").toUpperCase()?"text-emerald-700":"text-destructive")}>
            {lot.trim().toUpperCase()===(r.lots[0] ?? "").toUpperCase()?"✓ LOT đang khớp yêu cầu Buyer":"! LOT trên báo cáo không khớp yêu cầu — QA sẽ bị chặn"}
          </p>
          <label className="mt-5 block text-sm font-semibold">Tiêu chí chấp nhận của Buyer (không phải ngưỡng ISO mặc định)
            <input value={buyerCriteria} onChange={e=>setBuyerCriteria(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"/>
          </label>
          <label className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-950">
            <input type="checkbox" className="mt-1 size-4 accent-emerald-700" checked={share} onChange={e=>setShare(e.target.checked)}/>
            <span><strong>Supplier đồng ý chia sẻ theo yêu cầu/LOT này.</strong> Chỉ là lựa chọn mô phỏng; vận hành thật cần grant được ghi nhận và thực thi bằng RLS.</span>
          </label>
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">Hệ thống sẽ tạo hai ảnh chứng từ MẪU có watermark “KHÔNG PHẢI CHỨNG TỪ THẬT” và lưu ngay trên trình duyệt. Không gửi tài liệu này đến máy chủ.</p>
          <ActionButton busy={busy} onClick={()=>perform(()=>submitDemoSupplier(lot,buyerCriteria,share),3)}>Supplier nộp hồ sơ mẫu <ArrowRight size={17}/></ActionButton>
        </>}
        {active===3&&<>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">ISO 105-C06:2010 kiểm tra <strong>độ bền màu khi giặt</strong>. TRACEPASS đối chiếu kết quả nhập với ngưỡng Buyer, xem tài liệu, kiểm tra PO/LOT và phiên bản. Kết luận chỉ là so sánh dữ liệu; nhân sự QA mới có quyền xác nhận.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <StatusCell title="Tiêu chuẩn (phương pháp thử)" value={iso.standard}/>
            <StatusCell title="Số báo cáo / phiên bản" value={iso.reportId+" · "+iso.reportVersion}/>
            <StatusCell title="LOT trong báo cáo" value={iso.lot} muted={iso.lot!==r.lots[0]}/>
            <StatusCell title="Tiêu chí riêng của Buyer" value={iso.buyerCriteria||"Chưa nhập"}/>
          </div>
          <div className="mt-5 rounded-2xl border border-border bg-muted/20 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><strong>Đối chiếu hai chỉ tiêu ISO 105-C06</strong>
              <span className={"rounded-full px-3 py-1 text-xs font-bold "+(isoAssessment.status==="đạt tiêu chí buyer"?"bg-emerald-100 text-emerald-800":"bg-amber-100 text-amber-900")}>{isoAssessment.status}</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{isoAssessment.metrics.length?isoAssessment.metrics.map(m=><div key={m.label} className="rounded-xl border border-border bg-card p-4"><p className="text-xs font-semibold text-muted-foreground">{m.label}</p><p className="mt-1 text-xl font-bold">{m.actual} <span className="text-sm font-medium text-muted-foreground">/ ngưỡng ≥ {m.minimum}</span></p><p className={"mt-2 text-xs font-bold "+(m.meets?"text-emerald-700":"text-destructive")}>{m.meets?"Đáp ứng ngưỡng Buyer trên dữ liệu nhập":"Chưa đáp ứng ngưỡng Buyer"}</p></div>):<p className="text-sm text-muted-foreground">Chưa đủ dữ liệu để tính hai chỉ tiêu.</p>}</div>
            {isoAssessment.reasons.map(x=><p key={x} className="mt-3 text-xs leading-6 text-muted-foreground">{x}</p>)}
            <p className="mt-3 text-xs font-bold text-amber-800">ISO 105-C06 là phương pháp thử; bảng trên không phải chứng nhận ISO, chứng nhận xanh hay kết luận tuân thủ ESPR.</p>
          </div>
          {blockers.length>0&&!r.confirmedBy&&<div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4"><h3 className="flex items-center gap-2 text-sm font-bold text-amber-950"><CircleAlert size={17}/> Các điều kiện còn chặn xác nhận</h3><ul className="mt-3 space-y-2 text-xs leading-6 text-amber-900">{blockers.map((x,i)=><li key={i}>• {x}</li>)}</ul></div>}
          <div className="mt-6 rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Thư viện ISO tham chiếu</p>
                <h3 className="mt-1 text-base font-bold">Phương pháp thử ≠ Chứng nhận hệ thống</h3></div>
              <Link to="/doi-chieu/$id" params={{id:iso.id}} className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">Mở chi tiết ISO 105-C06 <ArrowUpRight size={15}/></Link>
            </div>
            <div className="mt-4 space-y-2">
              {ISO_STANDARD_CATALOG.map(std=>{const record=ws.evidence.find(e=>e.standard===std.code && e.productId===product.id);
                return <div key={std.code} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/20 px-3 py-3">
                  <div className="min-w-0"><p className="text-sm font-bold">{std.code} · {std.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{std.category} · {std.support}</p></div>
                  <div className="flex items-center gap-2"><span className={"text-[11px] font-bold "+(record?"text-emerald-700":"text-muted-foreground")}>{record?"Đã có hồ sơ":"Chưa nhập"}</span>
                    <a href={std.url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-primary underline">Nguồn ISO</a></div>
                </div>;
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1 text-xs font-semibold">Thêm hồ sơ tiêu chuẩn tham chiếu
                <select value={moreIso} onChange={e=>setMoreIso(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-2 text-xs">
                  {ISO_STANDARD_CATALOG.filter(std=>std.code!=="ISO 105-C06:2010").map(std=><option key={std.code} value={std.code}>{std.code} · {std.title}</option>)}
                </select>
              </label>
              <button type="button" onClick={()=>perform(()=>addSupplementaryIsoToDemo(moreIso))} disabled={busy} className="rounded-xl border border-primary/25 px-4 py-2.5 text-xs font-bold text-primary hover:bg-muted">+ Thêm hồ sơ demo</button>
            </div>
            <p className="mt-3 text-xs leading-6 text-amber-800">Hồ sơ ISO thêm mới có trạng thái chưa có chứng từ và chưa kiểm chứng. Chỉ ISO 105-C06 được hỗ trợ tự so sánh ngưỡng trong nguyên mẫu; các tiêu chuẩn khác chờ đối chiếu thủ công.</p>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Bước QA demo chỉ xác nhận <strong>hồ sơ tạo từ tài liệu giả lập có watermark</strong>; không phải xác minh phòng thí nghiệm hay chứng từ doanh nghiệp thật.</p>
          <ActionButton busy={busy} onClick={()=>perform(()=>verifyDemoQa(ws),4)}>QA kiểm tra & xác nhận kịch bản mẫu <ShieldCheck size={17}/></ActionButton>
        </>}
        {active===4&&<>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">SME dùng mẫu Buyer để tổng hợp thông tin, QA xác nhận và xuất bộ phản hồi có lịch sử. Thời gian phản hồi và tổng giờ công cần đo riêng khi pilot.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <StatusCell title="Trạng thái QA" value={r.confirmedBy?"Đã xác nhận trong DEMO":"Chưa xác nhận"}/>
            <StatusCell title="Thời điểm xuất hồ sơ" value={r.exportedAt?new Date(r.exportedAt).toLocaleString("vi-VN"):"Chưa xuất"}/>
          </div>
          <div className="mt-5 rounded-xl border border-border bg-muted/20 p-5"><h3 className="text-sm font-bold">Bộ hồ sơ xuất cho Buyer</h3><p className="mt-3 text-sm text-muted-foreground">{r.po} · {r.lots.join(", ")} · {r.buyer}</p>
            <div className="mt-4 space-y-2">{r.checklist.map(c=><div key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-2 text-sm"><span>{c.label}</span><span className={c.status==="Đã kiểm tra"?"font-bold text-emerald-700":"font-semibold text-amber-700"}>{c.status}</span></div>)}</div></div>
          <p className="mt-3 text-xs leading-6 text-amber-800">Nút này chỉ tải tệp văn bản DEMO về máy và lưu mốc “đã xuất”, không gửi thư thật hoặc xác nhận Buyer đã nhận.</p>
          <ActionButton busy={busy} onClick={()=>perform(()=>exportDemoBuyer(ws),5)}>Xuất bộ hồ sơ mẫu <Download size={17}/></ActionButton>
          <div className="mt-3"><Link to="/cong-khach-hang" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Xem góc nhìn Buyer <ArrowUpRight size={16}/></Link></div>
        </>}
        {active===5&&<>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">Dữ liệu đã kiểm tra phục vụ truy xuất có thể được tái sử dụng có điều kiện khi tạo DPP. Không tự đưa mọi chứng từ nội bộ hoặc dữ liệu chưa xác nhận ra công khai.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[["Cấp 1","Trong cùng doanh nghiệp","Sử dụng lại từ PO/LOT đã xử lý."],["Cấp 2","Giữa các yêu cầu","Kiểm tra phạm vi, phiên bản, LOT còn phù hợp."],["Cấp 3","Giữa doanh nghiệp","Bắt buộc có quyền của chủ dữ liệu."]].map(([n,title,desc])=><div key={n} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"><span className="text-xs font-bold text-emerald-700">{n}</span><h3 className="mt-2 text-sm font-bold">{title}</h3><p className="mt-2 text-xs leading-6 text-muted-foreground">{desc}</p></div>)}
          </div>
          <div className="mt-5 rounded-xl border border-border bg-muted/20 p-5">
            <p className="text-sm font-bold">Kiểm tra quyền tái sử dụng bằng chứng ISO</p>
            <p className={"mt-2 text-sm font-semibold "+(reuse.allowed?"text-emerald-700":"text-amber-700")}>{reuse.allowed?"✓ Đúng LOT, QA đã đối chiếu, Supplier cấp quyền (demo)":"Chưa đủ điều kiện dùng lại dữ liệu"}</p>
            {reuse.reasons.map(x=><p key={x} className="mt-2 text-xs text-muted-foreground">• {x}</p>)}
            <p className="mt-3 text-xs text-muted-foreground">DPP: {product.name} · {product.sku} · trạng thái {product.dpp.status} · v{product.dpp.version}</p>
          </div>
          <p className="mt-4 text-xs leading-6 text-amber-800">DPP nguyên mẫu có dữ liệu sản phẩm, định danh, quyền công bố, phiên bản và QR. Các trường bắt buộc cuối cùng cho dệt may theo ESPR chưa được ấn định; đây không phải DPP đã đăng ký EU Registry.</p>
          <ActionButton busy={busy} onClick={()=>perform(()=>publishDemoDpp(ws))}>Tái sử dụng & tạo DPP nguyên mẫu <PackageCheck size={17}/></ActionButton>
          {product.dpp.publishedSnapshot&&<Link to="/dpp/qr" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50">Xem phiên bản DPP & mã QR <ArrowUpRight size={16}/></Link>}
        </>}
        <div className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <button onClick={()=>setActive(Math.max(0,active-1))} disabled={active===0} className="text-sm font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40">← Bước trước</button>
          <div className="text-right">
            <button onClick={()=>setActive(Math.min(5,active+1))} disabled={active===5||active>=maxAccessible} className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-40">Bước tiếp theo <ArrowRight size={16}/></button>
            {active>=maxAccessible&&active<5&&<p className="mt-1 max-w-xs text-xs text-muted-foreground">Hoàn thành hành động trong bước này để tiếp tục.</p>}
          </div>
        </div>
      </section>
      <aside className="space-y-5">
        <section className="rounded-[24px] border border-border bg-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><ClipboardCheck size={20} className="text-primary"/> Kiểm soát dữ liệu & trách nhiệm</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">Một nền tảng, hai phân hệ ngang cấp. Hồ sơ đã tiếp nhận phải trải qua kiểm tra để được phản hồi hoặc sử dụng lại.</p>
          <div className="mt-4 space-y-3 text-sm">
            <p className="flex items-start gap-2"><FileText className="mt-0.5 size-4 shrink-0 text-primary"/> Phân hệ 01: hồ sơ truy xuất theo Buyer và LOT.</p>
            <p className="flex items-start gap-2"><Fingerprint className="mt-0.5 size-4 shrink-0 text-primary"/> Phân hệ 02: tạo, sửa, quản lý DPP theo phiên bản.</p>
            <p className="flex items-start gap-2"><LockKeyhole className="mt-0.5 size-4 shrink-0 text-primary"/> RLS và quyền chủ dữ liệu chỉ áp dụng ở môi trường Cloud thật.</p>
          </div>
          <div className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-6 text-amber-900"><strong>Toàn bộ số liệu và tệp trong quy trình là DEMO.</strong> Việc QA bấm xác nhận chỉ chứng minh logic kiểm soát, chưa chứng minh hiệu quả vận hành hay độ tin cậy của báo cáo phòng thử.</div>
        </section>
        <section className="rounded-[24px] border border-border bg-card p-5 sm:p-6">
          <h2 className="text-lg font-bold">Nhật ký hoạt động</h2>
          <p className="mt-1 text-xs text-muted-foreground">Lưu trên trình duyệt trong bộ dữ liệu demo.</p>
          <div className="mt-4 max-h-[460px] space-y-4 overflow-auto border-l-2 border-border pl-4">
            {[...r.history].reverse().slice(0,14).map((h,i)=><div key={i} className="relative"><span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-emerald-500"/>
              <p className="text-sm font-semibold">{h.actor}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{h.action}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{new Date(h.at).toLocaleString("vi-VN")}</p></div>)}
          </div>
        </section>
        <div className="flex flex-wrap gap-3">
          <Link to="/tong-quan" className="text-sm font-semibold text-primary hover:underline">Workspace SME</Link>
          <Link to="/cong-nha-cung-cap" className="text-sm font-semibold text-primary hover:underline">Workspace Supplier</Link>
          <Link to="/cong-khach-hang" className="text-sm font-semibold text-primary hover:underline">Workspace Buyer</Link>
        </div>
      </aside>
    </div>
  </div>;
}
function ActionButton({onClick,busy,disabled=false,children}:{onClick:()=>void;busy:boolean;disabled?:boolean;children:React.ReactNode}) {
  return <button type="button" disabled={busy||disabled} onClick={onClick} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50">{busy?"Đang xử lý...":children}</button>;
}
