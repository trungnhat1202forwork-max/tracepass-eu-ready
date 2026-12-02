import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, Download, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { RealQr, downloadQrPng } from "@/components/tracepass/RealQr";
import { Button } from "@/components/ui/button";
import { mainProduct } from "@/lib/tracepass/data";

export const Route = createFileRoute("/dpp/qr")({
  head: () => ({
    meta: [
      { title: "QR & trang DPP công khai | TRACEPASS" },
      {
        name: "description",
        content: "Mã QR và đường dẫn công khai cho Digital Product Passport của sản phẩm.",
      },
      { property: "og:title", content: "QR & trang DPP công khai | TRACEPASS" },
      {
        property: "og:description",
        content: "Mã QR và đường dẫn công khai cho DPP của sản phẩm.",
      },
    ],
  }),
  component: QrPage,
});

function QrPage() {
  // Dùng địa chỉ thực của route hiện có thay vì domain chưa cấu hình.
  // Chỉ tạo trên client để render SSR và hydration nhất quán.
  const [publicUrl, setPublicUrl] = useState("");
  useEffect(() => {
    const path = `/dpp/cong-khai/${encodeURIComponent(mainProduct.productId)}`;
    setPublicUrl(new URL(path, window.location.origin).href);
  }, []);

  async function copyPublicUrl() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Đã sao chép đường dẫn");
    } catch {
      toast.error("Không thể sao chép đường dẫn. Hãy sao chép thủ công.");
    }
  }

  async function saveQr() {
    if (!publicUrl) return;
    try {
      await downloadQrPng(publicUrl, `TRACEPASS-DPP-${mainProduct.productId}.png`);
      toast.success("Đã tải mã QR");
    } catch {
      toast.error("Không tạo được tệp QR. Vui lòng thử lại.");
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="QR & trang công khai"
        description="Chia sẻ hồ sơ nhận dạng số của sản phẩm tới đối tác và người tiêu dùng."
      />

      <div className="grid max-w-4xl gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
        <div className="surface-card flex flex-col items-center p-6">
          {publicUrl ? (
            <RealQr value={publicUrl} className="size-[220px]" />
          ) : (
            <div role="status" aria-label="Đang tạo QR" className="size-[220px] rounded-lg bg-muted" />
          )}
          <p className="mt-4 text-[14px] font-semibold">{mainProduct.productId}</p>
          <p className="text-[13px] text-muted-foreground">DPP v1.0</p>
        </div>

        <div className="surface-card flex flex-col gap-4 p-6">
          <div>
            <p className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
              Đường dẫn công khai
            </p>
            <p className="mt-1 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-[14.5px] break-all">
              {publicUrl || "Đang tạo đường dẫn công khai..."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-11">
              <Link to="/dpp/cong-khai/$id" params={{ id: mainProduct.productId }}>
                <ExternalLink className="size-4" />
                Xem trang công khai
              </Link>
            </Button>
            <Button variant="outline" onClick={() => void copyPublicUrl()} disabled={!publicUrl}>
              <Copy className="size-4" />
              Copy link
            </Button>
            <Button variant="ghost" onClick={() => void saveQr()} disabled={!publicUrl}>
              <Download className="size-4" />
              Tải QR
            </Button>
          </div>
          <p className="mt-2 text-[13.5px] text-muted-foreground">
            Bản thử nghiệm TRACEPASS — Chưa đăng ký với EU Registry
          </p>
        </div>
      </div>
    </AppShell>
  );
}
