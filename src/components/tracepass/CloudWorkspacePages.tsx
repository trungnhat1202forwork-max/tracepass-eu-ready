import { Link } from "@tanstack/react-router";
import {
  ArrowRight, Building2, CheckCircle2, ClipboardList, Clock3, FileCheck2,
  FileUp, LockKeyhole, Network, PackageCheck, QrCode, ShieldCheck, Users, Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { AppShell } from "@/components/tracepass/AppShell";
import { DemoEntryLink } from "@/lib/tracepass/demo-mode";
import { useCloudWorkspace, roleLabel, type CloudWorkspace, type MyOrg } from "@/lib/tracepass/cloud-orgs";

function PageFrame({ children }: { children: ReactNode }) {
  return <AppShell><div className="mx-auto w-full max-w-[1320px] px-4 py-8 sm:px-7 lg:px-10 lg:py-10">{children}</div></AppShell>;
}
function LoadingState({ state, area }: { state: CloudWorkspace; area: "SME" | "Supplier" }) {
  if (state.status === "ready") return null;
  const title = state.status === "checking" ? "Đang kiểm tra quyền truy cập"
    : state.status === "signed-out" ? "Đăng nhập để mở workspace"
    : state.status === "offline" ? "Chưa kết nối TRACEPASS Cloud" : "Không tải được dữ liệu";
  const desc = state.status === "checking" ? "Đang xác minh phiên làm việc và dữ liệu của tổ chức."
    : state.status === "signed-out" ? "Tài khoản cần được xác thực bằng Supabase và xác nhận email. Quyền " + area + " được cấp theo tổ chức."
    : state.message;
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-card px-6 py-12 text-center shadow-sm" role={state.status === "checking" ? "status" : "alert"}>
      <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><LockKeyhole size={24} /></span>
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      <p className="mx-auto mt-3 max-w-lg text-[15px] leading-7 text-muted-foreground">{desc}</p>
      {state.status === "signed-out" && <Link to="/dang-nhap" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90">Đăng nhập / Tạo tài khoản <ArrowRight size={17} /></Link>}
      <div className="mt-4"><Link to="/trai-nghiem" className="inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-5 py-3 text-sm font-semibold text-primary hover:bg-primary/10">Trải nghiệm dữ liệu minh họa không cần tài khoản <ArrowRight size={16}/></Link></div>
      {state.status === "offline" && <p className="mt-5 text-sm text-muted-foreground">Không chuyển sang dữ liệu mẫu khi hệ thống Cloud không khả dụng.</p>}
    </div>
  );
}
function Metric({ label, count, note, icon: Icon }: { label: string; count: number; note: string; icon: typeof Building2 }) {
  return <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_8px_32px_-30px_rgba(7,35,47,.5)]">
    <div className="flex items-start justify-between gap-3"><p className="text-sm font-medium text-muted-foreground">{label}</p><Icon className="size-5 shrink-0 text-primary/75" aria-hidden /></div>
    <p className="mt-4 text-[32px] font-bold leading-none tracking-tight tabular-nums">{count}</p>
    <p className="mt-3 text-xs leading-5 text-muted-foreground">{note}</p>
  </div>;
}
function OrganizationList({ orgs, kind }: { orgs: MyOrg[]; kind: "sme" | "supplier" }) {
  const title = kind === "sme" ? "Doanh nghiệp bạn đang tham gia" : "Tổ chức nhà cung cấp của bạn";
  return <section className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">Chỉ hiển thị tổ chức được xác thực qua tư cách thành viên.</p></div>
      <a href={`/hop-tac?workspace=${kind}`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">Quản lý tổ chức <ArrowRight size={16} /></a>
    </div>
    {orgs.length ? <div className="mt-5 grid gap-3 md:grid-cols-2">{orgs.map((org) => <div key={org.id} className="flex items-center gap-3 rounded-xl border border-border/80 bg-muted/30 p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{kind === "sme" ? <Building2 size={20}/> : <Network size={20}/>}</span>
      <div className="min-w-0"><strong className="block truncate text-[15px]">{org.name}</strong><p className="mt-1 text-xs text-muted-foreground">{roleLabel[org.role]} · Quyền theo tổ chức</p></div>
    </div>)}</div>
    : <div className="mt-5 rounded-xl border border-dashed border-primary/25 bg-primary/5 p-5">
      <p className="font-semibold">Chưa có tổ chức {kind === "sme" ? "doanh nghiệp" : "nhà cung cấp"} được cấp quyền.</p>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Bắt đầu bằng cách tạo tổ chức hoặc nhập mã mời từ quản trị viên. Không gian sẽ chỉ hiển thị dữ liệu thực sau khi được cấp quyền.</p>
      <a href={`/hop-tac?workspace=${kind}`} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Tạo / Tham gia tổ chức <ArrowRight size={16}/></a>
    </div>}
  </section>;
}
const bullet = "flex items-start gap-2 text-[14px] leading-6 text-muted-foreground";
function Task({ children }: { children: ReactNode }) {
  return <li className={bullet}><CheckCircle2 size={16} className="mt-1 shrink-0 text-emerald" aria-hidden />{children}</li>;
}

export function CloudSmeOverview() {
  const state = useCloudWorkspace();
  const orgs = state.status === "ready" ? state.orgs.filter((x) => x.kind === "sme") : [];
  return <PageFrame>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><Link to="/" className="hover:text-primary">TRACEPASS / Trang chủ</Link><span className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 font-semibold text-primary">Workspace · Doanh nghiệp SME</span></div>
    <header className="relative mb-7 overflow-hidden rounded-[28px] bg-[#0b3856] px-6 py-9 text-white sm:px-9 lg:px-12 lg:py-11">
      <div className="absolute -right-24 -top-32 size-96 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden />
      <div className="relative max-w-3xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[.12em]"><Building2 size={15}/> Điều hành truy xuất & DPP</div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Không gian doanh nghiệp</h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-slate-200">Một nơi điều phối yêu cầu từ Buyer, kết nối Supplier, xác nhận bằng chứng QA và quản lý hộ chiếu số theo quyền công bố.</p>
      <a href="/hop-tac?workspace=sme&module=trace" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0b3856] transition hover:bg-emerald-50">Mở trung tâm nghiệp vụ <ArrowRight size={17}/></a></div>
    </header>
    {state.status !== "ready" ? <LoadingState state={state} area="SME" /> : <>
      <p className="mb-4 text-xs text-muted-foreground">Số liệu theo các tổ chức SME bạn được cấp quyền, truy vấn từ TRACEPASS Cloud. Không sử dụng dữ liệu mẫu.</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Yêu cầu Buyer cần tiếp nhận" count={state.sme.openInquiries} note="Chưa chuyển thành nhiệm vụ truy xuất" icon={ClipboardList}/>
        <Metric label="Yêu cầu truy xuất" count={state.sme.activeRequests} note="Đang quản lý theo PO / LOT" icon={Clock3}/>
        <Metric label="Bằng chứng chờ QA" count={state.sme.awaitingQa} note="Chưa có quyết định kiểm tra cuối" icon={ShieldCheck}/>
        <Metric label="Phiên bản DPP còn hiệu lực" count={state.sme.activeDpp} note="Snapshot đã công bố, chưa thu hồi" icon={QrCode}/>
      </div>
      <div className="mt-9 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-primary">Hai phân hệ ngang cấp</p><h2 className="mt-2 text-2xl font-bold tracking-tight">Chọn công việc cần xử lý</h2></div><span className="text-sm text-muted-foreground">Đúng nghiệp vụ, đúng quyền, đúng dữ liệu</span></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <article className="flex flex-col rounded-[24px] border border-primary/15 bg-card p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center justify-between"><span className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><ClipboardList size={24}/></span><span className="text-xs font-bold tracking-[.13em] text-primary">PHÂN HỆ 01</span></div>
          <h3 className="text-xl font-bold">Quản lý & phản hồi yêu cầu truy xuất</h3>
          <p className="mt-3 min-h-14 text-sm leading-7 text-muted-foreground">Điều phối hồ sơ theo Buyer, mã PO/LOT, thời hạn và tiêu chí; xử lý tài liệu từ Supplier trước khi gửi phản hồi.</p>
          <ul className="mt-5 space-y-2"><Task>Tiếp nhận yêu cầu và chỉ định nhà cung cấp</Task><Task>Đối chiếu chứng từ nguồn và kết quả kiểm nghiệm</Task><Task>QA xác nhận và xuất phản hồi theo quyền</Task></ul>
          <a href="/hop-tac?workspace=sme&module=trace" className="mt-8 inline-flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-5 py-3 text-sm font-bold text-primary hover:bg-primary/10">Vào phân hệ truy xuất <ArrowRight size={17}/></a>
        </article>
        <article className="flex flex-col rounded-[24px] border border-emerald/20 bg-card p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center justify-between"><span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><QrCode size={24}/></span><span className="text-xs font-bold tracking-[.13em] text-emerald">PHÂN HỆ 02</span></div>
          <h3 className="text-xl font-bold">Tạo & quản lý DPP</h3>
          <p className="mt-3 min-h-14 text-sm leading-7 text-muted-foreground">Tập hợp dữ liệu sản phẩm và bằng chứng, xác lập phạm vi chia sẻ, quản lý phiên bản, liên kết công khai và mã QR.</p>
          <ul className="mt-5 space-y-2"><Task>Quản lý dữ liệu nguồn theo sản phẩm và LOT</Task><Task>Kiểm soát thông tin được phép công bố</Task><Task>Theo dõi phiên bản và khả năng thu hồi URL</Task></ul>
          <a href="/hop-tac?workspace=sme&module=dpp" className="mt-8 inline-flex items-center justify-between gap-2 rounded-xl border border-emerald/25 bg-emerald/5 px-5 py-3 text-sm font-bold text-emerald hover:bg-emerald/10">Vào phân hệ DPP <ArrowRight size={17}/></a>
        </article>
      </div>
      <section className="mt-6 rounded-[24px] border border-violet-200 bg-[#f8f5ff] p-6 sm:p-7">
        <div className="flex flex-wrap items-start gap-4">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><Sparkles size={24}/></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[.12em] text-violet-700">Năng lực bổ trợ cho doanh nghiệp SME</p>
            <h3 className="mt-1 text-xl font-bold">Trợ lý AI tạo sinh cho truy xuất & DPP</h3>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-muted-foreground">Định hướng: tổng hợp các dữ liệu đã cấp quyền, tạo bản nháp phản hồi Buyer, chỉ ra chứng từ còn thiếu và gợi ý mô tả DPP. AI không tự phê duyệt QA hoặc kết luận tuân thủ EU.</p>
            <p className="mt-2 text-xs font-semibold text-violet-800">AI Cloud chỉ làm việc trên hồ sơ PO/LOT đã cấp quyền khi doanh nghiệp xác thực và đồng ý sử dụng. Bản demo là dữ liệu mẫu, tách biệt hoàn toàn khỏi Cloud.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href="/tro-ly-ai?mode=live" className="inline-flex items-center gap-2 rounded-xl bg-[#543788] px-5 py-3 text-sm font-bold text-white hover:opacity-90">AI cho hồ sơ doanh nghiệp <ArrowRight size={17}/></a>
              <DemoEntryLink destination="/tro-ly-ai" className="inline-flex items-center gap-2 rounded-xl border border-violet-300 bg-white px-5 py-3 text-sm font-bold text-violet-800 hover:bg-violet-50">Thử AI với dữ liệu mẫu <ArrowRight size={17}/></DemoEntryLink>
            </div>
          </div>
        </div>
      </section>
      <OrganizationList orgs={orgs} kind="sme"/>
    </>}
  </PageFrame>;
}

