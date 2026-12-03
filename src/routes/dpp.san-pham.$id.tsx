import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { EvidencePill } from "@/components/tracepass/Pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { evidenceStatus, mutate, type Composition, type Dpp, type WsProduct, type Workspace } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/dpp/san-pham/$id")({
  head: () => ({ meta: [{ title: "Biên tập Hộ chiếu số sản phẩm | TRACEPASS" }] }),
  component: ProductDppPage,
});

function ProductDppPage() {
  const { id } = Route.useParams();
  return (
    <AppShell>
      <LocalStorageNote />
      <WorkspaceGate>{(ws) => {
        const product = ws.products.find((p) => p.id === id);
        return product ? <Editor key={product.id} product={product} ws={ws} /> :
          <div role="alert" className="surface-card p-7">Không tìm thấy sản phẩm trên thiết bị này. <Link to="/dpp" className="text-primary underline">Về danh sách DPP</Link></div>;
      }}</WorkspaceGate>
    </AppShell>
  );
}

function Editor({ product, ws }: { product: WsProduct; ws: Workspace }) {
  const [composition, setComposition] = useState<Composition[]>(product.dpp.composition);
  const [sources, setSources] = useState(product.dpp.sources);
  const [selected, setSelected] = useState<string[]>(product.dpp.share.evidenceIds);
  const [publicComposition, setPublicComposition] = useState(product.dpp.share.composition);
  const [publicSources, setPublicSources] = useState(product.dpp.share.sources);
  const [message, setMessage] = useState("");
  const evidence = ws.evidence.filter((e) => e.productId === product.id);
  const verified = (e: typeof evidence[number]) => evidenceStatus(e) === "Đã đối chiếu với tiêu chí của buyer";
  const blocked = evidence.filter((e) => selected.includes(e.id) && !verified(e));
  const total = composition.reduce((n, c) => n + (Number(c.percent) || 0), 0);
  const ok = composition.length > 0 && composition.every((c) => c.material.trim() && c.percent > 0) && Math.abs(total - 100) < .001;
  const saving = (publish: boolean) => {
    if (!ok) { setMessage("Tổng thành phần sợi phải bằng 100% và không được để trống vật liệu."); return; }
    if (publish && blocked.length) { setMessage("Có bằng chứng chưa xác minh. Hãy bỏ chọn hoặc xác minh trước khi công khai."); return; }
    if (publish && selected.length === 0) { setMessage("Chọn ít nhất một bằng chứng được xác nhận để công khai, hoặc chỉ lưu bản nháp."); return; }
    const now = new Date().toISOString();
    const nextVersion = product.dpp.version + 1;
    const next: Dpp = {
      ...product.dpp, version: nextVersion, status: publish ? "Đã công bố" : "Bản nháp",
      publishedAt: publish ? now : "",
      composition, sources,
      share: { ...product.dpp.share, composition: publicComposition, sources: publicSources,
        evidenceIds: selected.filter((id) => evidence.some((e) => e.id === id && verified(e))) },
      history: [...product.dpp.history, { version: nextVersion, at: now, note: publish ? "Công khai DPP thử nghiệm" : "Cập nhật bản nháp" }],
    };
    try {
      mutate((w) => ({ ...w, products: w.products.map((p) => p.id === product.id ? { ...p, dpp: next } : p) }));
      setMessage(publish ? "Đã lưu phiên bản và công khai hồ sơ thử nghiệm. Đây không phải chứng nhận tuân thủ EU." : "Đã lưu bản nháp trên thiết bị này.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không lưu được dữ liệu.");
    }
  };
  return (
    <>
      <PageHeader title={`Tạo và quản lý DPP · ${product.name}`} description={`SKU ${product.sku} · Phiên bản ${product.dpp.version} · ${product.dpp.status}`}
        action={<Button asChild variant="outline"><Link to="/dpp">Danh sách DPP</Link></Button>} />
      <div className="mb-6 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
        Bản DPP thử nghiệm TRACEPASS, chưa đăng ký với EU Registry. Yêu cầu chi tiết cho dệt may phụ thuộc văn bản chuyên ngành EU. Không coi các bản khai thiếu bằng chứng là thông tin đã kiểm chứng.
      </div>
      <div className="grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_315px]">
        <div className="space-y-6">
          <section className="surface-card p-6">
            <h2 className="text-lg font-semibold">Thành phần nguyên liệu</h2>
            <p className="mt-1 text-sm text-muted-foreground">Tỷ lệ phải cộng lại đúng 100%. Dữ liệu được doanh nghiệp khai báo, không tự động kiểm chứng.</p>
            <div className="mt-4 space-y-3">{composition.map((c, i) => (
              <div key={i} className="grid gap-3 rounded-lg border border-border p-3 md:grid-cols-[1fr_100px_1fr_auto]">
                <div><Label htmlFor={`mat-${i}`}>Vật liệu</Label><Input id={`mat-${i}`} value={c.material} onChange={(e) => setComposition((a) => a.map((x, j) => i === j ? { ...x, material: e.target.value } : x))} /></div>
                <div><Label htmlFor={`pct-${i}`}>Tỷ lệ %</Label><Input id={`pct-${i}`} type="number" min="0" max="100" step="0.01" value={c.percent} onChange={(e) => setComposition((a) => a.map((x, j) => i === j ? { ...x, percent: Number(e.target.value) } : x))} /></div>
                <div><Label htmlFor={`origin-${i}`}>Nguồn gốc khai báo</Label><Input id={`origin-${i}`} value={c.origin} onChange={(e) => setComposition((a) => a.map((x, j) => i === j ? { ...x, origin: e.target.value } : x))} /></div>
                <Button variant="ghost" type="button" className="self-end" onClick={() => setComposition((a) => a.filter((_, j) => i !== j))}>Xóa</Button>
              </div>
            ))}</div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Button variant="outline" onClick={() => setComposition((a) => [...a, { material: "", percent: 0, origin: "" }])}>Thêm vật liệu</Button>
              <span className={ok ? "font-semibold text-emerald" : "font-semibold text-destructive"}>Tổng: {total}%</span>
            </div>
          </section>
          <section className="surface-card p-6">
            <h2 className="text-lg font-semibold">Các công đoạn chuỗi cung ứng</h2>
            <p className="mt-1 text-sm text-muted-foreground">Chỉ nhập thông tin có căn cứ, không tự suy diễn nguồn gốc.</p>
            <div className="mt-4 space-y-3">{sources.map((s, i) => (
              <div className="grid gap-3 rounded-lg border border-border p-3 md:grid-cols-[1fr_1fr_1fr_auto]" key={i}>
                <div><Label htmlFor={`stage-${i}`}>Công đoạn</Label><Input id={`stage-${i}`} value={s.stage} onChange={(e) => setSources((a) => a.map((x, j) => j===i ? { ...x, stage:e.target.value } : x))} /></div>
                <div><Label htmlFor={`sup-${i}`}>Nhà cung cấp</Label><Input id={`sup-${i}`} value={s.supplier} onChange={(e) => setSources((a) => a.map((x, j) => j===i ? { ...x, supplier:e.target.value } : x))} /></div>
                <div><Label htmlFor={`country-${i}`}>Quốc gia</Label><Input id={`country-${i}`} value={s.country} onChange={(e) => setSources((a) => a.map((x, j) => j===i ? { ...x, country:e.target.value } : x))} /></div>
                <Button variant="ghost" type="button" className="self-end" onClick={() => setSources((a) => a.filter((_, j) => i!==j))}>Xóa</Button>
              </div>
            ))}</div>
            <Button variant="outline" className="mt-4" onClick={() => setSources((a) => [...a,{ stage:"", supplier:"", country:"" }])}>Thêm công đoạn</Button>
          </section>
          <section className="surface-card p-6">
            <h2 className="text-lg font-semibold">Bằng chứng đã thu thập</h2>
            <p className="mt-1 text-sm text-muted-foreground">Dữ liệu được tái sử dụng từ phân hệ truy xuất, chỉ công khai khi phù hợp sản phẩm và được xác nhận. Chủ dữ liệu khác doanh nghiệp cần cấp quyền.</p>
            <div className="mt-4 space-y-3">{evidence.length ? evidence.map((e) => {
              const shareOk = verified(e) && (e.ownerOrg===ws.org || (e.ownerGrant && e.shareScope==="lien-doanh-nghiep"));
              return <label className="flex items-start gap-3 border-b border-border pb-3" key={e.id}>
                <input type="checkbox" className="mt-1" checked={selected.includes(e.id)} disabled={!shareOk}
                  onChange={(event) => setSelected((a) => event.target.checked ? [...a, e.id] : a.filter((id) => id!==e.id))} />
                <span className="flex-1 text-sm"><strong>{e.standard}</strong> · {e.lot}<span className="block text-xs text-muted-foreground">{e.reportId||"Chưa có báo cáo"} · {shareOk ? "Đủ điều kiện chia sẻ theo khai báo" : "Chưa đủ điều kiện chia sẻ"}</span></span>
                <EvidencePill status={evidenceStatus(e)} />
              </label>;
            }) : <p className="text-sm text-muted-foreground">Chưa có bằng chứng cho sản phẩm.</p>}</div>
            <Button asChild variant="outline" className="mt-4"><Link to="/doi-chieu">Đối chiếu báo cáo thử nghiệm</Link></Button>
          </section>
        </div>
        <aside className="space-y-4">
          <div className="surface-card p-5">
            <h2 className="font-semibold">Phạm vi công khai</h2>
            <label className="mt-4 flex gap-2 text-sm"><input type="checkbox" checked={publicComposition} onChange={(e) => setPublicComposition(e.target.checked)} /> Thành phần</label>
            <label className="mt-3 flex gap-2 text-sm"><input type="checkbox" checked={publicSources} onChange={(e) => setPublicSources(e.target.checked)} /> Nhà cung cấp & công đoạn</label>
            <p className="mt-4 text-xs text-muted-foreground">Chỉ công khai thông tin đã được chủ dữ liệu cho phép. Việc tick lựa chọn không chứng minh quyền pháp lý.</p>
          </div>
          <div className="surface-card space-y-3 p-5">
            <h2 className="font-semibold">Lưu và xuất bản</h2>
            <Button className="w-full" onClick={() => saving(false)}>Lưu bản nháp</Button>
            <Button variant="outline" className="w-full" onClick={() => saving(true)}>Công khai DPP thử nghiệm</Button>
            <Button asChild variant="ghost" className="w-full"><a href={`/dpp/qr?product=${encodeURIComponent(product.id)}`}>Mã QR & trang công khai</a></Button>
            {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
          </div>
        </aside>
      </div>
    </>
  );
}
