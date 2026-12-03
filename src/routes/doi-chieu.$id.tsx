import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { AiContextLink } from "@/components/tracepass/AiContextLink";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { EvidencePill } from "@/components/tracepass/Pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { assessIso105C06 } from "@/lib/tracepass/iso105c06";
import { getEvidenceFile, saveEvidenceFile } from "@/lib/tracepass/evidence-files";
import { evidenceStatus, mutate, type Evidence } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/doi-chieu/$id")({
  head: () => ({
    meta: [
      { title: "Đối chiếu bằng chứng ISO 105-C06 | TRACEPASS" },
      { name: "description", content: "Đối chiếu báo cáo thử độ bền màu khi giặt với ngưỡng do buyer cung cấp." },
    ],
  }),
  component: Page,
});

const fields: [keyof Evidence, string][] = [
  ["sku", "SKU"],
  ["lot", "LOT"],
  ["sampleCode", "Mã mẫu thử"],
  ["method", "Phương pháp thử (ví dụ A1S)"],
  ["lab", "Phòng thử nghiệm"],
  ["reportId", "Report ID"],
  ["reportVersion", "Phiên bản báo cáo"],
  ["testDate", "Ngày thử nghiệm"],
  ["conditions", "Điều kiện thử ghi trên báo cáo"],
  ["result", "Kết quả hai chỉ tiêu"],
  ["buyerCriteria", "Ngưỡng chấp nhận của buyer"],
  ["confirmedBy", "Nhân sự QA xác nhận"],
];

function Page() {
  const { id } = Route.useParams();
  return (
    <AppShell>
      <LocalStorageNote />
      <WorkspaceGate>
        {(ws) => {
          const evidence = ws.evidence.find((x) => x.id === id);
          return evidence ? <EvidenceEditor e={evidence} requestId={ws.requests.find((r) => r.checklist.some((c) => c.evidenceId === id))?.id} /> :
            <div className="surface-card p-6">Không tìm thấy bằng chứng. <Link to="/yeu-cau" className="text-primary hover:underline">Trở về yêu cầu truy xuất</Link></div>;
        }}
      </WorkspaceGate>
    </AppShell>
  );
}

