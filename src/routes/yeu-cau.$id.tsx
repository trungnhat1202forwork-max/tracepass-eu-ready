import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { RequestPill, EvidencePill, fmtDateTime } from "@/components/tracepass/Pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { checkPoLot, downloadFile, evidenceStatus, isOverdue, mutate, requestStatus, reuseLevelForRequest, type ChecklistItem, type TraceRequest, type Workspace } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/yeu-cau/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Yêu cầu ${params.id} | TRACEPASS` },
      { name: "description", content: "Checklist, đối chiếu PO/LOT, xác nhận và xuất hồ sơ phản hồi cho buyer." },
      { property: "og:title", content: `Yêu cầu ${params.id} | TRACEPASS` },
      { property: "og:description", content: "Chi tiết yêu cầu truy xuất theo PO/LOT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Detail,
});

function Detail() {
  const { id } = Route.useParams();
  return (
    <AppShell>
      <LocalStorageNote />
      <WorkspaceGate>
        {(ws) => {
          const r = ws.requests.find((x) => x.id === id);
          return r ? <Body ws={ws} r={r} /> : (
            <div className="surface-card p-8"><p className="font-semibold">Không tìm thấy yêu cầu {id} trên thiết bị này.</p><Link to="/yeu-cau" className="text-primary hover:underline">Về danh sách</Link></div>
          );
        }}
      </WorkspaceGate>
    </AppShell>
  );
}

