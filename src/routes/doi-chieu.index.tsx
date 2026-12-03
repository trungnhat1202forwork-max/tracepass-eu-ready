import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { EvidencePill } from "@/components/tracepass/Pill";
import { evidenceStatus } from "@/lib/tracepass/workspace";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/doi-chieu/")({
  head: () => ({ meta: [{ title: "Đối chiếu chứng từ dệt may | TRACEPASS" }] }),
  component: EvidenceList,
});

function EvidenceList() {
  return (
    <AppShell>
      <PageHeader title="Đối chiếu bằng chứng" description="Đối chiếu báo cáo thử và yêu cầu riêng của buyer; không tự chứng nhận tuân thủ EU." />
      <LocalStorageNote />
      <WorkspaceGate>
        {(ws) => (
          <div className="surface-card overflow-x-auto">
            {ws.evidence.length === 0 ? (
              <div className="p-7">
                <h2 className="font-semibold">Chưa có bằng chứng</h2>
                <p className="mt-2 text-sm text-muted-foreground">Thêm bằng chứng từ một yêu cầu truy xuất để kiểm tra theo sản phẩm và lô.</p>
                <Button asChild variant="outline" className="mt-4"><Link to="/yeu-cau">Xem yêu cầu truy xuất</Link></Button>
              </div>
            ) : (
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-muted/50 text-left"><tr>
                  <th className="p-4">Tiêu chuẩn / loại</th><th className="p-4">SKU · LOT</th><th className="p-4">Báo cáo</th><th className="p-4">Kết quả đối chiếu</th><th className="p-4">Thao tác</th>
                </tr></thead>
                <tbody>{ws.evidence.map((e) => (
                  <tr key={e.id} className="border-t border-border">
                    <td className="p-4"><strong>{e.standard}</strong><span className="block text-xs text-muted-foreground">{e.standardKind}</span>{e.demo && <span className="block text-xs text-muted-foreground">Dữ liệu minh họa</span>}</td>
                    <td className="p-4">{e.sku} · {e.lot}</td>
                    <td className="p-4">{e.reportId || "Chưa có số báo cáo"}</td>
                    <td className="p-4"><EvidencePill status={evidenceStatus(e)} /></td>
                    <td className="p-4"><Button asChild variant="outline" size="sm"><Link to="/doi-chieu/$id" params={{ id: e.id }}>Mở hồ sơ</Link></Button></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        )}
      </WorkspaceGate>
    </AppShell>
  );
}
