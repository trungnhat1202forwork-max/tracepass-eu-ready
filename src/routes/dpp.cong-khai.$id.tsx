import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Brandmark } from "@/components/tracepass/Brandmark";
import { decodePayload, type PublicDpp } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/dpp/cong-khai/$id")({
  head: () => ({ meta: [{ title: "Hộ chiếu số sản phẩm thử nghiệm | TRACEPASS" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: PublicPage,
});

function PublicPage() {
  const { id } = Route.useParams();
  const [data, setData] = useState<PublicDpp | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    const encoded = new URLSearchParams(window.location.search).get("d");
    const decoded = encoded && encoded.length < 50000 ? decodePayload(encoded) : null;
    setData(decoded && decoded.id === id ? decoded : null);
    setChecked(true);
  }, [id]);
  return <div className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-4">
        <Brandmark className="size-9" /><strong>TRACEPASS</strong><span className="ml-auto text-sm text-muted-foreground">Hộ chiếu số sản phẩm</span>
      </div>
    </header>
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
      <div role="note" className="rounded-lg border border-amber/30 bg-amber/5 p-4 text-sm">
        <strong>Hồ sơ thử nghiệm — dữ liệu do người tạo đường dẫn khai báo, chưa được xác thực độc lập.</strong>
        <p className="mt-1 text-muted-foreground">TRACEPASS không bảo đảm chứng chỉ, đăng ký EU Registry, tính toàn vẹn của URL hoặc tuân thủ đầy đủ luật DPP dệt may. Đường dẫn này chứa bản chụp dữ liệu được chọn, không tự đồng bộ khi hồ sơ gốc cập nhật.</p>
      </div>
      {!checked ? <p role="status">Đang đọc hồ sơ...</p> :
      !data ? <div role="alert" className="surface-card p-8">
        <h1 className="text-2xl font-semibold">Không tìm thấy hồ sơ công khai hợp lệ</h1>
        <p className="mt-2 text-sm text-muted-foreground">URL không có dữ liệu DPP hoặc mã định danh không khớp. Hãy yêu cầu bên cung cấp tạo lại mã QR từ TRACEPASS.</p>
      </div> : <>
        <div className="surface-card p-6">
          <p className="text-sm text-muted-foreground">DPP {data.status} · Phiên bản {data.version}</p>
          <h1 className="mt-2 text-3xl font-bold">{data.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">SKU: {data.sku} · Danh mục: {data.category}</p>
          {data.publishedAt && <p className="mt-2 text-xs text-muted-foreground">Ngày tạo bản công khai: {new Date(data.publishedAt).toLocaleString("vi-VN")}</p>}
        </div>
        {data.composition && <section className="surface-card p-6">
          <h2 className="text-lg font-semibold">Thành phần nguyên liệu được chia sẻ</h2>
          <div className="mt-4 space-y-3">{data.composition.map((x,i)=><div className="grid gap-2 border-b border-border pb-3 sm:grid-cols-3" key={i}>
            <strong>{x.material}</strong><span>{x.percent}%</span><span className="text-sm text-muted-foreground">{x.origin || "Chưa khai báo nguồn gốc"}</span>
          </div>)}</div>
        </section>}
        {data.sources && <section className="surface-card p-6">
          <h2 className="text-lg font-semibold">Chuỗi cung ứng được chia sẻ</h2>
          <div className="mt-4 space-y-3">{data.sources.map((x,i)=><div className="grid gap-2 border-b border-border pb-3 sm:grid-cols-3" key={i}>
            <strong>{x.stage}</strong><span>{x.supplier}</span><span className="text-sm text-muted-foreground">{x.country}</span>
          </div>)}</div>
        </section>}
        <section className="surface-card p-6">
          <h2 className="text-lg font-semibold">Bằng chứng và tiêu chuẩn dệt may</h2>
          <p className="mt-1 text-sm text-muted-foreground">ISO 105-C06 là phương pháp thử độ bền màu khi giặt, không phải chứng nhận đạt chuẩn EU. Trạng thái dưới đây là khai báo trong hồ sơ, cần kiểm tra báo cáo gốc và tiêu chí buyer.</p>
          {data.evidence.length===0 ? <p className="mt-5 text-sm">Chưa có bằng chứng đủ điều kiện được chia sẻ.</p> :
            <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-muted/50"><tr><th className="p-3">Tiêu chuẩn</th><th className="p-3">Báo cáo / lô</th><th className="p-3">Tình trạng khai báo</th></tr></thead>
              <tbody>{data.evidence.map((e,i)=><tr key={i} className="border-t border-border">
                <td className="p-3"><strong>{e.standard}</strong><span className="block text-xs text-muted-foreground">{e.kind}</span></td>
                <td className="p-3">{e.reportId} · {e.lot}<span className="block text-xs text-muted-foreground">{e.lab}</span></td>
                <td className="p-3">{e.status}<span className="block text-xs text-muted-foreground">Không phải kết luận tuân thủ EU</span></td>
              </tr>)}</tbody>
            </table></div>
          }
        </section>
        {!!data.environment?.length && <section className="surface-card p-6">
          <h2 className="text-lg font-semibold">Thông tin môi trường được chia sẻ</h2>
          {data.environment.map((x,i)=><p className="mt-3 text-sm" key={i}><strong>{x.label}:</strong> {x.value}</p>)}
        </section>}
      </>}
      <p className="text-xs text-muted-foreground">TRACEPASS · To local – Go global · Phiên bản nghiên cứu và thử nghiệm, không thay thế đánh giá chuyên môn hoặc pháp lý.</p>
    </main>
  </div>;
}
