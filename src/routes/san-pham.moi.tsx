import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/tracepass/AppShell";
import { LocalStorageNote, WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { categories, countries } from "@/lib/tracepass/data";
import { mutate, newId, type Workspace, type WsProduct } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/san-pham/moi")({
  head: () => ({ meta: [{ title: "Tạo sản phẩm | TRACEPASS" }] }),
  component: CreateProduct,
});

function CreateProduct() {
  return <AppShell><PageHeader title="Tạo sản phẩm" description="Tạo hồ sơ sản phẩm thật trên thiết bị này, sau đó biên tập DPP từ dữ liệu vừa khai báo." />
    <LocalStorageNote /><WorkspaceGate>{(ws) => <Form ws={ws} />}</WorkspaceGate></AppShell>;
}

function Form({ ws }: { ws: Workspace }) {
  const navigate = useNavigate();
  const [name,setName] = useState("");
  const [sku,setSku] = useState("");
  const [batch,setBatch] = useState("");
  const [category,setCategory] = useState(categories[0] ?? "Dệt may");
  const [country,setCountry] = useState(countries[0] ?? "Đức");
  const [gtin,setGtin] = useState("");
  const [commodityCode,setCommodityCode] = useState("");
  const [description,setDescription] = useState("");
  const [error,setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !sku.trim() || !batch.trim()) { setError("Cần nhập tên sản phẩm, SKU và mã lô."); return; }
    if (ws.products.some((p) => p.sku.trim().toLowerCase() === sku.trim().toLowerCase())) { setError("SKU đã tồn tại trong danh sách sản phẩm trên thiết bị."); return; }
    const id=newId("product"), now=new Date().toISOString();
    const product: WsProduct = {
      id, name: name.trim(), sku: sku.trim(), category, market: "EU", country,
      gtin: gtin.trim(), commodityCode: commodityCode.trim(),
      description: [description.trim(), `Lô sản xuất: ${batch.trim()}`].filter(Boolean).join("\n"),
      createdAt: now,
      dpp: {
        version: 1, status: "Bản nháp", publishedAt: "",
        composition: [{ material: "", percent: 100, origin: "" }],
        sources: [],
        environment: [],
        share: { composition: false, sources: false, environment: false, evidenceIds: [] },
        history: [{ version:1, at: now, note: "Khởi tạo DPP bản nháp" }],
      },
    };
    try {
      mutate((w) => ({ ...w, products: [...w.products, product] }));
      void navigate({ to:"/dpp/san-pham/$id", params:{ id } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu sản phẩm trên thiết bị.");
    }
  }

  return <form onSubmit={submit} className="surface-card max-w-4xl space-y-6 p-6 md:p-8">
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="new-name">Tên sản phẩm *</Label><Input required id="new-name" value={name} onChange={(e)=>setName(e.target.value)} placeholder="Ví dụ: Áo thun cotton" /></div>
      <div className="space-y-2"><Label htmlFor="new-sku">SKU / mã kiểu *</Label><Input required id="new-sku" value={sku} onChange={(e)=>setSku(e.target.value)} placeholder="TS-001" /></div>
      <div className="space-y-2"><Label htmlFor="new-lot">Mã lô sản xuất *</Label><Input required id="new-lot" value={batch} onChange={(e)=>setBatch(e.target.value)} placeholder="LOT-001" /></div>
      <div className="space-y-2"><Label htmlFor="new-category">Danh mục</Label>
        <select id="new-category" value={category} onChange={(e)=>setCategory(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
          {categories.map((c)=><option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="space-y-2"><Label htmlFor="new-country">Quốc gia EU mục tiêu</Label>
        <select id="new-country" value={country} onChange={(e)=>setCountry(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
          {countries.map((c)=><option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="space-y-2"><Label htmlFor="new-gtin">GTIN (nếu có)</Label><Input id="new-gtin" value={gtin} onChange={(e)=>setGtin(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="new-hs">Mã HS / Commodity code</Label><Input id="new-hs" value={commodityCode} onChange={(e)=>setCommodityCode(e.target.value)} /></div>
      <div className="space-y-2 md:col-span-2"><Label htmlFor="new-description">Ghi chú</Label><Textarea id="new-description" value={description} onChange={(e)=>setDescription(e.target.value)} rows={3} /></div>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-3">
      <Button type="submit">Tạo sản phẩm và biên tập DPP</Button>
      <Button variant="outline" type="button" asChild><Link to="/san-pham">Hủy</Link></Button>
    </div>
    <p className="text-xs text-muted-foreground">Hồ sơ mới được lưu trong localStorage trên trình duyệt này. Chưa đồng bộ với cơ sở dữ liệu doanh nghiệp.</p>
  </form>;
}