function EvidenceEditor({ e, requestId }: { e: Evidence; requestId: string | undefined }) {
  const [busy, setBusy] = useState(false);
  const assessment = assessIso105C06(e.result, e.buyerCriteria);
  const status = evidenceStatus(e);

  function set(patch: Partial<Evidence>) {
    const criticalKeys = ["lot", "sku", "sampleCode", "method", "lab", "reportId", "reportVersion", "testDate", "conditions", "result", "buyerCriteria"];
    const criticalChanged = Object.keys(patch).some((k) => criticalKeys.includes(k));
    const ownerChanged = "ownerOrg" in patch || "shareScope" in patch;
    const update: Partial<Evidence> = criticalChanged
      ? { ...patch, attachmentVerified: false, confirmedBy: "", confirmedAt: "", ...(ownerChanged ? { ownerGrant: false } : {}) }
      : ownerChanged ? { ...patch, ownerGrant: false } : patch;
    mutate((ws) => ({
      ...ws,
      evidence: ws.evidence.map((x) => x.id === e.id ? {
        ...x,
        ...update,
        confirmedAt: patch.confirmedBy ? new Date().toISOString() : criticalChanged ? "" : x.confirmedAt,
      } : x),
    }));
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      await saveEvidenceFile(e.id, file);
      set({ attachmentName: file.name, attachmentSaved: true, attachmentVerified: false, confirmedBy: "", confirmedAt: "" });
      toast.success("Đã lưu tệp trên thiết bị. QA cần xác nhận lại.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không lưu được tệp thử nghiệm.");
    } finally {
      setBusy(false);
    }
  }

  async function viewFile() {
    try {
      const file = await getEvidenceFile(e.id);
      if (!file) {
        toast.error("Không tìm thấy tệp trên trình duyệt này. Hãy tải lên lại.");
        return;
      }
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = e.attachmentName || "lab-report.pdf";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      toast.error("Không đọc được tệp đã lưu trên thiết bị.");
    }
  }

  return (
    <>
      <PageHeader title={"Đối chiếu · " + e.standard}
        description={e.standardKind + " — thử nghiệm độ bền màu khi giặt, không phải chứng nhận “đạt ISO” hoặc phê duyệt EU."}
        action={<EvidencePill status={status} />} />
      {requestId ? <div className="mb-4">
        <Button asChild variant="outline" size="sm"><Link to="/yeu-cau/$id" params={{ id: requestId }}>← Trở lại yêu cầu {requestId}</Link></Button>
      </div> : null}
      <div className="mb-4"><AiContextLink focus="iso" referenceId={e.id} label="Hỏi AI về ISO, ngưỡng Buyer và QA"/></div>
      <section className="surface-card max-w-5xl p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-bold tracking-wide text-primary uppercase">Phương pháp kiểm nghiệm dệt may · 01</p>
            <h2 className="mt-1 text-[20px] font-semibold">ISO 105-C06:2010 — Độ bền màu khi giặt</h2>
          </div>
          {e.demo ? <span className="rounded-full border border-border px-3 py-1 text-[12px] text-muted-foreground">Dữ liệu minh họa</span> : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(([k, label]) => (
            <label key={k} className="space-y-1 text-[13.5px] font-medium">
              {label}
              <Input className="h-10" key={e.id + "-" + k} defaultValue={String(e[k] ?? "")}
                onBlur={(event) => event.target.value !== String(e[k] ?? "") && set({ [k]: event.target.value } as Partial<Evidence>)} />
            </label>
          ))}
        </div>
        <div className="mt-4 grid gap-3 rounded-lg border border-border bg-muted/30 p-4 sm:grid-cols-2">
          <div>
            <label htmlFor="evidence-file" className="text-[13.5px] font-semibold">Tải báo cáo thử nghiệm PDF/ảnh</label>
            <Input id="evidence-file" type="file" accept=".pdf,.png,.jpg,.jpeg" disabled={busy} className="mt-2 h-10"
              onChange={(event) => void upload(event.target.files?.[0])} />
            <p className="mt-1 text-[12px] text-muted-foreground">Lưu cục bộ IndexedDB · tối đa 15 MB · chưa tải lên máy chủ.</p>
          </div>
          <div className="flex flex-col items-start justify-center gap-2">
            <span className="text-[13px] text-muted-foreground">{e.attachmentSaved ? "Đã lưu: " + e.attachmentName : "Chưa có tệp PDF/ảnh được lưu"}</span>
            <Button variant="outline" size="sm" disabled={!e.attachmentSaved || busy} onClick={() => void viewFile()}>
              Tải lại báo cáo đã lưu
            </Button>
          </div>
        </div>
        <div className="mt-4 grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-2">
          <label className="text-[13.5px] font-medium">Đơn vị sở hữu báo cáo
            <Input className="mt-1" defaultValue={e.ownerOrg} key={e.id + "-owner-" + e.ownerOrg}
              onBlur={(event) => event.target.value !== e.ownerOrg && set({ ownerOrg: event.target.value })} />
          </label>
          <label className="text-[13.5px] font-medium">Phạm vi chia sẻ được chủ dữ liệu cho phép
            <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3"
              value={e.shareScope}
              onChange={(event) => set({ shareScope: event.target.value as Evidence["shareScope"] })}>
              <option value="noi-bo">Nội bộ doanh nghiệp</option>
              <option value="yeu-cau">Giữa các yêu cầu thuộc doanh nghiệp</option>
              <option value="lien-doanh-nghiep">Liên doanh nghiệp (cần xác nhận quyền)</option>
            </select>
          </label>
          <p className="sm:col-span-2 text-[12.5px] text-muted-foreground">
            Quyền chia sẻ và QA ở bản thử nghiệm là thao tác tự khai báo trên thiết bị, chưa phải xác thực tài khoản Supplier/QA.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-6">
          <label className="flex items-start gap-2 text-[13.5px]">
            <input className="mt-1 size-4 accent-primary" type="checkbox" checked={e.attachmentVerified}
              disabled={!e.attachmentSaved || assessment.status === "thiếu dữ liệu" || assessment.status === "cần xem lại"}
              onChange={(ev) => set({ attachmentVerified: ev.target.checked })} />
            <span>QA đã kiểm tra báo cáo gốc: khớp mã mẫu, LOT, phương pháp và kết quả nhập.</span>
          </label>
          <label className="flex items-start gap-2 text-[13.5px]">
            <input className="mt-1 size-4 accent-primary" type="checkbox" checked={e.ownerGrant}
              disabled={!e.ownerOrg.trim()} onChange={(ev) => set({ ownerGrant: ev.target.checked })} />
            <span>Chủ dữ liệu ({e.ownerOrg}) đã cấp phép chia sẻ đúng phạm vi sản phẩm/LOT.</span>
          </label>
        </div>
      </section>

      <section className="surface-card mt-5 max-w-5xl p-6">
        <h2 className="text-[20px] font-semibold">Kết quả đối chiếu với tiêu chí của buyer</h2>
        <p className="mt-2 text-[13.5px] text-muted-foreground">
          Định dạng nhập hỗ trợ: <strong>Thay đổi màu: 4; Dây màu cotton: 4-5</strong> và
          <strong> Thay đổi màu ≥ 4; Dây màu cotton ≥ 3-4</strong>. Ngưỡng là điều kiện buyer đặt, không phải ngưỡng chung của ISO.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-[14px]">
            <thead className="bg-muted/60 text-left text-muted-foreground"><tr>
              <th className="px-4 py-2">Chỉ tiêu</th><th className="px-4 py-2">Kết quả báo cáo</th>
              <th className="px-4 py-2">Ngưỡng buyer</th><th className="px-4 py-2">Đối chiếu</th>
            </tr></thead>
            <tbody>
              {assessment.metrics.map((m) => <tr key={m.label} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{m.label}</td>
                <td className="px-4 py-3">{m.actual}</td>
                <td className="px-4 py-3">≥ {m.minimum}</td>
                <td className={"px-4 py-3 font-medium " + (m.meets ? "text-emerald" : "text-destructive")}>{m.meets ? "Đạt ngưỡng buyer" : "Dưới ngưỡng"}</td>
              </tr>)}
              {!assessment.metrics.length ? <tr><td colSpan={4} className="px-4 py-6 text-muted-foreground">Cần nhập đủ hai chỉ tiêu và tiêu chí buyer để đối chiếu.</td></tr> : null}
            </tbody>
          </table>
        </div>
        <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4 text-[13.5px]">
          <p className="font-semibold">{assessment.status === "đạt tiêu chí buyer" ? "Kết quả tính toán: đạt tiêu chí buyer" :
            assessment.status === "không đạt tiêu chí buyer" ? "Kết quả tính toán: có chỉ tiêu dưới ngưỡng" : "Chưa đủ dữ liệu để kết luận"}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
            {assessment.reasons.map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
          <p className="mt-2 text-muted-foreground">Trạng thái bằng chứng cuối cùng: <strong>{status}</strong>. QA xác minh thủ công; hệ thống không thể tự xác thực tính chân thật của bản PDF.</p>
        </div>
        <p className="mt-4 text-[13.5px] text-muted-foreground">
          ISO 105-C06 là phương pháp kiểm nghiệm độ bền màu khi giặt. ISO 6330 là quy trình giặt/làm khô; ISO 9001/14001 là tiêu chuẩn quản lý; GRS/GOTS là chương trình chứng nhận riêng.
          ESPR (EU) 2024/1781 là khung pháp lý, yêu cầu DPP dệt may cụ thể phụ thuộc văn bản chuyên ngành.{" "}
          <a href="https://www.iso.org/standard/51276.html" target="_blank" rel="noreferrer" className="font-medium text-primary underline">Xem ISO 105-C06:2010</a>.
        </p>
      </section>
    </>
  );
}
