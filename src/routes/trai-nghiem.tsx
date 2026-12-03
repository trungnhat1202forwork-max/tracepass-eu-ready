import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowLeft, ArrowRight, Building2, CheckCircle2, ClipboardCheck,
  ClipboardList, Copy, FileText, LockKeyhole, Network, RotateCcw,
  ShieldCheck, Sparkles, Users, QrCode,
} from "lucide-react";
import { Brandmark } from "@/components/tracepass/Brandmark";
import { SupplyNetwork } from "@/components/tracepass/SupplyNetwork";
import { RealQr } from "@/components/tracepass/RealQr";
import { seedWorkspace, buildPublicDpp, encodePayload } from "@/lib/tracepass/workspace";

export const Route = createFileRoute("/trai-nghiem")({
  // Older shared links must not open a second independent 5-step product.
  // Always continue at the canonical 6-step workflow with the same demo seed.
  beforeLoad: () => {
    throw redirect({ to: "/quy-trinh", search: { demo: "1" }, replace: true });
  },
  head: () => ({ meta: [
    { title: "Trải nghiệm minh họa TRACEPASS | Buyer · SME · Supplier" },
    { name: "description", content: "Tình huống mô phỏng luồng PO/LOT, nhà cung cấp, QA, phản hồi Buyer và DPP; không sử dụng dữ liệu thật." },
  ] }),
  component: DemoExperience,
});

type Role = "buyer" | "sme" | "supplier";
type Stage = 0 | 1 | 2 | 3 | 4;
const roleName: Record<Role, string> = { buyer: "Khách hàng Buyer", sme: "Doanh nghiệp SME", supplier: "Nhà cung cấp" };
const steps = [
  "Buyer gửi yêu cầu",
  "Supplier gửi minh chứng",
  "SME & QA kiểm tra",
  "Soạn phản hồi Buyer",
  "Tạo DPP & QR minh họa",
] as const;
const sample = seedWorkspace();
const request = sample.requests[0]!;
const product = sample.products[0]!;
const evidence = sample.evidence[0]!;

