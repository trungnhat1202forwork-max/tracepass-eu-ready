import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, QrCode, ArrowRight, AlertTriangle } from "lucide-react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { RequestPill, EvidencePill, fmtDateTime } from "@/components/tracepass/Pill";
import { Button } from "@/components/ui/button";
import { evidenceStatus, isOverdue, requestStatus } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/tong-quan")({
  head: () => ({ meta: [{ title: "Tổng quan hai phân hệ | TRACEPASS" }] }),
  component: Dashboard,
});

function Dashboard() {
  return <AppShell>
    <PageHeader title="Không gian làm việc" description="Hai phân hệ truy xuất và DPP cùng sử dụng dữ liệu sản phẩm, PO/LOT và bằng chứng có điều kiện." />
    <LocalStorageNote />
    <WorkspaceGate>{(ws) => {
      const active = ws.requests.filter((r) => requestStatus(r)!=="Đã xuất phản hồi");
      const late = active.filter((r) => isOverdue(r));
      const needProof = ws.evidence.filter((e) => evidenceStatus(e)!=="Đã đối chiếu với tiêu chí của buyer");
      const draftDpp = ws.products.filter((p) => p.dpp.status==="Bản nháp");
      return <>
        {ws.requests.some((r)=>r.demo)||ws.products.some((p)=>p.demo) ? <p className="mb-5 rounded-md border border-border bg-muted/40 px-4 py-2 text-sm text-muted-foreground">Có dữ liệu minh họa được đánh dấu. Các chỉ số bên dưới được tính từ dữ liệu trên thiết bị này, chưa phải số liệu kinh doanh thực tế.</p> : null}
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="surface-card p-6">
            <div className="flex items-center gap-3">
              <ClipboardList className="size-6 text-primary" aria-hidden />
              <h2 className="text-xl font-semibold">1. Quản lý & phản hồi truy xuất</h2>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Tiếp nhận yêu cầu buyer, theo PO/LOT, giao việc cho các bên, kiểm tra hồ sơ trước khi phản hồi.</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-border py-4">
              <div><dt className="text-sm text-muted-foreground">Yêu cầu đang xử lý</dt><dd className="mt-1 text-3xl font-semibold">{active.length}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Đang quá hạn</dt><dd className={`mt-1 text-3xl font-semibold ${late.length?"text-destructive":""}`}>{late.length}</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild><Link to="/yeu-cau">Xem yêu cầu <ArrowRight className="size-4" /></Link></Button>
              <Button asChild variant="outline"><Link to="/yeu-cau/moi">Tạo yêu cầu</Link></Button>
            </div>
          </section>
          <section className="surface-card p-6">
            <div className="flex items-center gap-3">
              <QrCode className="size-6 text-primary" aria-hidden />
              <h2 className="text-xl font-semibold">2. Tạo & quản lý DPP</h2>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Khai báo sản phẩm và thành phần, liên kết chứng từ đủ điều kiện, quản lý phiên bản, QR và dữ liệu được phép chia sẻ.</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-border py-4">
              <div><dt className="text-sm text-muted-foreground">Sản phẩm đã nhập</dt><dd className="mt-1 text-3xl font-semibold">{ws.products.length}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Bản DPP còn nháp</dt><dd className="mt-1 text-3xl font-semibold">{draftDpp.length}</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild><Link to="/dpp">Xem DPP <ArrowRight className="size-4" /></Link></Button>
              <Button asChild variant="outline"><Link to="/san-pham/moi">Thêm sản phẩm</Link></Button>
            </div>
          </section>
        </div>
        <section className="mt-6 surface-card overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5">
            <div><h2 className="text-lg font-semibold">Việc cần xử lý trước</h2><p className="mt-1 text-sm text-muted-foreground">Ưu tiên hạn phản hồi buyer và bằng chứng chưa đủ để xác nhận.</p></div>
            {late.length>0&&<span className="flex items-center gap-1 text-sm text-destructive"><AlertTriangle className="size-4" />Có {late.length} yêu cầu quá hạn</span>}
          </div>
          {active.length===0&&needProof.length===0 ? <p className="p-6 text-sm text-muted-foreground">Không có yêu cầu hoặc bằng chứng đang chờ xử lý trên thiết bị này.</p> :
          <div className="divide-y divide-border">
            {active.slice(0,5).map((r)=><div key={r.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <Link to="/yeu-cau/$id" params={{id:r.id}} className="font-semibold text-primary hover:underline">{r.id} · {r.buyer}</Link>
                <p className="mt-1 text-sm text-muted-foreground">{r.po} / {r.lots.join(", ")} · Hạn: {fmtDateTime(r.deadline)}</p>
              </div><RequestPill status={requestStatus(r)} overdue={isOverdue(r)} />
            </div>)}
            {needProof.slice(0,4).map((e)=><div key={e.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div><Link to="/doi-chieu/$id" params={{id:e.id}} className="font-semibold text-primary hover:underline">{e.standard} · {e.lot}</Link>
                <p className="mt-1 text-sm text-muted-foreground">Kiểm tra phương pháp thử, báo cáo và tiêu chí buyer trước khi kết luận.</p></div>
              <EvidencePill status={evidenceStatus(e)} />
            </div>)}
          </div>}
        </section>
        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          <Link to="/cong-nha-cung-cap" className="text-primary underline underline-offset-4">Cổng nhà cung cấp</Link>
          <Link to="/kho-du-lieu" className="text-primary underline underline-offset-4">Kho dữ liệu dùng chung</Link>
          <Link to="/doi-chieu" className="text-primary underline underline-offset-4">Đối chiếu ISO 105-C06</Link>
        </div>
      </>;
    }}</WorkspaceGate>
  </AppShell>;
}
