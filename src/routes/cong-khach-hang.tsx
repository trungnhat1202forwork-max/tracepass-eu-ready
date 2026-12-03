import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, Building2, CheckCircle2, ClipboardList,
  Clock3, FileCheck2, LockKeyhole, PackageCheck, ShieldCheck, Users
} from "lucide-react";
import { AppShell } from "@/components/tracepass/AppShell";
import { WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { DemoEntryLink, useDemoMode } from "@/lib/tracepass/demo-mode";
import { workflowSnapshot } from "@/lib/tracepass/demo-workflow";
import type { Workspace } from "@/lib/tracepass/workspace";

export const Route=createFileRoute("/cong-khach-hang")({
  head:()=>({meta:[{title:"Không gian Buyer | TRACEPASS"},{name:"description",content:"Theo dõi yêu cầu và hồ sơ phản hồi được cấp quyền – góc nhìn minh họa Buyer."}]}),
  component:BuyerRoute,
});

function BuyerRoute() {
  const demo=useDemoMode();
  if(!demo)return <AppShell><section className="mx-auto max-w-3xl rounded-3xl border border-border bg-card p-8">
    <h1 className="text-2xl font-bold">Cổng khách hàng Buyer</h1>
    <p className="mt-3 text-sm leading-7 text-muted-foreground">Chỉ tổ chức được cấp quyền trên Supabase mới có thể xem hồ sơ thực. Bạn có thể thử giao diện Buyer với dữ liệu giả định mà không cần đăng nhập.</p>
    <DemoEntryLink destination="/cong-khach-hang" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Trải nghiệm Buyer (demo) <ArrowRight size={17}/></DemoEntryLink>
  </section></AppShell>;
  return <AppShell><WorkspaceGate>{ws=><BuyerDemo ws={ws}/>}</WorkspaceGate></AppShell>;
}

function BuyerDemo({ws}:{ws:Workspace}) {
  const s=workflowSnapshot(ws);
  if(!s)return <div className="rounded-xl border p-8">Không tìm thấy yêu cầu demo.</div>;
  const r=s.request;
  const responseReady=Boolean(r.exportedAt);
  const dppShared=Boolean(s.product.dpp.publishedSnapshot);
  return <div className="mx-auto max-w-[1320px]">
    <header className="relative overflow-hidden rounded-[28px] bg-[#153f61] px-6 py-8 text-white sm:px-9 lg:px-11 lg:py-11">
      <span aria-hidden="true" className="pointer-events-none absolute -right-20 -top-16 size-80 rounded-full bg-sky-300/10 blur-3xl"/>
      <div className="relative max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold tracking-wide"><Users size={15}/> GÓC NHÌN BUYER · DỮ LIỆU DEMO</p>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">Không gian khách hàng</h1>
        <p className="mt-4 text-sm leading-7 text-blue-100">Nordic Apparel AB theo dõi tiến độ xử lý yêu cầu truy xuất, nhận hồ sơ phản hồi đã được công bố và xem DPP nếu được chia sẻ. Buyer không được truy cập tài liệu nội bộ của Supplier hoặc QA.</p>
      </div>
    </header>
    <div className="mt-6 grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl border border-border bg-card p-5"><ClipboardList className="text-primary"/><p className="mt-4 text-sm font-semibold text-muted-foreground">Yêu cầu đang theo dõi</p><p className="mt-2 text-2xl font-bold">{r.po}</p><p className="mt-1 text-xs text-muted-foreground">{r.lots.join(", ")}</p></div>
      <div className="rounded-2xl border border-border bg-card p-5"><FileCheck2 className="text-primary"/><p className="mt-4 text-sm font-semibold text-muted-foreground">Phản hồi doanh nghiệp</p><p className="mt-2 text-xl font-bold">{responseReady?"Đã xuất hồ sơ mẫu":"Đang xử lý"}</p><p className="mt-1 text-xs text-muted-foreground">Chưa có hoạt động gửi/nhận email thật</p></div>
      <div className="rounded-2xl border border-border bg-card p-5"><PackageCheck className="text-primary"/><p className="mt-4 text-sm font-semibold text-muted-foreground">DPP được công bố</p><p className="mt-2 text-xl font-bold">{dppShared?"Có bản nguyên mẫu":"Chưa công bố"}</p><p className="mt-1 text-xs text-muted-foreground">Không phải hộ chiếu đã đăng ký EU</p></div>
    </div>
    <div className="mt-7 grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
      <section className="rounded-[24px] border border-border bg-card p-6 sm:p-8">
        <h2 className="text-xl font-bold">Tiến độ yêu cầu {r.id}</h2>
        <p className="mt-2 text-sm leading-7 text-muted-foreground">Mã PO/LOT và hạn theo hợp đồng. Buyer chỉ được thấy trạng thái chia sẻ, không được xem hồ sơ làm việc nội bộ.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[["Sản phẩm",s.product.name],["LOT",r.lots.join(", ")],["Hạn phản hồi",new Date(r.deadline).toLocaleString("vi-VN")],["Doanh nghiệp phản hồi",ws.org]].map(([label,value])=><div key={label} className="rounded-xl border border-border bg-muted/25 p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-sm font-bold">{value}</p></div>)}
        </div>
        <div className="mt-7 space-y-4">
          <div className="flex items-start gap-3"><CheckCircle2 size={19} className="mt-0.5 text-emerald-700"/><div><p className="text-sm font-semibold">Đã tiếp nhận yêu cầu</p><p className="mt-1 text-xs text-muted-foreground">Buyer xác định mã PO, LOT, phạm vi và thời hạn.</p></div></div>
          <div className="flex items-start gap-3">{r.confirmedBy?<CheckCircle2 size={19} className="mt-0.5 text-emerald-700"/>:<Clock3 size={19} className="mt-0.5 text-amber-700"/>}<div><p className="text-sm font-semibold">{r.confirmedBy?"SME đã xác nhận trong kịch bản demo":"Doanh nghiệp đang tổng hợp hồ sơ"}</p><p className="mt-1 text-xs text-muted-foreground">Không hiển thị dữ liệu kiểm nghiệm nội bộ hoặc báo cáo chưa được phép chia sẻ.</p></div></div>
          <div className="flex items-start gap-3">{responseReady?<CheckCircle2 size={19} className="mt-0.5 text-emerald-700"/>:<Clock3 size={19} className="mt-0.5 text-amber-700"/>}<div><p className="text-sm font-semibold">{responseReady?"Đã tạo bộ phản hồi minh họa":"Chưa có bộ phản hồi được xuất"}</p><p className="mt-1 text-xs text-muted-foreground">Chỉ minh họa trạng thái trong trình duyệt, chưa có giao nhận dữ liệu thực.</p></div></div>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          {dppShared&&<Link to="/dpp/qr" className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Xem DPP được chia sẻ <ArrowRight size={17}/></Link>}
          <Link to="/quy-trinh" className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-bold hover:bg-muted">Quay lại luồng xử lý <ArrowRight size={17}/></Link>
        </div>
      </section>
      <aside className="rounded-[24px] border border-border bg-[#f3f9f7] p-6 sm:p-8">
        <LockKeyhole size={26} className="text-emerald-800"/>
        <h2 className="mt-5 text-xl font-bold">Chia sẻ đúng phạm vi</h2>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">Buyer thấy những nội dung mà doanh nghiệp chủ động công bố theo yêu cầu. Một chứng từ Supplier không trở thành dữ liệu công khai chỉ vì nó đã được tải lên TRACEPASS.</p>
        <div className="mt-6 space-y-3 text-sm">
          <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-emerald-700"/> Xem trạng thái yêu cầu</p>
          <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-emerald-700"/> Nhận bộ hồ sơ được chia sẻ</p>
          <p className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary"/> Không xem dữ liệu QA riêng tư</p>
        </div>
        <p className="mt-7 rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900">Đây là chế độ xem Buyer giả lập. Không phải đăng nhập thật hoặc bằng chứng về cơ chế RLS đang được thực thi trên trang demo.</p>
      </aside>
    </div>
  </div>;
}