export function CloudSupplierOverview() {
  const state = useCloudWorkspace();
  const orgs = state.status === "ready" ? state.orgs.filter((x) => x.kind === "supplier") : [];
  return <PageFrame>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><Link to="/" className="hover:text-primary">TRACEPASS / Trang chủ</Link><span className="rounded-full border border-emerald/25 bg-emerald/5 px-3 py-1 font-semibold text-emerald">Workspace · Nhà cung cấp</span></div>
    <header className="relative mb-7 overflow-hidden rounded-[28px] bg-[#0b493c] px-6 py-9 text-white sm:px-9 lg:px-12 lg:py-11">
      <div className="absolute -right-16 -top-24 size-80 rounded-full bg-lime-300/10 blur-3xl" aria-hidden/>
      <div className="relative max-w-3xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[.12em]"><Network size={15}/> Cộng tác có kiểm soát</div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Không gian nhà cung cấp</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-emerald-50/90">Tập trung vào yêu cầu SME giao, bằng chứng theo đúng LOT và phạm vi dữ liệu bạn đồng ý chia sẻ. Không có quyền duyệt QA hay công bố DPP thay doanh nghiệp.</p>
        <a href="/hop-tac?workspace=supplier" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0b493c] hover:bg-emerald-50">Mở hàng đợi yêu cầu <ArrowRight size={17}/></a>
      </div>
    </header>
    {state.status !== "ready" ? <LoadingState state={state} area="Supplier" /> : <>
      <p className="mb-4 text-xs text-muted-foreground">Số liệu theo tổ chức Supplier có tư cách thành viên thực, trong giới hạn RLS. Không hiển thị dữ liệu SME ngoài quyền được cấp.</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Yêu cầu được giao" count={state.supplier.assigned} note="Nhận từ doanh nghiệp SME" icon={ClipboardList}/>
        <Metric label="Yêu cầu còn thiếu chứng từ" count={state.supplier.missingEvidence} note="Chưa có bằng chứng gắn với yêu cầu" icon={Clock3}/>
        <Metric label="Chứng từ đã nộp" count={state.supplier.uploaded} note="Theo tổ chức Supplier đăng nhập" icon={FileUp}/>
        <Metric label="Chứng từ đã cho phép chia sẻ" count={state.supplier.sharedWithSme} note="Có cấp quyền SME/QA xem bằng chứng" icon={ShieldCheck}/>
      </div>
      <div className="mt-9 grid gap-5 lg:grid-cols-[1.3fr_.7fr]">
        <section className="rounded-[24px] border border-emerald/20 bg-card p-6 shadow-sm sm:p-7">
          <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ClipboardList size={22}/></span><div><p className="text-xs font-bold uppercase tracking-[.15em] text-emerald">Hàng đợi công việc</p><h2 className="text-xl font-bold">Phản hồi yêu cầu từ SME</h2></div></div>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">Mỗi nhiệm vụ cần đúng mã PO/LOT, hạn phản hồi và tài liệu nguồn. Nhà cung cấp không tự xác nhận thay QA của doanh nghiệp.</p>
          <div className="mt-6 space-y-4">
            {[
              ["01", "Nhận yêu cầu được giao", "Kiểm tra người gửi, sản phẩm, PO/LOT và hạn phản hồi."],
              ["02", "Nộp chứng từ & báo cáo", "Tải PDF/ảnh, thông tin mẫu thử, tiêu chuẩn và kết quả ISO."],
              ["03", "Xác nhận phạm vi chia sẻ", "Chỉ cho phép SME/QA truy cập hồ sơ được chỉ định."],
            ].map(([num, title, desc]) => <div key={num} className="flex gap-4 border-b border-border/70 pb-4 last:border-0 last:pb-0"><span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald/10 text-sm font-bold text-emerald">{num}</span><div><h3 className="text-[15px] font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{desc}</p></div></div>)}
          </div>
          <a href="/hop-tac?workspace=supplier" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:opacity-90">Xử lý yêu cầu được giao <ArrowRight size={17}/></a>
        </section>
        <aside className="flex flex-col rounded-[24px] border border-border bg-[#f5faf7] p-6 dark:bg-card sm:p-7">
          <div className="flex size-11 items-center justify-center rounded-xl bg-emerald/10 text-emerald"><LockKeyhole size={22}/></div>
          <h2 className="mt-5 text-xl font-bold">Dữ liệu thuộc về bạn</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">TRACEPASS chỉ chia sẻ những chứng từ và trường dữ liệu mà tổ chức của bạn cấp phép. Quyền truy cập phải được kiểm tra tại máy chủ.</p>
          <div className="mt-6 space-y-3 text-sm font-medium"><div className="flex items-center gap-2"><PackageCheck size={17} className="text-emerald"/>Gắn bằng chứng với đúng LOT</div><div className="flex items-center gap-2"><FileCheck2 size={17} className="text-emerald"/>Lưu lịch sử xử lý</div><div className="flex items-center gap-2"><Users size={17} className="text-emerald"/>Chia sẻ đúng người nhận</div></div>
          <p className="mt-auto pt-7 text-xs leading-5 text-muted-foreground">Không có chức năng tự tạo yêu cầu Buyer, phê duyệt QA hay công bố DPP tại workspace Supplier.</p>
        </aside>
      </div>
      <OrganizationList orgs={orgs} kind="supplier"/>
    </>}
  </PageFrame>;
}
