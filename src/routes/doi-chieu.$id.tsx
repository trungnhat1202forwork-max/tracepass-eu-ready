import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { EvidencePill } from "@/components/tracepass/Pill";
import { Input } from "@/components/ui/input";
import { evidenceStatus, mutate, type Evidence } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/doi-chieu/$id")({
  head: () => ({
    meta: [
      { title: "Đối chiếu bằng chứng ISO 105-C06 | TRACEPASS" },
      { name: "description", content: "Đối chiếu báo cáo thử độ bền màu khi giặt với tiêu chí do buyer đặt." },
      { property: "og:title", content: "Đối chiếu bằng chứng | TRACEPASS" },
      { property: "og:description", content: "Đối chiếu báo cáo thử với tiêu chí của buyer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const fields: [keyof Evidence, string][] = [
  ["sku", "SKU"], ["lot", "LOT"], ["sampleCode", "Mã mẫu thử"], ["method", "Phương pháp"], ["lab", "Phòng thử"],
  ["reportId", "Report ID"], ["reportVersion", "Phiên bản báo cáo"], ["testDate", "Ngày thử"], ["result", "Kết quả"],
  ["conditions", "Điều kiện thử"], ["buyerCriteria", "Tiêu chí chấp nhận do buyer đặt"], ["attachmentName", "Tài liệu đính kèm"], ["confirmedBy", "Người xác nhận"],
];

function Page() {
  const { id } = Route.useParams();
  return (
    <AppShell>
      <LocalStorageNote />
      <WorkspaceGate>
        {(ws) => {
          const e = ws.evidence.find((x) => x.id === id);
          if (!e) return <p>Không tìm thấy bằng chứng. <Link to="/yeu-cau" className="text-primary">Về yêu cầu</Link></p>;
          const set = (p: Partial<Evidence>) => mutate((w) => ({ ...w, evidence: w.evidence.map((x) => (x.id === id ? { ...x, ...p, confirmedAt: p.confirmedBy ? new Date().toISOString() : x.confirmedAt } : x)) }));
          return (
            <>
              <PageHeader title={`Đối chiếu bằng chứng · ${e.standard}`} description={`${e.standardKind} — phương pháp thử độ bền màu khi giặt. Không phải chứng nhận “đạt ISO” hay phê duyệt của EU.`} action={<EvidencePill status={evidenceStatus(e)} />} />
              <div className="surface-card grid max-w-4xl gap-4 p-6 sm:grid-cols-2">
                {fields.map(([k, l]) => (
                  <label key={k} className="space-y-1 text-[14px] font-medium">{l}
                    <Input defaultValue={String(e[k] ?? "")} onBlur={(ev) => ev.target.value !== String(e[k] ?? "") && set({ [k]: ev.target.value } as Partial<Evidence>)} className="h-10" />
                  </label>
                ))}
                <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={e.attachmentVerified} onChange={(ev) => set({ attachmentVerified: ev.target.checked })} /> Đã xác minh tài liệu khớp report ID</label>
                <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={e.ownerGrant} onChange={(ev) => set({ ownerGrant: ev.target.checked })} /> Chủ dữ liệu ({e.ownerOrg}) cấp phép chia sẻ</label>
              </div>
              <p className="mt-4 max-w-4xl text-[13.5px] text-muted-foreground">
                Phân loại: ISO 105-C06, ISO 6330 là phương pháp thử; ISO 9001/14001 là hệ thống quản lý; GRS/GOTS là chứng nhận tư nhân; ESPR (EU) 2024/1781 là khung pháp lý — yêu cầu DPP dệt may phụ thuộc delegated act dự kiến 2027. Tham khảo <a className="text-primary underline" href="https://www.iso.org/standard/51276.html" target="_blank" rel="noreferrer">ISO 105-C06:2010</a>.
              </p>
            </>
          );
        }}
      </WorkspaceGate>
    </AppShell>
  );
}
