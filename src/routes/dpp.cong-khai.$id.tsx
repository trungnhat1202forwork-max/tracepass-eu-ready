import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Brandmark } from "@/components/tracepass/Brandmark";
import { DppSection } from "@/components/tracepass/DppContent";
import { RealQr } from "@/components/tracepass/RealQr";
import { decodePayload, type PublicDpp } from "@/lib/tracepass/workspace";
import { products } from "@/lib/tracepass/data";

export const Route = createFileRoute("/dpp/cong-khai/$id")({
  head: ({ params }) => ({
    meta: [
      { title: "DPP công khai — " + params.id + " | TRACEPASS" },
      { name: "description", content: "DPP nguyên mẫu được chia sẻ có chọn lọc; chưa phải chứng nhận tuân thủ EU." },
    ],
  }),
  component: PublicDppPage,
});

function PublicDppPage() {
  const { id } = Route.useParams();
  const [view, setView] = useState<{ state: "loading" | "valid" | "invalid" | "legacy"; payload: PublicDpp | null }>({ state: "loading", payload: null });
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    const url = new URL(window.location.href);
    const data = url.searchParams.get("data");
    setPageUrl(url.href);
    if (!data) {
      setView({ state: "legacy", payload: null });
      return;
    }
    // Trình duyệt chỉ giải mã dữ liệu được nhúng trong liên kết; chưa có chữ ký máy chủ.
    const payload = decodePayload(data);
    setView(payload && payload.id === id ? { state: "valid", payload } : { state: "invalid", payload: null });
  }, [id]);

  const legacy = products.find((p) => p.productId === id);
  const data = view.payload;
  const image = data ? products.find((p) => p.id === data.id)?.image : legacy?.image;
  const valid = view.state === "valid" && data !== null;
  const legacyValid = view.state === "legacy" && Boolean(legacy);
  const name = valid ? data.name : legacy?.name ?? "";
  const productCode = valid ? data.sku : legacy?.sku ?? "";
  const notFound = view.state === "invalid" || (view.state === "legacy" && !legacy);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1000px] items-center justify-between gap-4 px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <Brandmark className="size-8" />
            <span className="text-[15px] font-bold tracking-tight">TRACEPASS</span>
          </Link>
          <span className="text-[13px] text-muted-foreground">Hộ chiếu số sản phẩm · Bản thử nghiệm</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1000px] px-6 py-10">
        {view.state === "loading" ? <p role="status" className="text-muted-foreground">Đang mở thông tin DPP…</p> : null}
        {notFound ? (
          <div className="surface-card p-8">
            <h1 className="text-2xl font-bold">Không tìm thấy DPP</h1>
            <p className="mt-3 text-muted-foreground">Mã sản phẩm không tồn tại hoặc đường dẫn chứa dữ liệu không hợp lệ.</p>
            <Link to="/" className="mt-4 inline-block font-semibold text-primary hover:underline">Về TRACEPASS</Link>
          </div>
        ) : null}
        {(valid || legacyValid) ? (
          <>
            <p className="mb-4 rounded-lg border border-border bg-muted/50 p-3 text-[13.5px] text-muted-foreground">
              {valid
                ? "Đây là bản chụp dữ liệu DPP được người dùng TRACEPASS cho phép chia sẻ tại thời điểm công bố, không phải dữ liệu được máy chủ xác thực."
                : "Đây là sản phẩm minh họa của TRACEPASS, chưa có bản công bố DPP được xác minh và lưu trên máy chủ."}
              {" "}Chưa đăng ký EU Registry; không đồng nghĩa đáp ứng đầy đủ quy định ESPR của EU.
            </p>
            <div className="surface-card overflow-hidden">
              <div className="grid md:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
                {image ? <img src={image} alt={name} width={380} height={300} className="h-full max-h-[300px] w-full object-cover" /> :
                  <div className="flex min-h-[220px] items-center justify-center bg-muted/50 text-muted-foreground">Ảnh sản phẩm chưa có</div>}
                <div className="flex flex-col justify-center gap-3 p-7">
                  <h1 className="text-[28px] leading-tight font-bold">{name}</h1>
                  <p className="text-[15px] text-muted-foreground">
                    {productCode} · {valid ? "DPP v" + data.version : "Bản minh họa"}
                  </p>
                  {valid ? <p className="text-[13.5px] text-muted-foreground">
                    Công bố phiên bản: {new Date(data.publishedAt).toLocaleString("vi-VN")} · {data.category}
                  </p> : null}
                  {pageUrl ? <div className="mt-2 flex items-center gap-3">
                    <RealQr value={pageUrl} className="size-16 shrink-0" />
                    <p className="text-[12.5px] text-muted-foreground">Quét để mở thông tin được chia sẻ trên thiết bị khác.</p>
                  </div> : null}
                </div>
              </div>
            </div>

            {valid ? (
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <DppSection title="Định danh sản phẩm" rows={[
                  ["Product ID", data.id],
                  ["Mã SKU", data.sku],
                  ["Loại sản phẩm", data.category],
                  ["Phiên bản", "v" + data.version],
                ]} />
                {data.composition ? <DppSection title="Thành phần vật liệu"
                  rows={data.composition.map((c) => [c.material, String(c.percent) + "% · " + c.origin] as [string, string])} /> : null}
                {data.sources ? <DppSection title="Chuỗi cung ứng (theo khai báo)"
                  rows={data.sources.map((s) => [s.stage, s.supplier + " · " + s.country] as [string, string])} /> : null}
                {data.environment?.length ? <DppSection title="Thông tin môi trường đã có bằng chứng"
                  rows={data.environment.map((e) => [e.label, e.value] as [string, string])} /> : null}
                <DppSection title="Bằng chứng được phép chia sẻ">
                  {data.evidence.length ? <ul className="mt-4 space-y-3">
                    {data.evidence.map((e, i) => (
                      <li key={i} className="border-b border-border pb-3 text-[14px]">
                        <p className="font-semibold">{e.standard} · LOT {e.lot}</p>
                        <p className="text-muted-foreground">{e.kind} · {e.reportId} · {e.testDate}</p>
                        <p className="mt-1">Kết quả theo tiêu chí buyer: {e.result}</p>
                        <p className="text-[12.5px] text-muted-foreground">{e.status} · Phòng thử: {e.lab}</p>
                      </li>
                    ))}
                  </ul> : <p className="mt-3 text-[14px] text-muted-foreground">Không có bằng chứng được phép công bố.</p>}
                </DppSection>
              </div>
            ) : null}
            <p className="mt-8 text-center text-[13px] text-muted-foreground">
              TRACEPASS · DPP hướng đến chuẩn hóa dữ liệu phục vụ thị trường EU. Nội dung được công bố theo lựa chọn của chủ dữ liệu.
            </p>
          </>
        ) : null}
      </main>
    </div>
  );
}