function Body({ ws, r }: { ws: Workspace; r: TraceRequest }) {
  const [confirmer, setConfirmer] = useState("");
  const status = requestStatus(r);
  const issues = checkPoLot(r, ws.requests);
  const update = (patch: Partial<TraceRequest>, action: string) =>
    mutate((w) => ({ ...w, requests: w.requests.map((x) => x.id === r.id ? { ...x, ...patch, history: [...x.history, { at: new Date().toISOString(), actor: patch.confirmedBy || r.assignee || "Người dùng", action }] } : x) }));
  const setItem = (cid: string, p: Partial<ChecklistItem>, action: string) =>
    update({ checklist: r.checklist.map((c) => (c.id === cid ? { ...c, ...p } : c)) }, action);
  const evidence = ws.evidence.filter((e) => e.productId === r.productId);
  const exportResponse = () => {
    const payload = { request: r.id, buyer: r.buyer, po: r.po, lots: r.lots, confirmedBy: r.confirmedBy, confirmedAt: r.confirmedAt,
      items: r.checklist.map((c) => { const e = ws.evidence.find((x) => x.id === c.evidenceId); return { ...c, evidence: e ? { standard: e.standard, reportId: e.reportId, lab: e.lab, result: e.result, status: evidenceStatus(e) } : null }; }),
      note: "Hồ sơ phản hồi do TRACEPASS tổng hợp; không phải chứng nhận tuân thủ." };
    downloadFile(`${r.id}-phan-hoi.json`, JSON.stringify(payload, null, 2), "application/json");
    update({ exportedAt: new Date().toISOString() }, "Xuất hồ sơ phản hồi (JSON)");
  };
  return (
    <>
      <PageHeader title={`${r.id} · ${r.buyer}`} description={`PO ${r.po} · LOT ${r.lots.join(", ")} · Hạn ${fmtDateTime(r.deadline)} (${r.deadlineSource})`} action={<RequestPill status={status} overdue={isOverdue(r)} />} />
      {issues.length ? <ul className="mb-5 space-y-1 text-[14px]">{issues.map((i) => <li key={i.message} className={i.level === "lỗi" ? "text-destructive" : "text-amber"}>{i.message}</li>)}</ul> : null}
      <div className="surface-card overflow-x-auto">
        <table className="w-full min-w-[820px] text-[14px]">
          <thead className="bg-muted/60 text-left text-muted-foreground"><tr><th className="px-4 py-3">Hạng mục</th><th className="px-4 py-3">Phụ trách / NCC</th><th className="px-4 py-3">Bằng chứng</th><th className="px-4 py-3">Trạng thái</th></tr></thead>
          <tbody>
            {r.checklist.map((c) => {
              const ev = ws.evidence.find((e) => e.id === c.evidenceId);
              return (
                <tr key={c.id} className="border-t border-border align-top">
                  <td className="px-4 py-3"><span className="font-medium">{c.label}</span><span className="block text-[13px] text-muted-foreground">{c.kind}</span></td>
                  <td className="px-4 py-3">{c.owner}<Input aria-label="Nhiệm vụ nhà cung cấp" placeholder="Nhiệm vụ nhà cung cấp" defaultValue={c.supplierTask} onBlur={(e) => e.target.value !== c.supplierTask && setItem(c.id, { supplierTask: e.target.value }, `Cập nhật nhiệm vụ NCC: ${c.label}`)} className="mt-1 h-9" /></td>
                  <td className="px-4 py-3">
                    <select aria-label="Gắn bằng chứng" value={c.evidenceId ?? ""} disabled={!!r.confirmedBy} onChange={(e) => setItem(c.id, { evidenceId: e.target.value || undefined }, `Gắn bằng chứng cho ${c.label}`)} className="h-9 w-full rounded-md border border-input bg-background px-2">
                      <option value="">— Chưa gắn —</option>
                      {evidence.map((e) => { const rc = reuseLevelForRequest(e, r, ws.org); return <option key={e.id} value={e.id} disabled={!rc.allowed}>{e.standard} · {e.lot} · cấp {rc.level}{rc.allowed ? "" : " (không đủ điều kiện)"}</option>; })}
                    </select>
                    {ev ? <div className="mt-1 flex flex-wrap items-center gap-2"><EvidencePill status={evidenceStatus(ev)} /><Link to="/doi-chieu/$id" params={{ id: ev.id }} className="text-[13px] text-primary hover:underline">Đối chiếu</Link></div> : null}
                    {evidence.map((e) => { const rc = reuseLevelForRequest(e, r, ws.org); return rc.allowed ? null : <p key={e.id} className="mt-1 text-[12.5px] text-muted-foreground">{e.lot}: {rc.reasons.join(" ")}</p>; })}
                  </td>
                  <td className="px-4 py-3">
                    <select aria-label="Trạng thái hạng mục" value={c.status} disabled={!!r.confirmedBy} onChange={(e) => setItem(c.id, { status: e.target.value as ChecklistItem["status"] }, `${c.label}: ${e.target.value}`)} className="h-9 rounded-md border border-input bg-background px-2">
                      {(["Chưa có", "Đã nhận", "Đã kiểm tra"] as const).map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="surface-card mt-6 flex flex-wrap items-end gap-3 p-6">
        {r.confirmedBy ? <p className="text-[14px]">Đã xác nhận bởi <strong>{r.confirmedBy}</strong> lúc {fmtDateTime(r.confirmedAt)}.</p> : (
          <>
            <div><label htmlFor="cf" className="text-[14px] font-medium">Người phụ trách xác nhận</label><Input id="cf" value={confirmer} onChange={(e) => setConfirmer(e.target.value)} className="mt-1 h-10 w-64" /></div>
            <Button disabled={status !== "Chờ xác nhận" || !confirmer.trim() || issues.some((i) => i.level === "lỗi")} onClick={() => update({ confirmedBy: confirmer.trim(), confirmedAt: new Date().toISOString() }, "Xác nhận hồ sơ phản hồi")}>Xác nhận</Button>
            {status !== "Chờ xác nhận" ? <p className="text-[13px] text-muted-foreground">Cần đánh dấu “Đã kiểm tra” cho mọi hạng mục trước khi xác nhận.</p> : null}
          </>
        )}
        <Button variant="outline" disabled={!r.confirmedBy} onClick={exportResponse}>Xuất hồ sơ phản hồi</Button>
      </div>
      <div className="surface-card mt-6 p-6">
        <h2 className="text-[17px] font-semibold">Lịch sử</h2>
        <ul className="mt-3 space-y-1.5 text-[14px]">{[...r.history].reverse().map((h, i) => <li key={i}><span className="text-muted-foreground">{fmtDateTime(h.at)}</span> · {h.actor} — {h.action}</li>)}</ul>
      </div>
    </>
  );
}
