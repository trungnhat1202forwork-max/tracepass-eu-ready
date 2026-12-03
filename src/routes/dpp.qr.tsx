import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, Download, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { RealQr, downloadQrPng } from "@/components/tracepass/RealQr";
import { Button } from "@/components/ui/button";
import { encodePayload, type PublicDpp, type Workspace } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/dpp/qr")({
  head: () => ({ meta: [
    { title: "Mã QR và công bố DPP | TRACEPASS" },
    { name: "description", content: "Chia sẻ phiên bản DPP đã được tạo và chọn trường dữ liệu cho phép xem." },
  ] }),
  component: QrPage,
});

function QrPage() {
  return (
    <AppShell>
      <PageHeader title="QR & trang DPP công khai" description="Mã QR thật trỏ đến đúng bản công bố DPP minh họa; không chia sẻ báo cáo nội bộ." action={
        <Button variant="outline" asChild><Link to="/dpp">Chỉnh sửa DPP</Link></Button>
      } />
      <LocalStorageNote />
      <WorkspaceGate>{(ws) => <QrContent ws={ws} />}</WorkspaceGate>
    </AppShell>
  );
}

function QrContent({ ws }: { ws: Workspace }) {
  const [selectedId, setSelectedId] = useState("");
  const product = ws.products.find((p) => p.id === selectedId) ?? ws.products[0];
  const snapshot: PublicDpp | undefined = product?.dpp.publishedSnapshot;
  const [publicUrl, setPublicUrl] = useState("");

  useEffect(() => {
    if (!product || !snapshot) {
      setPublicUrl("");
      return;
    }
    const path = "/dpp/cong-khai/" + encodeURIComponent(product.id);
    const url = new URL(path, window.location.origin);
    // Demo không có DB công khai: chỉ nhúng trường được chủ dữ liệu cho phép trong snapshot.
    url.searchParams.set("data", encodePayload(snapshot));
    setPublicUrl(url.href);
  }, [product, snapshot]);

  async function copyLink() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Đã sao chép đường dẫn DPP");
    } catch {
      toast.error("Không sao chép được đường dẫn; hãy dùng địa chỉ hiển thị bên dưới.");
    }
  }
  async function saveQr() {
    if (!publicUrl || !product) return;
    try {
      await downloadQrPng(publicUrl, "TRACEPASS-DPP-" + product.sku + "-v" + snapshot?.version + ".png");
      toast.success("Đã tải mã QR");
    } catch {
      toast.error("Không tải được QR. Hãy sao chép đường dẫn để truy cập.");
    }
  }

  return (
    <>
      <div className="mb-5 max-w-md">
        <label htmlFor="dpp-select-product" className="text-[13px] font-semibold">Sản phẩm đã có DPP</label>
        <select id="dpp-select-product" value={product?.id ?? ""} onChange={(e) => setSelectedId(e.target.value)} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3">
          {ws.products.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.sku}</option>)}
        </select>
      </div>
      <div className="grid max-w-4xl gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
        <div className="surface-card flex flex-col items-center p-6">
          {publicUrl ? <RealQr value={publicUrl} className="size-[220px]" /> :
            <div role="status" className="flex size-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center text-[13px] text-muted-foreground">
              {snapshot ? "Đang tạo QR..." : "Sản phẩm chưa có bản DPP được công bố"}
            </div>}
          <p className="mt-4 text-[14px] font-semibold">{product?.sku ?? "—"}</p>
          <p className="text-[13px] text-muted-foreground">{snapshot ? "DPP minh họa v" + snapshot.version : "Bản nháp"}</p>
        </div>
        <div className="surface-card flex flex-col gap-4 p-6">
          <div>
            <p className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">Đường dẫn công khai</p>
            <p className="mt-1 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-[14px] break-all">
              {publicUrl || "Cần công bố một phiên bản DPP từ phân hệ 02 trước khi tạo QR."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {publicUrl ? <Button asChild size="lg" className="h-11"><a href={publicUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" />Xem trang công khai
            </a></Button> :
              <Button asChild size="lg"><Link to="/dpp">Tạo DPP</Link></Button>}
            <Button variant="outline" disabled={!publicUrl} onClick={() => void copyLink()}><Copy className="size-4" />Copy link</Button>
            <Button variant="ghost" disabled={!publicUrl} onClick={() => void saveQr()}><Download className="size-4" />Tải QR PNG</Button>
          </div>
          <p className="mt-2 text-[13.5px] text-muted-foreground">
            Bản thử nghiệm TRACEPASS — Chưa đăng ký với EU Registry. Đường dẫn demo chứa dữ liệu được phép công bố và có thể mở trên thiết bị khác; không phải hồ sơ được xác thực bởi máy chủ.
          </p>
        </div>
      </div>
    </>
  );
}
