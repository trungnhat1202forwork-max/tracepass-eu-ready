import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkPoLot, mutate, type Workspace } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/yeu-cau/moi")({
  head: () => ({
    meta: [
      { title: "Tạo yêu cầu truy xuất | TRACEPASS" },
      { name: "description", content: "Ghi nhận lệnh truy xuất từ buyer theo PO/LOT và hạn phản hồi theo hợp đồng." },
      { property: "og:title", content: "Tạo yêu cầu truy xuất | TRACEPASS" },
      { property: "og:description", content: "Ghi nhận lệnh truy xuất từ buyer theo PO/LOT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <AppShell>
      <PageHeader title="Tạo yêu cầu truy xuất" description="Hạn phản hồi do buyer/hợp đồng cấu hình." />
      <LocalStorageNote />
      <WorkspaceGate>{(ws) => <Form ws={ws} />}</WorkspaceGate>
    </AppShell>
  ),
});

function Form({ ws }: { ws: Workspace }) {
  const navigate = useNavigate();
  const [f, setF] = useState({ buyer: "", po: "", lots: "", productId: ws.products[0]?.id ?? "", deadline: "", deadlineSource: "Theo hợp đồng với buyer", assignee: "" });
  const lots = f.lots.split(",").map((s) => s.trim()).filter(Boolean);
  const issues = checkPoLot({ id: "", po: f.po, lots }, ws.requests);
  const blocking = issues.some((i) => i.level === "lỗi") || !f.buyer.trim() || !f.deadline || !f.productId;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="surface-card max-w-3xl space-y-5 p-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (blocking) return;
        const id = `TR-${String(ws.requests.length + 1).padStart(4, "0")}-${Date.now().toString(36).slice(-3)}`;
        const now = new Date().toISOString();
        mutate((w) => ({
          ...w,
          requests: [...w.requests, {
            id, buyer: f.buyer, buyerOrg: f.buyer, po: f.po, lots, productId: f.productId, deadline: f.deadline,
            deadlineSource: f.deadlineSource, template: "Mẫu phản hồi của buyer", assignee: f.assignee,
            checklist: [
              { id: "c1", label: "Báo cáo thử độ bền màu khi giặt (ISO 105-C06)", kind: "Chứng từ", owner: "QA", supplierTask: "", status: "Chưa có" },
              { id: "c2", label: "Phiếu xuất kho vải theo LOT", kind: "Dữ liệu nguồn", owner: "Kho", supplierTask: "", status: "Chưa có" },
              { id: "c3", label: "Khai báo nguồn sợi", kind: "Chứng từ", owner: "Mua hàng", supplierTask: "", status: "Chưa có" },
            ],
            confirmedBy: "", confirmedAt: "", exportedAt: "", createdAt: now,
            history: [{ at: now, actor: f.assignee || "Người tạo", action: "Tạo yêu cầu" }],
          }],
        }));
        void navigate({ to: "/yeu-cau/$id", params: { id } });
      }}
    >
      {([["buyer", "Buyer"], ["po", "Mã PO"], ["lots", "Mã LOT (phân tách bằng dấu phẩy)"], ["assignee", "Người phụ trách"], ["deadlineSource", "Nguồn hạn phản hồi"]] as const).map(([k, l]) => (
        <div key={k} className="space-y-2"><Label htmlFor={k}>{l}</Label><Input id={k} value={f[k]} onChange={set(k)} className="h-11" /></div>
      ))}
      <div className="space-y-2"><Label htmlFor="deadline">Hạn phản hồi</Label><Input id="deadline" type="datetime-local" value={f.deadline} onChange={set("deadline")} className="h-11" /></div>
      <div className="space-y-2">
        <Label htmlFor="product">Sản phẩm</Label>
        <select id="product" value={f.productId} onChange={set("productId")} className="h-11 w-full rounded-md border border-input bg-background px-3">
          {ws.products.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.sku}</option>)}
        </select>
      </div>
      {issues.length ? (
        <ul className="space-y-1 text-[14px]">
          {issues.map((i) => <li key={i.message} className={i.level === "lỗi" ? "text-destructive" : "text-amber"}>{i.level === "lỗi" ? "Lỗi" : "Cảnh báo"}: {i.message}</li>)}
        </ul>
      ) : null}
      <Button type="submit" size="lg" disabled={blocking}>Tạo yêu cầu</Button>
    </form>
  );
}
