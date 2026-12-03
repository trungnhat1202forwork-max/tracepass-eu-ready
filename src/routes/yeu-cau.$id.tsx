import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { AiContextLink } from "@/components/tracepass/AiContextLink";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { RequestPill, EvidencePill, fmtDateTime } from "@/components/tracepass/Pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getEvidenceFile, saveEvidenceFile } from "@/lib/tracepass/evidence-files";
import { checkPoLot, downloadFile, evidenceStatus, isOverdue, mutate, newId, requestStatus, requestConfirmationIssues, reuseLevelForRequest, type ChecklistItem, type Evidence, type TraceRequest, type Workspace } from "@/lib/tracepass/workspace";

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
  const navigate = useNavigate();
  const [confirmer, setConfirmer] = useState("");
  const [newEvidenceLot, setNewEvidenceLot] = useState(r.lots[0] ?? "");
  const [savingItem, setSavingItem] = useState("");
  const status = requestStatus(r);
  const issues = checkPoLot(r, ws.requests);
  const update = (patch: Partial<TraceRequest>, action: string) =>
    mutate((w) => ({ ...w, requests: w.requests.map((x) => x.id === r.id ? { ...x, ...patch, history: [...x.history, { at: new Date().toISOString(), actor: patch.confirmedBy || r.assignee || "Người dùng", action }] } : x) }));
  const setItem = (cid: string, p: Partial<ChecklistItem>, action: string) =>
    update({ checklist: r.checklist.map((c) => (c.id === cid ? { ...c, ...p } : c)) }, action);
  const evidence = ws.evidence.filter((e) => e.productId === r.productId);
  const linkedIso = r.checklist.filter((c) => /ISO\s*105\s*[-–]\s*C06/i.test(c.label));
  const isoIssues = linkedIso.flatMap((c) => {
    const ev = ws.evidence.find((x) => x.id === c.evidenceId);
    if (!ev) return [c.label + ": chưa gắn báo cáo ISO 105-C06."];
    const check = reuseLevelForRequest(ev, r, ws.org);
    if (!check.allowed) return [c.label + ": " + check.reasons.join(" ")];
    return evidenceStatus(ev) === "Đã đối chiếu với tiêu chí của buyer" ? [] :
      [c.label + ": chưa được QA xác minh và đối chiếu đạt ngưỡng buyer."];
  });
  const confirmationIssues = requestConfirmationIssues(r, ws);
  const canConfirm = status === "Chờ xác nhận" && confirmationIssues.length === 0;

  async function uploadChecklistDocument(c: ChecklistItem, file: File | undefined) {
    if (!file || r.confirmedBy) return;
    setSavingItem(c.id);
    try {
      await saveEvidenceFile("req-" + r.id + "-" + c.id, file);
      setItem(c.id, { documentName: file.name, documentSaved: true, status: "Đã nhận" }, "Lưu chứng từ cho " + c.label);
      toast.success("Đã lưu chứng từ trong trình duyệt để QA kiểm tra.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không lưu được chứng từ.");
    } finally {
      setSavingItem("");
    }
  }

  async function downloadChecklistDocument(c: ChecklistItem) {
    try {
      const blob = await getEvidenceFile("req-" + r.id + "-" + c.id);
      if (!blob) throw new Error("Tệp không còn trên trình duyệt này; vui lòng tải lại.");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = c.documentName || "chung-tu.pdf";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không đọc được chứng từ.");
    }
  }
  function createIsoEvidence() {
    const lot = r.lots.includes(newEvidenceLot) ? newEvidenceLot : r.lots[0];
    const iso = linkedIso[0];
    const product = ws.products.find((x) => x.id === r.productId);
    if (!lot || !iso || !product || r.confirmedBy) return;
    const id = newId("ev-c06");
    const evidence: Evidence = {
      id,
      productId: product.id, sku: product.sku, lot,
      standard: "ISO 105-C06:2010", standardKind: "Phương pháp thử",
      sampleCode: "", method: "", lab: "", reportId: "", reportVersion: "",
      testDate: "", result: "", conditions: "", buyerCriteria: "",
      attachmentName: "", attachmentSaved: false, attachmentVerified: false,
      confirmedBy: "", confirmedAt: "", ownerOrg: ws.org,
      shareScope: "noi-bo", ownerGrant: false, allowedLots: [lot],
    };
    mutate((w) => ({
      ...w,
      evidence: [...w.evidence, evidence],
      requests: w.requests.map((item) => item.id === r.id ? {
        ...item,
        checklist: item.checklist.map((c) => c.id === iso.id ? { ...c, evidenceId: id, status: "Chưa có" } : c),
        history: [...item.history, { at: new Date().toISOString(), actor: r.assignee || "Người tạo", action: "Tạo bộ hồ sơ ISO 105-C06 cho LOT " + lot }],
      } : item),
    }));
    void navigate({ to: "/doi-chieu/$id", params: { id } });
  }

  const exportResponse = () => {
    const payload = { request: r.id, buyer: r.buyer, po: r.po, lots: r.lots, confirmedBy: r.confirmedBy, confirmedAt: r.confirmedAt,
      items: r.checklist.map((c) => { const e = ws.evidence.find((x) => x.id === c.evidenceId); return { ...c, evidence: e ? { standard: e.standard, reportId: e.reportId, lab: e.lab, result: e.result, status: evidenceStatus(e) } : null }; }),
      note: "Hồ sơ phản hồi do TRACEPASS tổng hợp; không phải chứng nhận tuân thủ." };
    downloadFile(`${r.id}-phan-hoi.json`, JSON.stringify(payload, null, 2), "application/json");
    update({ exportedAt: new Date().toISOString() }, "Xuất hồ sơ phản hồi (JSON)");
  };
  const exportCsv = () => {
    const rows = [
      ["Yêu cầu", "Buyer", "PO", "LOT", "Hạng mục", "Phụ trách", "Trạng thái", "Report ID", "ISO / Tiêu chuẩn", "Kết quả", "Xác minh QA"],
      ...r.checklist.map((c) => {
        const ev = ws.evidence.find((e) => e.id === c.evidenceId);
        return [r.id, r.buyer, r.po, r.lots.join("; "), c.label, c.owner, c.status,
          ev?.reportId ?? "", ev?.standard ?? "", ev?.result ?? "", ev ? evidenceStatus(ev) : "Chưa có bằng chứng"];
      }),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    downloadFile(r.id + "-phan-hoi.csv", csv, "text/csv;charset=utf-8");
    update({ exportedAt: new Date().toISOString() }, "Xuất hồ sơ phản hồi CSV cho buyer");
  };
  return (
    <>
      <PageHeader title={`${r.id} · ${r.buyer}`} description={`PO ${r.po} · LOT ${r.lots.join(", ")} · Hạn ${fmtDateTime(r.deadline)} (${r.deadlineSource})`} action={<RequestPill status={status} overdue={isOverdue(r)} />} />
      <div className="mb-5"><AiContextLink focus="request" referenceId={r.id} label="Hỏi AI về yêu cầu & chứng từ này"/></div>
      {issues.length ? <ul className="mb-5 space-y-1 text-[14px]">{issues.map((i) => <li key={i.message} className={i.level === "lỗi" ? "text-destructive" : "text-amber"}>{i.message}</li>)}</ul> : null}
      {isoIssues.length ? <div role="alert" className="mb-5 rounded-lg border border-amber/30 bg-amber-soft p-4 text-[13.5px]">
        <p className="font-semibold text-amber">Cần đối chiếu trước khi QA xác nhận</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">{isoIssues.map((i) => <li key={i}>{i}</li>)}</ul>
      </div> : null}
      {linkedIso.length > 0 && !r.confirmedBy ? (
        <section className="surface-card mb-5 flex flex-wrap items-end gap-3 p-4" aria-label="Tạo báo cáo thử nghiệm theo LOT">
          <div className="min-w-[170px]">
            <label htmlFor="new-iso-lot" className="text-[13px] font-semibold">LOT cần tạo bằng chứng ISO</label>
            <select id="new-iso-lot" value={r.lots.includes(newEvidenceLot) ? newEvidenceLot : (r.lots[0] ?? "")}
              onChange={(e) => setNewEvidenceLot(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3">
              {r.lots.map((lot) => <option key={lot} value={lot}>{lot}</option>)}
            </select>
          </div>
          <Button variant="outline" onClick={createIsoEvidence}>Tạo hồ sơ ISO 105-C06 cho LOT</Button>
          <p className="max-w-lg text-[12.5px] text-muted-foreground">
            Tạo hồ sơ chưa có kết quả; cần tải bản báo cáo thật, nhập ngưỡng buyer và xác minh QA.
            Dữ liệu được lưu trên thiết bị hiện tại, không phải lời phản hồi từ supplier qua hệ thống.
          </p>
        </section>
      ) : null}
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
                    <select aria-label="Gắn bằng chứng" value={c.evidenceId ?? ""} disabled={!!r.confirmedBy} onChange={(e) => setItem(c.id, { evidenceId: e.target.value }, `Gắn bằng chứng cho ${c.label}`)} className="h-9 w-full rounded-md border border-input bg-background px-2">
                      <option value="">— Chưa gắn —</option>
                      {evidence.map((e) => { const rc = reuseLevelForRequest(e, r, ws.org); return <option key={e.id} value={e.id} disabled={!rc.allowed}>{e.standard} · {e.lot} · cấp {rc.level}{rc.allowed ? "" : " (không đủ điều kiện)"}</option>; })}
                    </select>
                    {ev ? <div className="mt-1 flex flex-wrap items-center gap-2"><EvidencePill status={evidenceStatus(ev)} /><Link to="/doi-chieu/$id" params={{ id: ev.id }} className="text-[13px] text-primary hover:underline">Đối chiếu</Link></div> : null}
                    {!/ISO\s*105\s*[-–]\s*C06/i.test(c.label) ? (
                      <div className="mt-2 rounded-lg border border-border bg-muted/30 p-2">
                        <label className="block text-[12.5px] font-semibold">
                          Tệp chứng từ theo LOT
                          <Input type="file" accept=".pdf,.png,.jpg,.jpeg" className="mt-1 h-9"
                            disabled={savingItem === c.id || !!r.confirmedBy}
                            onChange={(event) => void uploadChecklistDocument(c, event.target.files?.[0])} />
                        </label>
                        {c.documentSaved ? <div className="mt-1 flex items-center gap-2 text-[12.5px]">
                          <span className="truncate" title={c.documentName}>Đã lưu: {c.documentName}</span>
                          <button type="button" className="shrink-0 font-medium text-primary underline"
                            onClick={() => void downloadChecklistDocument(c)}>Tải lại</button>
                        </div> : <p className="mt-1 text-[12px] text-muted-foreground">Chưa có tệp PDF/ảnh; không thể xác nhận QA.</p>}
                      </div>
                    ) : null}
                    {evidence.map((e) => { const rc = reuseLevelForRequest(e, r, ws.org); return rc.allowed ? null : <p key={e.id} className="mt-1 text-[12.5px] text-muted-foreground">{e.lot}: {rc.reasons.join(" ")}</p>; })}
                  </td>
                  <td className="px-4 py-3">
                    <select aria-label="Trạng thái hạng mục" value={c.status} disabled={!!r.confirmedBy}
                      onChange={(event) => {
                        const next = event.target.value as ChecklistItem["status"];
                        if (next === "Đã kiểm tra" && (/ISO\s*105\s*[-–]\s*C06/i.test(c.label)
                          ? !ev || evidenceStatus(ev) !== "Đã đối chiếu với tiêu chí của buyer" || !reuseLevelForRequest(ev, r, ws.org).allowed
                          : !c.documentSaved)) {
                          toast.error("Cần tải và xác minh chứng từ trước khi đánh dấu đã kiểm tra.");
                          return;
                        }
                        setItem(c.id, { status: next }, `${c.label}: ${next}`);
                      }}
                      className="h-9 rounded-md border border-input bg-background px-2">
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
            <Button disabled={!canConfirm || !confirmer.trim()} onClick={() => update({ confirmedBy: confirmer.trim(), confirmedAt: new Date().toISOString() }, "Xác nhận hồ sơ phản hồi")}>Xác nhận</Button>
            {confirmationIssues.length ? <div role="status" className="max-w-lg text-[13px] text-muted-foreground">
              <p className="font-semibold">Chưa thể xác nhận:</p>
              <ul className="list-disc pl-5">{confirmationIssues.slice(0, 5).map((message) => <li key={message}>{message}</li>)}</ul>
            </div> : null}
          </>
        )}
        <Button variant="outline" disabled={!r.confirmedBy} onClick={exportResponse}>Xuất hồ sơ JSON</Button>
        <Button variant="outline" disabled={!r.confirmedBy} onClick={exportCsv}>Xuất Excel/CSV theo checklist</Button>
      </div>
      <div className="surface-card mt-6 p-6">
        <h2 className="text-[17px] font-semibold">Lịch sử</h2>
        <ul className="mt-3 space-y-1.5 text-[14px]">{[...r.history].reverse().map((h, i) => <li key={i}><span className="text-muted-foreground">{fmtDateTime(h.at)}</span> · {h.actor} — {h.action}</li>)}</ul>
      </div>
    </>
  );
}
