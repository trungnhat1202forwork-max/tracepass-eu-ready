import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, QrCode } from "lucide-react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dpp/")({
  head: () => ({ meta: [{ title: "Tạo và quản lý DPP | TRACEPASS" }] }),
  component: DppList,
});

function DppList() {
  return <AppShell>
    <PageHeader title="Tạo và quản lý DPP" description="Hộ chiếu số sản phẩm, phiên bản, bằng chứng và phạm vi hiển thị. Chuẩn bị theo khung ESPR; chưa được chứng nhận đáp ứng yêu cầu DPP dệt may EU." action={
      <Button asChild><Link to="/san-pham/moi"><Plus className="size-4" />Tạo sản phẩm</Link></Button>
    } />
    <LocalStorageNote />
    <WorkspaceGate>{(ws) => ws.products.length === 0
      ? <div className="surface-card p-8"><h2 className="font-semibold">Chưa có sản phẩm để tạo DPP</h2><Button asChild className="mt-4"><Link to="/san-pham/moi">Thêm sản phẩm</Link></Button></div>
      : <div className="surface-card overflow-x-auto"><table className="w-full min-w-[700px] text-sm">
          <thead className="bg-muted/50 text-left"><tr><th className="p-4">Sản phẩm</th><th className="p-4">Phiên bản</th><th className="p-4">Trạng thái</th><th className="p-4">Bằng chứng có liên kết</th><th className="p-4">Thao tác</th></tr></thead>
          <tbody>{ws.products.map((p)=><tr key={p.id} className="border-t border-border">
            <td className="p-4"><div className="font-semibold">{p.name}</div><div className="text-xs text-muted-foreground">{p.sku} {p.demo?"· Dữ liệu minh họa":""}</div></td>
            <td className="p-4">v{p.dpp.version}</td><td className="p-4">{p.dpp.status}</td>
            <td className="p-4">{ws.evidence.filter((e)=>e.productId===p.id).length}</td>
            <td className="p-4"><div className="flex gap-2">
              <Button size="sm" variant="outline" asChild><Link to="/dpp/san-pham/$id" params={{id:p.id}}>Chỉnh sửa</Link></Button>
              <Button size="sm" variant="ghost" asChild><a href={`/dpp/qr?product=${encodeURIComponent(p.id)}`}><QrCode className="size-4" /> QR</a></Button>
            </div></td>
          </tr>)}</tbody>
        </table></div>
    }</WorkspaceGate>
  </AppShell>;
}
