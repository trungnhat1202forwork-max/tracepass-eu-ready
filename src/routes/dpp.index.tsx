import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { AiContextLink } from "@/components/tracepass/AiContextLink";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { EvidencePill, Pill, fmtDateTime } from "@/components/tracepass/Pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildPublicDpp, evidenceStatus, mutate, type Dpp, type WsProduct, type Workspace } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/dpp/")({
  head: () => ({
    meta: [
      { title: "Tạo & quản lý Digital Product Passport | TRACEPASS" },
      { name: "description", content: "Tạo, kiểm tra, cập nhật và quản lý phiên bản DPP dệt may hướng đến ESPR của EU." },
    ],
  }),
  component: DppPage,
});

function DppPage() {
  return (
    <AppShell>
      <PageHeader
        title="Tạo & quản lý DPP"
        description="Phân hệ 02 · Hộ chiếu số sản phẩm: chuẩn hóa dữ liệu, liên kết bằng chứng và tạo phiên bản công bố."
        action={<Button variant="outline" asChild><Link to="/yeu-cau">Phân hệ 01 · Yêu cầu truy xuất</Link></Button>}
      />
      <LocalStorageNote />
      <WorkspaceGate>{(ws) => <Editor ws={ws} />}</WorkspaceGate>
    </AppShell>
  );
}

