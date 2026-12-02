import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { DemoTag, RequestPill, fmtDateTime } from "@/components/tracepass/Pill";
import { Button } from "@/components/ui/button";
import { isOverdue, requestStatus } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/yeu-cau/")({
  head: () => ({
    meta: [
      { title: "Yêu cầu truy xuất theo PO/LOT | TRACEPASS" },
      { name: "description", content: "Nhận, phân công và phản hồi yêu cầu truy xuất của buyer theo PO/LOT." },
      { property: "og:title", content: "Yêu cầu truy xuất theo PO/LOT | TRACEPASS" },
      { property: "og:description", content: "Quản lý và phản hồi yêu cầu truy xuất của buyer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RequestList,
});

function RequestList() {
  return (
    <AppShell>
      <PageHeader
        title="Yêu cầu truy xuất"
        description="Lệnh truy xuất từ buyer theo PO/LOT: checklist chứng từ, người phụ trách, xác nhận và hồ sơ phản hồi."
        action={
          <Button asChild size="lg" className="h-11">
            <Link to="/yeu-cau/moi">
              <Plus className="size-4" /> Tạo yêu cầu
            </Link>
          </Button>
        }
      />
      <LocalStorageNote />
      <WorkspaceGate>
        {(ws) =>
          ws.requests.length === 0 ? (
            <div className="surface-card p-10 text-center">
              <p className="text-[16px] font-semibold">Chưa có yêu cầu truy xuất nào</p>
              <p className="mt-1 text-[14px] text-muted-foreground">Tạo yêu cầu khi nhận lệnh từ buyer theo PO/LOT.</p>
              <Button asChild className="mt-4">
                <Link to="/yeu-cau/moi">Tạo yêu cầu đầu tiên</Link>
              </Button>
            </div>
          ) : (
            <div className="surface-card overflow-x-auto">
              <table className="w-full min-w-[760px] text-[14px]">
                <thead className="bg-muted/60 text-left text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Mã / Buyer</th>
                    <th className="px-4 py-3 font-semibold">PO · LOT</th>
                    <th className="px-4 py-3 font-semibold">Hạn phản hồi</th>
                    <th className="px-4 py-3 font-semibold">Checklist</th>
                    <th className="px-4 py-3 font-semibold">Phụ trách</th>
                    <th className="px-5 py-3 font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {[...ws.requests].reverse().map((r) => {
                    const done = r.checklist.filter((c) => c.status === "Đã kiểm tra").length;
                    return (
                      <tr key={r.id} className="border-t border-border hover:bg-muted/40">
                        <td className="px-5 py-3">
                          <Link to="/yeu-cau/$id" params={{ id: r.id }} className="font-semibold text-primary hover:underline">
                            {r.id}
                          </Link>
                          <span className="block text-[13px] text-muted-foreground">{r.buyer}</span>
                          {r.demo ? <DemoTag /> : null}
                        </td>
                        <td className="px-4 py-3">{r.po} · {r.lots.join(", ")}</td>
                        <td className="px-4 py-3">
                          {fmtDateTime(r.deadline)}
                          <span className="block text-[12.5px] text-muted-foreground">{r.deadlineSource}</span>
                        </td>
                        <td className="px-4 py-3">{done}/{r.checklist.length} đã kiểm tra</td>
                        <td className="px-4 py-3">{r.assignee || "—"}</td>
                        <td className="px-5 py-3">
                          <RequestPill status={requestStatus(r)} overdue={isOverdue(r)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        }
      </WorkspaceGate>
    </AppShell>
  );
}
