import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Brandmark } from "@/components/tracepass/Brandmark";
import { RealQr } from "@/components/tracepass/RealQr";
import { Button } from "@/components/ui/button";
import { checkTracepassCloud, supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dpp/ho-so/$token")({
  head: () => ({
    meta: [
      { title: "TRACEPASS · DPP công khai có quyền chia sẻ" },
      { name: "description", content: "Bản DPP minh họa được SME công bố sau kiểm tra ISO và quyền Supplier." },
    ],
  }),
  component: PublishedDpp,
});

type PublishedData = {
  title: string;
  product_name: string;
  sku: string;
  lot: string;
  iso_method: string;
  lab: string;
  wash_color_grade: number;
  staining_grade: number;
  buyer_wash_color_min: number;
  buyer_staining_min: number;
  qa_checked_at: string;
  publication_version: number;
  published_at: string;
  disclaimer: string;
};
function validSnapshot(x: unknown): x is PublishedData {
  if (!x || typeof x !== "object" || Array.isArray(x)) return false;
  const v = x as Record<string, unknown>;
  return ["product_name", "sku", "lot", "iso_method", "lab", "disclaimer", "qa_checked_at", "published_at"]
    .every((k) => typeof v[k] === "string")
    && ["wash_color_grade", "staining_grade", "buyer_wash_color_min", "buyer_staining_min", "publication_version"]
      .every((k) => typeof v[k] === "number");
}

function PublishedDpp() {
  const { token } = Route.useParams();
  const [snapshot, setSnapshot] = useState<PublishedData | null>(null);
  const [state, setState] = useState<"loading" | "unavailable" | "ready">("loading");
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    let live = true;
    setShareUrl(window.location.href);
    setState("loading");
    const run = async () => {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
        if (live) setState("unavailable"); return;
      }
      const cloud = await checkTracepassCloud();
      if (!cloud.ok) { if (live) setState("unavailable"); return; }
      const { data, error } = await supabase.rpc("tp_read_public_dpp", { _token: token });
      if (!live) return;
      if (error || !validSnapshot(data)) { setSnapshot(null); setState("unavailable"); }
      else { setSnapshot(data); setState("ready"); }
    };
    void run();
    return () => { live = false; };
  }, [token]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/85">
        <div className="mx-auto flex max-w-[960px] items-center justify-between gap-3 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <Brandmark className="size-9" />
            <strong className="tracking-tight">TRACEPASS</strong>
          </Link>
          <span className="text-[12.5px] text-muted-foreground">Hộ chiếu số công khai · Bản thử nghiệm</span>
        </div>
      </header>
      <main className="mx-auto max-w-[960px] px-5 py-10">
        {state === "loading" ? <p role="status" className="surface-card p-6">Đang tải phiên bản DPP công khai từ Supabase…</p> : null}
        {state === "unavailable" ? <section className="surface-card p-8">
          <h1 className="text-2xl font-bold">DPP không khả dụng</h1>
          <p className="mt-3 text-muted-foreground">
            Liên kết không tồn tại, đã bị thu hồi, hoặc TRACEPASS Cloud chưa được cấu hình ở địa chỉ này.
            Không hiển thị bất kỳ dữ liệu nội bộ nào khi xác minh thất bại.
          </p>
          <Button asChild variant="outline" className="mt-5"><Link to="/">Về TRACEPASS</Link></Button>
        </section> : null}
        {state === "ready" && snapshot ? <>
          <div className="mb-5 rounded-lg border border-amber/25 bg-muted/50 p-4 text-[13px] text-muted-foreground">
            <strong>DPP nguyên mẫu, chưa phải chứng nhận EU.</strong> Thông tin được SME chủ động công bố,
            chỉ phản ánh kết quả kiểm nghiệm so với ngưỡng của Buyer và xác nhận thủ công của QA.
          </div>
          <section className="surface-card p-6">
            <p className="text-[12px] font-bold uppercase tracking-wider text-primary">Bản công bố v{snapshot.publication_version}</p>
            <div className="mt-2 grid items-start gap-5 sm:grid-cols-[minmax(0,1fr)_160px]">
              <div>
                <h1 className="text-[28px] font-extrabold tracking-tight">{snapshot.product_name}</h1>
                <p className="mt-2 text-[14px] text-muted-foreground">SKU {snapshot.sku} · LOT {snapshot.lot}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Công bố: {new Date(snapshot.published_at).toLocaleString("vi-VN")}
                </p>
              </div>
              {shareUrl ? <div className="w-[150px]">
                <RealQr value={shareUrl} className="size-[150px]" />
                <p className="mt-1 text-center text-[11px] text-muted-foreground">Quét để mở đúng phiên bản này</p>
              </div> : null}
            </div>
          </section>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <section className="surface-card p-6">
              <h2 className="text-lg font-bold">Đối chiếu ISO 105-C06</h2>
              <p className="mt-2 text-[13px] text-muted-foreground">Phương pháp thử: {snapshot.iso_method}</p>
              <p className="mt-1 text-[13px] text-muted-foreground">Phòng thử nghiệm khai báo: {snapshot.lab}</p>
              <div className="mt-4 space-y-3 text-[14px]">
                <div className="flex justify-between border-b border-border pb-2">
                  <span>Thay đổi màu khi giặt</span><strong>{snapshot.wash_color_grade} / ≥ {snapshot.buyer_wash_color_min}</strong>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span>Dây màu</span><strong>{snapshot.staining_grade} / ≥ {snapshot.buyer_staining_min}</strong>
                </div>
                <p className="font-semibold text-emerald">Đã đối chiếu đạt hai ngưỡng của Buyer</p>
              </div>
            </section>
            <section className="surface-card p-6">
              <h2 className="text-lg font-bold">Phạm vi thông tin công khai</h2>
              <p className="mt-3 text-[14px]">QA xác nhận: {new Date(snapshot.qa_checked_at).toLocaleString("vi-VN")}</p>
              <p className="mt-3 text-[13.5px] text-muted-foreground">
                Không bao gồm mã mẫu thử, số báo cáo nội bộ, đường dẫn Storage, nội dung PDF hoặc
                thông tin tổ chức chưa được cấp phép công bố.
              </p>
              <p className="mt-3 text-[13px] text-muted-foreground">
                Dữ liệu được truy vấn từ phiên bản máy chủ qua token ngẫu nhiên; chủ DPP có thể thu hồi quyền xem.
              </p>
            </section>
          </div>
          <p className="mt-5 rounded-lg border border-border p-4 text-[13px] text-muted-foreground">
            {snapshot.disclaimer}
          </p>
        </> : null}
      </main>
    </div>
  );
}