function Editor({ ws }: { ws: Workspace }) {
  const [selectedId, setSelectedId] = useState("");
  const p = ws.products.find((x) => x.id === selectedId) ?? ws.products[0];
  if (!p) return <div className="surface-card p-8">Chưa có sản phẩm. Hãy thêm sản phẩm trước khi tạo DPP.</div>;
  const productId = p.id;

  const d = p.dpp;
  const evidences = ws.evidence.filter((x) => x.productId === p.id);
  const total = d.composition.reduce((sum, c) => sum + Number(c.percent || 0), 0);
  const percentOk = d.composition.length > 0 && Math.abs(total - 100) < 0.01;
  const canPublish = Boolean(p.name.trim() && p.sku.trim() && percentOk && d.sources.length);
  const snapshot = d.publishedSnapshot;

  function patchProduct(fn: (old: WsProduct) => WsProduct) {
    mutate((w) => ({ ...w, products: w.products.map((item) => item.id === productId ? fn(item) : item) }));
  }
  function patchDpp(change: Partial<Dpp>, label: string) {
    patchProduct((old) => ({
      ...old,
      dpp: {
        ...old.dpp,
        ...change,
        status: "Bản nháp",
        history: [...old.dpp.history, { version: old.dpp.version, at: new Date().toISOString(), note: label }],
      },
    }));
  }
  function publish() {
    if (!canPublish) {
      toast.error("Cần hoàn thiện thành phần đủ 100% và ít nhất một mắt xích nguồn gốc.");
      return;
    }
    patchProduct((old) => {
      const version = old.dpp.publishedSnapshot ? old.dpp.publishedSnapshot.version + 1 : old.dpp.version;
      const now = new Date().toISOString();
      const next: Dpp = {
        ...old.dpp,
        version,
        status: "Đã công bố",
        publishedAt: now,
        history: [...old.dpp.history, { version, at: now, note: "Công bố bản DPP minh họa" }],
      };
      next.publishedSnapshot = buildPublicDpp({ ...old, dpp: next }, ws.evidence);
      return { ...old, dpp: next };
    });
    toast.success("Đã lưu phiên bản DPP minh họa trên thiết bị này.");
  }
  function markSharedEvidence(id: string, checked: boolean) {
    const evidenceIds = checked ? [...new Set([...d.share.evidenceIds, id])] : d.share.evidenceIds.filter((x) => x !== id);
    patchDpp({ share: { ...d.share, evidenceIds } }, "Cập nhật phạm vi chia sẻ bằng chứng");
  }

  return (
    <>
      <div className="mb-4"><AiContextLink focus="dpp" referenceId={productId} label="Hỏi AI về dữ liệu DPP đang soạn"/></div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="surface-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold tracking-wide text-primary uppercase">01 / Dữ liệu sản phẩm</p>
              <h2 className="mt-1 text-[21px] font-bold">Cấu hình DPP</h2>
            </div>
            <Pill tone={d.status === "Đã công bố" ? "ok" : "warn"}>{d.status}</Pill>
          </div>
          <label htmlFor="dpp-product" className="mt-5 block text-[13px] font-semibold">Sản phẩm đang xử lý</label>
          <select id="dpp-product" className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3" value={p.id}
            onChange={(e) => setSelectedId(e.target.value)}>
            {ws.products.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.sku}</option>)}
          </select>
          {p.demo ? <p className="mt-2 text-[12.5px] text-muted-foreground">Dữ liệu minh họa – Vision Textile JSC</p> : null}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-[13px] font-medium">Mã SKU <Input className="mt-1" defaultValue={p.sku} key={p.id + "-sku"}
              onBlur={(e) => e.target.value !== p.sku && patchProduct((old) => ({ ...old, sku: e.target.value, dpp: { ...old.dpp, status: "Bản nháp" } }))} /></label>
            <label className="text-[13px] font-medium">GTIN (nếu có) <Input className="mt-1" defaultValue={p.gtin} key={p.id + "-gtin"}
              placeholder="Chưa được cung cấp"
              onBlur={(e) => e.target.value !== p.gtin && patchProduct((old) => ({ ...old, gtin: e.target.value, dpp: { ...old.dpp, status: "Bản nháp" } }))} /></label>
            <label className="text-[13px] font-medium">Mã hàng hóa <Input className="mt-1" defaultValue={p.commodityCode} key={p.id + "-hs"}
              onBlur={(e) => e.target.value !== p.commodityCode && patchProduct((old) => ({ ...old, commodityCode: e.target.value, dpp: { ...old.dpp, status: "Bản nháp" } }))} /></label>
            <label className="text-[13px] font-medium">Thị trường <Input className="mt-1" value={p.market} readOnly /></label>
          </div>
          <label className="mt-4 block text-[13px] font-medium">Mô tả <Input className="mt-1" key={p.id + "-desc"} defaultValue={p.description}
            onBlur={(e) => e.target.value !== p.description && patchProduct((old) => ({ ...old, description: e.target.value, dpp: { ...old.dpp, status: "Bản nháp" } }))} /></label>
        </section>

        <section className="surface-card p-6">
          <p className="text-[12px] font-bold tracking-wide text-primary uppercase">02 / Trạng thái dữ liệu</p>
          <h2 className="mt-1 text-[21px] font-bold">Kiểm tra trước khi công bố</h2>
          <div className="mt-5 space-y-3 text-[14px]">
            <div className="flex items-center justify-between gap-2 border-b pb-3">
              <span>Định danh sản phẩm</span><Pill tone={p.sku.trim() ? "ok" : "bad"}>{p.sku.trim() ? "Có dữ liệu" : "Thiếu"}</Pill>
            </div>
            <div className="flex items-center justify-between gap-2 border-b pb-3">
              <span>Tổng thành phần: {total}%</span><Pill tone={percentOk ? "ok" : "bad"}>{percentOk ? "Đủ 100%" : "Chưa hợp lệ"}</Pill>
            </div>
            <div className="flex items-center justify-between gap-2 border-b pb-3">
              <span>Chuỗi cung ứng</span><Pill tone={d.sources.length ? "ok" : "warn"}>{d.sources.length} mắt xích</Pill>
            </div>
            <div className="flex items-center justify-between gap-2 border-b pb-3">
              <span>Bằng chứng đã đối chiếu</span><Pill tone="info">{evidences.filter((x) => evidenceStatus(x) === "Đã đối chiếu với tiêu chí của buyer").length}/{evidences.length}</Pill>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Bản công bố gần nhất</span><strong>{snapshot ? "v" + snapshot.version : "Chưa có"}</strong>
            </div>
          </div>
          <p className="mt-5 rounded-lg border border-border bg-muted/50 p-3 text-[13px] text-muted-foreground">
            Hộ chiếu này là <strong>bản thử nghiệm có cấu trúc</strong>, không phải xác nhận đạt ESPR hoặc đã đăng ký EU Registry. Các trường DPP dệt may chính thức phụ thuộc văn bản EU chuyên ngành.
          </p>
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="surface-card p-6">
          <div className="flex flex-wrap justify-between gap-3">
            <div><p className="text-[12px] font-bold tracking-wide text-primary uppercase">03 / Thành phần</p><h2 className="mt-1 text-[20px] font-bold">Vật liệu & nguồn gốc</h2></div>
            <Button size="sm" variant="outline" onClick={() => patchDpp({ composition: [...d.composition, { material: "", percent: 0, origin: "" }] }, "Thêm thành phần")}>+ Thêm vật liệu</Button>
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">Tỷ lệ vật liệu cần cộng đủ 100%. Không tự suy diễn thành phần từ báo cáo ISO.</p>
          <div className="mt-4 space-y-3">
            {d.composition.map((item, i) => (
              <div key={i} className="rounded-lg border border-border p-3">
                <div className="grid gap-2 sm:grid-cols-[1.1fr_90px_1fr]">
                  <label className="text-[12px] font-medium">Vật liệu
                    <Input className="mt-1" defaultValue={item.material} key={p.id + "-mat-" + i + "-" + item.material}
                      onBlur={(e) => e.target.value !== item.material && patchDpp({ composition: d.composition.map((x, n) => n === i ? { ...x, material: e.target.value } : x) }, "Cập nhật vật liệu")} />
                  </label>
                  <label className="text-[12px] font-medium">Tỷ lệ %
                    <Input className="mt-1" type="number" min={0} max={100} step="0.1" defaultValue={item.percent}
                      onBlur={(e) => Number(e.target.value) !== item.percent && patchDpp({ composition: d.composition.map((x, n) => n === i ? { ...x, percent: Number(e.target.value) } : x) }, "Cập nhật tỷ lệ")} />
                  </label>
                  <label className="text-[12px] font-medium">Nguồn gốc khai báo
                    <Input className="mt-1" defaultValue={item.origin} key={p.id + "-origin-" + i + "-" + item.origin}
                      onBlur={(e) => e.target.value !== item.origin && patchDpp({ composition: d.composition.map((x, n) => n === i ? { ...x, origin: e.target.value } : x) }, "Cập nhật nguồn gốc")} />
                  </label>
                </div>
                <button className="mt-2 text-[12.5px] font-medium text-destructive hover:underline" onClick={() => patchDpp({ composition: d.composition.filter((_, n) => n !== i) }, "Bỏ thành phần")} type="button">Bỏ dòng</button>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card p-6">
          <div className="flex flex-wrap justify-between gap-3">
            <div><p className="text-[12px] font-bold tracking-wide text-primary uppercase">04 / Chuỗi cung ứng</p><h2 className="mt-1 text-[20px] font-bold">Mắt xích & đối tác</h2></div>
            <Button size="sm" variant="outline" onClick={() => patchDpp({ sources: [...d.sources, { stage: "", supplier: "", country: "" }] }, "Thêm mắt xích")}>+ Thêm mắt xích</Button>
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">Ghi rõ đơn vị khai báo; dữ liệu chưa được kiểm chứng không được trình bày như đã xác thực.</p>
          <div className="mt-4 space-y-3">
            {d.sources.map((item, i) => (
              <div key={i} className="rounded-lg border border-border p-3">
                <div className="grid gap-2 sm:grid-cols-3">
                  {(["stage", "supplier", "country"] as const).map((k) => (
                    <label key={k} className="text-[12px] font-medium">
                      {k === "stage" ? "Công đoạn" : k === "supplier" ? "Nhà cung cấp" : "Quốc gia"}
                      <Input className="mt-1" defaultValue={item[k]} key={p.id + "-stage-" + i + "-" + k + "-" + item[k]}
                        onBlur={(e) => e.target.value !== item[k] && patchDpp({ sources: d.sources.map((x, n) => n === i ? { ...x, [k]: e.target.value } : x) }, "Cập nhật chuỗi nguồn")} />
                    </label>
                  ))}
                </div>
                <button className="mt-2 text-[12.5px] font-medium text-destructive hover:underline" type="button" onClick={() => patchDpp({ sources: d.sources.filter((_, n) => n !== i) }, "Bỏ mắt xích")}>Bỏ dòng</button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="surface-card mt-5 p-6">
        <p className="text-[12px] font-bold tracking-wide text-primary uppercase">05 / Kho dữ liệu dùng chung</p>
        <h2 className="mt-1 text-[20px] font-bold">Dùng lại bằng chứng có phân quyền</h2>
        <p className="mt-1 text-[13.5px] text-muted-foreground">
          Dữ liệu từ yêu cầu truy xuất có thể phục vụ DPP khi cùng sản phẩm/LOT, được xác minh và chủ dữ liệu cho phép.
          Không mặc định chứng nhận ISO là yêu cầu pháp lý hoặc kết luận sản phẩm tuân thủ EU.
        </p>
        <div className="mt-4 space-y-3">
          {evidences.length ? evidences.map((e) => {
            const verified = evidenceStatus(e) === "Đã đối chiếu với tiêu chí của buyer" && e.ownerGrant;
            return (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4">
                <div>
                  <p className="font-semibold">{e.standard} · {e.lot}</p>
                  <p className="text-[13px] text-muted-foreground">{e.ownerOrg} · Báo cáo {e.reportId} · {e.reportVersion}</p>
                  <div className="mt-2 flex items-center gap-2"><EvidencePill status={evidenceStatus(e)} />
                    <Link to="/doi-chieu/$id" params={{ id: e.id }} className="text-[13px] font-medium text-primary hover:underline">Xem đối chiếu</Link>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[13px]">
                  <input type="checkbox" className="size-4 accent-primary" checked={verified && d.share.evidenceIds.includes(e.id)}
                    disabled={!verified} onChange={(ev) => markSharedEvidence(e.id, ev.target.checked)} />
                  {verified ? "Cho phép công bố kết quả" : "Chờ QA và quyền chia sẻ"}
                </label>
              </div>
            );
          }) : <p className="text-[14px] text-muted-foreground">Chưa có bằng chứng liên kết với sản phẩm.</p>}
        </div>
        <p className="mt-4 text-[13px] text-muted-foreground">
          Dữ liệu môi trường/chứng nhận xanh chỉ được công bố khi có nguồn và bằng chứng phù hợp; ISO 105-C06 là phương pháp kiểm nghiệm chất lượng, không phải chứng nhận xanh.
        </p>
      </section>

      <section className="surface-card mt-5 p-6">
        <p className="text-[12px] font-bold tracking-wide text-primary uppercase">06 / Công bố có kiểm soát</p>
        <h2 className="mt-1 text-[20px] font-bold">DPP phiên bản & quyền truy cập</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {([
            ["composition", "Thành phần vật liệu"],
            ["sources", "Chuỗi nguồn gốc"],
            ["environment", "Tuyên bố môi trường có bằng chứng"],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-start gap-2 rounded-lg border border-border p-3 text-[13px]">
              <input className="mt-0.5 size-4 accent-primary" type="checkbox" checked={d.share[key]}
                onChange={(e) => patchDpp({ share: { ...d.share, [key]: e.target.checked } }, "Đổi quyền xem " + label)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button size="lg" disabled={!canPublish} onClick={publish}>
            {snapshot ? "Công bố phiên bản cập nhật" : "Tạo DPP minh họa"}
          </Button>
          {snapshot ? <Button asChild variant="outline" size="lg"><Link to="/dpp/qr">Xem DPP đã công bố & QR</Link></Button> : null}
          <span className="text-[13px] text-muted-foreground">{snapshot ? "Bản công bố v" + snapshot.version + " · " + fmtDateTime(snapshot.publishedAt) : "Chưa có phiên bản đã công bố"}</span>
        </div>
        {!canPublish ? <p role="status" className="mt-3 text-[13px] text-amber">Chưa thể tạo DPP: thiếu định danh, thành phần chưa cộng đủ 100% hoặc thiếu chuỗi nguồn gốc.</p> : null}
        <div className="mt-5 border-t border-border pt-4">
          <h3 className="text-[15px] font-semibold">Lịch sử phiên bản và chỉnh sửa</h3>
          <ul className="mt-2 max-h-44 space-y-1 overflow-auto text-[13px] text-muted-foreground">
            {[...d.history].reverse().slice(0, 15).map((entry, i) => <li key={i}>{fmtDateTime(entry.at)} · v{entry.version} · {entry.note}</li>)}
          </ul>
        </div>
      </section>
    </>
  );
}