function DemoExperience() {
  const [role, setRole] = useState<Role>("sme");
  const [stage, setStage] = useState<Stage>(0);
  const [draft, setDraft] = useState("");
  const [dppUrl, setDppUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const completed = useMemo(() => stage >= 4, [stage]);

  function reset() {
    setStage(0); setRole("sme"); setDraft(""); setDppUrl(""); setCopied(false);
  }

  function prepareDraft() {
    // This is an explicitly labelled, rules-based demonstration.
    // It is NOT a request to an LLM or an automated compliance determination.
    const evidenceLine = stage >= 1
      ? `Nhà cung cấp đã gửi thông tin về báo cáo ${evidence.reportId} cho LOT ${evidence.lot} (chứng từ minh họa, chưa xác thực PDF thật).`
      : "Chưa nhận được báo cáo kiểm nghiệm từ nhà cung cấp.";
    const qaLine = stage >= 2
      ? "QA đã hoàn thành bước đối chiếu minh họa; chưa có xác nhận pháp lý hoặc chứng nhận EU."
      : "Bước QA chưa hoàn tất; không thể coi hồ sơ là đã được xác nhận.";
    const text = [
      `Kính gửi ${request.buyer},`,
      `Về yêu cầu truy xuất theo PO ${request.po}, LOT ${request.lots.join(", ")} đối với sản phẩm ${product.name} (${product.sku}), doanh nghiệp xin cập nhật tiến độ:`,
      `1. Nguồn sản phẩm: ${product.dpp.sources.map((s) => s.stage + " – " + s.supplier).join("; ")} (dữ liệu do các bên khai báo).`,
      `2. Báo cáo kiểm nghiệm: ${evidenceLine}`,
      `3. Xác nhận: ${qaLine}`,
      "4. Cần bổ sung: tệp PDF gốc có thể kiểm chứng, phiên bản chứng từ và các hạng mục checklist còn thiếu trước khi phản hồi chính thức.",
      "Nội dung trên là bản NHÁP MINH HỌA, không phải kết luận về sự phù hợp quy định EU.",
    ].join("\n\n");
    setDraft(text);
    if (stage === 2) setStage(3); // QA remains mandatory before DPP.
  }

  function makeDpp() {
    if (stage < 3) return;
    const publicData = buildPublicDpp({
      ...product,
      dpp: { ...product.dpp, status: "Đã công bố", publishedAt: new Date().toISOString() },
    }, []); // No fictional laboratory PDF is exposed as verified evidence.
    const url = new URL("/dpp/cong-khai/" + product.id, window.location.origin);
    url.searchParams.set("data", encodePayload(publicData));
    setDppUrl(url.href);
    setStage(4);
  }

  async function copyDraft() {
    if (!draft) return;
    try { await navigator.clipboard.writeText(draft); setCopied(true); }
    catch { setCopied(false); }
  }

  return <div className="min-h-screen bg-[#f7faf9] text-foreground">
    <header className="sticky top-0 z-20 border-b border-border bg-white/95 px-4 py-3 backdrop-blur sm:px-7">
      <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-3"><Brandmark className="size-10"/><span className="block"><strong className="block leading-tight">TRACEPASS</strong><small className="text-muted-foreground">ToLocal, GoGlobal</small></span></Link>
        <div className="flex items-center gap-2"><span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">DỮ LIỆU MINH HỌA</span>
          <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold hover:bg-muted" aria-label="Đặt lại toàn bộ tình huống minh họa"><RotateCcw size={16}/> Đặt lại</button>
          <Link to="/" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft size={16}/> Trang chủ</Link>
        </div>
      </div>
    </header>
    <main className="mx-auto w-full max-w-[1280px] px-4 pb-20 pt-8 sm:px-7 lg:pt-12">
      <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.15em] text-emerald">TRACEPASS · Luồng trình diễn cho BGK</p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Từ yêu cầu Buyer đến DPP — trên cùng một chuỗi dữ liệu.</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">Bạn có thể lần lượt đóng vai Buyer, SME và Supplier để xem sự phối hợp. Mọi nội dung ở trang này đều là dữ liệu giả định dành cho trình diễn; không cần tài khoản hay ghi vào Supabase Cloud.</p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Tình huống có sẵn</p>
          <h2 className="mt-2 text-lg font-bold">{request.buyer} → {sample.org}</h2>
          <p className="mt-2 text-sm text-muted-foreground">Sản phẩm: {product.name} · {product.sku}</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><div className="rounded-lg bg-muted/50 p-3"><span className="block text-xs text-muted-foreground">Đơn hàng</span><strong>{request.po}</strong></div><div className="rounded-lg bg-muted/50 p-3"><span className="block text-xs text-muted-foreground">Mã lô</span><strong>{request.lots[0]}</strong></div></div>
        </div>
      </div>
      <section className="mt-8 rounded-2xl border border-border bg-white p-4 sm:p-6" aria-label="Tiến độ luồng dữ liệu">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Tiến độ xử lý tình huống</h2><span className="text-xs text-muted-foreground">Bước {Math.min(stage + 1, 5)}/5 · thao tác được trong bản minh họa</span></div>
        <div className="mt-5 grid gap-2 sm:grid-cols-5">
          {steps.map((title, index) => <div key={title} className={"rounded-xl border p-3 " + (index <= stage ? "border-emerald/30 bg-emerald/5" : "border-border bg-muted/20")}>
            <div className="flex items-center gap-2"><span className={"flex size-7 items-center justify-center rounded-full text-xs font-bold " + (index <= stage ? "bg-emerald text-white" : "bg-muted text-muted-foreground")}>{index < stage || completed ? <CheckCircle2 size={17}/> : index + 1}</span><span className="text-xs font-semibold">{title}</span></div>
          </div>)}
        </div>
      </section>
      <section className="mt-6" aria-label="Chọn góc nhìn minh họa">
        <div className="flex flex-wrap items-center gap-2">
          {(["buyer","sme","supplier"] as const).map((r) => <button type="button" key={r} onClick={() => setRole(r)} aria-pressed={role === r}
            className={"inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition " + (role === r ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white hover:bg-muted")}>
            {r === "buyer" ? <Users size={17}/> : r === "sme" ? <Building2 size={17}/> : <Network size={17}/>}
            {roleName[r]}
          </button>)}
        </div>
      </section>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-[26px] border border-border bg-white p-5 shadow-sm sm:p-8" aria-label={"Giao diện " + roleName[role]}>
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs font-bold uppercase tracking-[.15em] text-primary">{roleName[role]} / Trải nghiệm minh họa</span><span className="rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">Không cấp quyền thật</span></div>
          {role === "buyer" ? <>
            <h2 className="mt-4 text-2xl font-bold">Yêu cầu truy xuất của Buyer</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">Nordic Apparel AB cần hồ sơ truy xuất theo PO và LOT. Sau khi nhận yêu cầu, doanh nghiệp SME điều phối nhà cung cấp để hoàn thiện dữ liệu.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Info label="Buyer" value={request.buyer}/><Info label="Mã PO / LOT" value={request.po + " / " + request.lots[0]}/>
              <Info label="Hạng mục cần có" value="Nguồn sợi, báo cáo ISO 105-C06, chứng từ nguồn"/><Info label="Trạng thái" value={stage >= 4 ? "Đã tạo DPP minh họa" : stage >= 2 ? "Đang được SME xử lý" : "Chờ SME hoàn thiện hồ sơ"}/>
            </div>
            <div className="mt-6 rounded-xl border border-emerald/30 bg-emerald/5 p-4 text-sm">Yêu cầu mẫu đã có sẵn. Hãy chuyển sang Nhà cung cấp để trình diễn việc nộp tài liệu.</div>
            <button onClick={() => setRole("supplier")} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Xem phía nhà cung cấp <ArrowRight size={17}/></button>
          </> : null}
          {role === "supplier" ? <>
            <h2 className="mt-4 text-2xl font-bold">Hồ sơ nhà cung cấp GreenWeave</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">Supplier thấy đúng yêu cầu đã được SME giao: đối chiếu mã lô, bổ sung thông tin kiểm nghiệm và xác định phạm vi chia sẻ.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2"><Info label="Sản phẩm" value={product.name}/><Info label="LOT cần chứng minh" value={evidence.lot}/><Info label="Tiêu chuẩn" value={evidence.standard}/><Info label="Báo cáo tham chiếu" value={evidence.reportId}/></div>
            <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4 text-sm leading-6"><strong>Phạm vi chia sẻ:</strong> chỉ dành cho SME và QA theo yêu cầu PO/LOT này. Mô phỏng sự kiện gửi chứng từ; không tải file giả lên server, không tạo kiểm nghiệm thật.</div>
            <button type="button" disabled={stage !== 0} onClick={() => { setStage(1); setRole("sme"); }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
              <FileText size={18}/>{stage >= 1 ? "Đã mô phỏng nộp hồ sơ" : "Mô phỏng gửi hồ sơ cho SME"}
            </button>
          </> : null}
          {role === "sme" ? <>
            <h2 className="mt-4 text-2xl font-bold">Điều phối tại Vision Textile JSC</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">SME có hai công việc ngang cấp: phản hồi yêu cầu truy xuất và tạo DPP. Trợ lý soạn thảo sử dụng dữ liệu đã có, không được tự kết luận thay QA.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4"><ClipboardList className="text-blue-700" size={23}/><h3 className="mt-3 font-bold">01 · Quản lý yêu cầu</h3><p className="mt-2 text-sm text-muted-foreground">Buyer → PO / LOT → Supplier → QA → phản hồi</p></div>
              <div className="rounded-xl border border-emerald/25 bg-emerald/5 p-4"><QrCode className="text-emerald" size={23}/><h3 className="mt-3 font-bold">02 · Quản lý DPP</h3><p className="mt-2 text-sm text-muted-foreground">Dữ liệu sản phẩm → quyền chia sẻ → phiên bản → QR</p></div>
            </div>
            <div className="mt-6 rounded-xl border border-border bg-muted/30 p-5">
              <h3 className="flex items-center gap-2 font-bold"><ClipboardCheck size={19} className="text-primary"/> Kiểm tra hồ sơ trước phản hồi</h3>
              <p className="mt-2 text-sm text-muted-foreground">{stage === 0 ? "Supplier chưa nộp tài liệu minh họa." : stage === 1 ? "Đã nhận bộ metadata minh họa; cần QA kiểm tra." : "Bước QA trong kịch bản minh họa đã hoàn thành; chưa thay thế kiểm tra hồ sơ thật."}</p>
              <button type="button" disabled={stage !== 1} onClick={() => setStage(2)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
                <ShieldCheck size={17}/> {stage >= 2 ? "Đã đối chiếu trong kịch bản" : "Mô phỏng QA đối chiếu"}
              </button>
              {stage === 0 && <button type="button" onClick={() => setRole("supplier")} className="ml-3 text-sm font-bold text-primary underline">Sang Supplier</button>}
            </div>
            <div id="tro-ly-ai" className="mt-6 rounded-2xl border border-violet-200 bg-[#faf8ff] p-5">
              <div className="flex flex-wrap items-center gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><Sparkles size={21}/></span><div><h3 className="font-bold">Trợ lý AI tạo sinh cho SME</h3><p className="mt-1 text-xs text-violet-800">Bản minh họa quy trình soạn thảo — CHƯA gọi mô hình AI thật</p></div></div>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">Trong sản phẩm thực tế, AI sẽ dự thảo email Buyer, tóm tắt hồ sơ, đề xuất dữ liệu còn thiếu và mô tả DPP dựa trên chứng từ được quyền truy cập. Hiện chức năng dưới đây dùng mẫu có quy tắc để thử luồng, không được giới thiệu là mô hình AI đang vận hành.</p>
              <button type="button" onClick={prepareDraft} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#5a3d98] px-5 py-3 text-sm font-bold text-white hover:opacity-90"><Sparkles size={17}/> Tạo bản nháp minh họa</button>
              {draft && <div className="mt-5 rounded-xl border border-violet-100 bg-white p-4">
                <div className="flex items-center justify-between gap-3"><strong className="text-sm">Bản nháp phản hồi Buyer</strong><button onClick={() => void copyDraft()} className="inline-flex items-center gap-1 text-xs font-bold text-primary"><Copy size={15}/>{copied ? "Đã sao chép" : "Sao chép"}</button></div>
                <pre className="mt-4 whitespace-pre-wrap break-words font-sans text-[13px] leading-7 text-foreground">{draft}</pre>
                <p className="mt-3 text-xs font-semibold text-amber-700">Cần nhân sự rà soát và ký xác nhận trước khi gửi. Chưa thực sự gửi email.</p>
              </div>}
            </div>
            <div className="mt-6 rounded-xl border border-border p-5">
              <h3 className="font-bold">Tạo DPP và liên kết QR minh họa</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">DPP chỉ hiển thị dữ liệu sản phẩm được cho phép chia sẻ; không nhúng bằng chứng thử nghiệm chưa được xác thực.</p>
              <button type="button" disabled={stage < 3 || stage >= 4} onClick={makeDpp} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"><QrCode size={18}/> {stage >= 4 ? "Đã tạo liên kết" : "Tạo DPP & QR minh họa"}</button>
              {dppUrl && <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-emerald/25 bg-emerald/5 p-4"><RealQr value={dppUrl} className="size-24 shrink-0"/><div className="min-w-0 flex-1"><p className="font-semibold">DPP bản thử nghiệm · Chưa đăng ký EU Registry</p><a className="mt-2 block break-all text-sm font-medium text-primary underline" href={dppUrl} target="_blank" rel="noopener noreferrer">Mở DPP công khai minh họa</a><p className="mt-1 text-xs text-muted-foreground">Dữ liệu được nhúng trong URL, không có chữ ký xác thực máy chủ.</p></div></div>}
            </div>
          </> : null}
        </section>
        <aside className="space-y-5">
          <div className="rounded-[24px] border border-border bg-white p-5">
            <h2 className="font-bold">Những gì BGK có thể nhìn thấy</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6">
              <li className="flex gap-2"><CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald"/> Một yêu cầu Buyer có mã PO/LOT xác định</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald"/> Supplier có công việc và quyền chia sẻ riêng</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald"/> QA là điểm xác nhận bắt buộc</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-1 size-4 shrink-0 text-emerald"/> Bản nháp phản hồi và DPP có chọn lọc</li>
            </ul>
            <div className="mt-5 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-6 text-amber-900"><LockKeyhole size={17} className="mt-1 shrink-0"/> Đây là diễn tập độc lập trên trình duyệt. Không phải kiểm thử phân quyền giữa ba tài khoản thật hay bằng chứng EU.</div>
          </div>
          <div><SupplyNetwork compact/></div>
        </aside>
      </div>
    </main>
  </div>;
}
function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-border bg-white p-4"><span className="block text-xs font-medium text-muted-foreground">{label}</span><strong className="mt-1 block break-words text-sm">{value}</strong></div>;
}
