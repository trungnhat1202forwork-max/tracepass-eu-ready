import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, Copy, ExternalLink } from "lucide-react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { RealQr, downloadQrPng } from "@/components/tracepass/RealQr";
import { Button } from "@/components/ui/button";
import { buildPublicDpp, encodePayload, type Workspace } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/dpp/qr")({
  head: () => ({ meta: [{ title: "QR & DPP công khai | TRACEPASS" }] }),
  component: QrPage,
});

function QrPage() {
  const [id, setId] = useState("");
  const [origin, setOrigin] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get("product") ?? "");
    setOrigin(window.location.origin);
  }, []);
  return <AppShell>
    <PageHeader title="QR & trang công khai" description="Mã QR thật cho hồ sơ DPP do chủ dữ liệu quyết định công khai. Không phải mã xác nhận của EU." />
    <LocalStorageNote />
    <WorkspaceGate>{(ws) => <QrWorkspace ws={ws} id={id} origin={origin} notice={notice} setId={setId} setNotice={setNotice} />}</WorkspaceGate>
  </AppShell>;
}

function QrWorkspace({ ws, id, origin, notice, setId, setNotice }: {
  ws: Workspace; id: string; origin: string; notice: string;
  setId: (v: string) => void; setNotice: (v: string) => void;
}) {
  const product = ws.products.find((p) => p.id === id) ?? ws.products[0];
  if (!product) return <div className="surface-card p-6"><p>Chưa có sản phẩm.</p><Button asChild className="mt-4"><Link to="/san-pham/moi">Tạo sản phẩm</Link></Button></div>;
  const publicData = buildPublicDpp(product, ws.evidence, ws.org);
  const encoded = encodePayload(publicData);
  const publicUrl = origin ? `${origin}/dpp/cong-khai/${encodeURIComponent(product.id)}?d=${encoded}` : "";
  const safeLink = `/dpp/cong-khai/${encodeURIComponent(product.id)}?d=${encoded}`;
  async function copy() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setNotice("Đã sao chép URL công khai.");
    } catch { setNotice("Không sao chép được tự động. Hãy chọn và sao chép URL hiển thị."); }
  }
  async function download() {
    try {
      if (!publicUrl) throw new Error("Trang vẫn đang tải.");
      await downloadQrPng(publicUrl,`tracepass-dpp-${(product?.sku ?? 'product').replace(/[^a-zA-Z0-9_-]/g,"_")}.png`);
      setNotice("Đã tạo tệp QR PNG. Kiểm tra thư mục tải xuống.");
    } catch (err) { setNotice(err instanceof Error ? err.message : "Tạo QR thất bại."); }
  }
  return <div className="max-w-5xl space-y-5">
    <div className="surface-card p-5">
      <label htmlFor="qr-product" className="block text-sm font-semibold">Chọn sản phẩm để tạo QR</label>
      <select id="qr-product" className="mt-2 h-11 w-full max-w-lg rounded-md border border-input bg-background px-3" value={product.id}
        onChange={(e) => { const next=e.target.value; setId(next); setNotice(""); window.history.replaceState(null,"",`/dpp/qr?product=${encodeURIComponent(next)}`); }}>
        {ws.products.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.sku}</option>)}
      </select>
    </div>
    <div className="grid gap-5 md:grid-cols-[280px_minmax(0,1fr)]">
      <div className="surface-card flex flex-col items-center p-6">
        {publicUrl ? <RealQr value={publicUrl} className="size-[210px]" /> : <p>Đang tạo mã QR...</p>}
        <p className="mt-4 text-center text-sm font-semibold">{product.name}</p>
        <p className="text-xs text-muted-foreground">DPP v{product.dpp.version} · {product.dpp.status}</p>
      </div>
      <div className="surface-card space-y-4 p-6">
        <h2 className="text-lg font-semibold">Liên kết công khai cùng tên miền</h2>
        <p className="text-sm text-muted-foreground">QR chứa bản chụp dữ liệu đã chọn công khai. Vì dữ liệu đang lưu cục bộ, thay đổi về sau KHÔNG tự cập nhật QR cũ. Không chia sẻ thông tin nhạy cảm hoặc chưa được phép.</p>
        <label className="block text-sm font-semibold" htmlFor="qr-url">URL DPP thử nghiệm</label>
        <textarea id="qr-url" readOnly value={publicUrl} rows={3} className="w-full resize-none rounded-md border border-input bg-muted/30 p-3 text-xs break-all" />
        <div className="flex flex-wrap gap-2">
          <Button asChild disabled={!publicUrl}><a href={safeLink} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Xem trang DPP</a></Button>
          <Button variant="outline" disabled={!publicUrl} onClick={copy}><Copy className="size-4" /> Sao chép</Button>
          <Button variant="outline" disabled={!publicUrl} onClick={() => void download()}><Download className="size-4" /> Tải PNG</Button>
        </div>
        {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
        <p className="text-sm text-muted-foreground">Bản thử nghiệm TRACEPASS — chưa đăng ký với EU Registry. Một URL được chia sẻ có thể được người khác chuyển tiếp; không coi đây là cơ chế phân quyền hay xác thực.</p>
      </div>
    </div>
  </div>;
}
