import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/san-pham/")({
  head: () => ({ meta: [{ title: "Sản phẩm dệt may | TRACEPASS" }] }),
  component: ProductList,
});

function ProductList() {
  return <AppShell>
    <PageHeader title="Sản phẩm" description="Danh mục sản phẩm theo dữ liệu đang lưu trên thiết bị này." action={
      <Button asChild><Link to="/san-pham/moi"><Plus className="size-4" />Tạo sản phẩm</Link></Button>
    } />
    <LocalStorageNote />
    <WorkspaceGate>{(ws) =>
      ws.products.length === 0
      ? <div className="surface-card p-7"><h2 className="text-lg font-semibold">Chưa có sản phẩm</h2><p className="mt-2 text-sm text-muted-foreground">Tạo sản phẩm đầu tiên để lập DPP hoặc xử lý yêu cầu truy xuất.</p><Button asChild className="mt-4"><Link to="/san-pham/moi">Tạo sản phẩm</Link></Button></div>
      : <div className="surface-card overflow-x-auto"><table className="w-full min-w-[650px] text-sm">
          <thead className="bg-muted/50 text-left"><tr><th className="p-4">Sản phẩm</th><th className="p-4">SKU</th><th className="p-4">Thị trường</th><th className="p-4">DPP</th><th className="p-4">Thao tác</th></tr></thead>
          <tbody>{ws.products.map((p)=><tr key={p.id} className="border-t border-border">
            <td className="p-4 font-semibold">{p.name}{p.demo&&<span className="ml-2 text-xs font-normal text-muted-foreground">(Minh họa)</span>}</td>
            <td className="p-4">{p.sku}</td><td className="p-4">{p.market} · {p.country}</td>
            <td className="p-4">{p.dpp.status} · v{p.dpp.version}</td>
            <td className="p-4"><Button size="sm" asChild variant="outline"><Link to="/dpp/san-pham/$id" params={{id:p.id}}>Biên tập DPP</Link></Button></td>
          </tr>)}</tbody>
        </table></div>
    }</WorkspaceGate>
  </AppShell>;
}
