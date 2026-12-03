import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Bot, Building2, CheckCircle2, CircleAlert,
  ClipboardList, Copy, LockKeyhole, MessageCircle, Send, ShieldCheck,
  Sparkles, UserRound, WandSparkles
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/tracepass/AppShell";
import { WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { DemoEntryLink, useDemoMode } from "@/lib/tracepass/demo-mode";
import type { Workspace } from "@/lib/tracepass/workspace";
import { workflowSnapshot } from "@/lib/tracepass/demo-workflow";

export const Route = createFileRoute("/tro-ly-ai")({
  head: () => ({ meta: [
    { title: "Trợ lý AI hỏi–đáp | TRACEPASS" },
    { name: "description", content: "Hỏi đáp nghiệp vụ PO/LOT, ISO, Buyer và DPP trong không gian SME." },
  ] }),
  component: AssistantPage,
});

type Message = { role: "user" | "assistant"; content: string };
type Availability = "checking" | "ready" | "not-configured";

const questions = [
  "Yêu cầu Buyer hiện thiếu chứng từ nào?",
  "Kiểm tra ISO 105-C06 theo ngưỡng Buyer như thế nào?",
  "Tôi cần làm gì trước khi QA xác nhận hồ sơ?",
  "Dữ liệu nào có thể tái sử dụng khi tạo DPP?",
];

function AssistantPage() {
  const demo = useDemoMode();
  if (!demo) return <AppShell><div className="mx-auto max-w-3xl rounded-3xl border border-border bg-card p-7 sm:p-10">
    <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><Sparkles/></div>
    <h1 className="mt-5 text-3xl font-bold">Trợ lý AI TRACEPASS</h1>
    <p className="mt-4 text-sm leading-7 text-muted-foreground">Môi trường doanh nghiệp thật chỉ được gửi dữ liệu có quyền sau khi xác thực người dùng và tổ chức. Bản hỏi–đáp dùng dữ liệu minh họa có thể truy cập không cần tài khoản.</p>
    <DemoEntryLink destination="/tro-ly-ai" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground">
      Mở Trợ lý AI với dữ liệu mẫu <ArrowRight size={17}/>
    </DemoEntryLink>
  </div></AppShell>;
  return <AppShell><WorkspaceGate>{ws=><AssistantChat ws={ws}/>}</WorkspaceGate></AppShell>;
}

function AssistantChat({ ws }: { ws: Workspace }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [availability, setAvailability] = useState<Availability>("checking");
  const bottom = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const s = workflowSnapshot(ws);
  const r = s?.request;
  const e = s?.iso;
  useEffect(() => {
    const controller=new AbortController();
    fetch("/api/tracepass-ai", { signal:controller.signal, cache:"no-store" })
      .then(async resp => {
        if (!resp.ok) throw new Error("unavailable");
        return await resp.json() as {available?:boolean};
      })
      .then(data => setAvailability(data.available ? "ready" : "not-configured"))
      .catch(() => { if(!controller.signal.aborted) setAvailability("not-configured"); });
    return () => controller.abort();
  }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); },[messages,pending,error]);

  const context = {
    buyer:r?.buyer??"", po:r?.po??"", lot:r?.lots.join(", ")??"",
    product:s?.product.name??"", deadline:r?.deadline??"",
    status:r?.exportedAt ? "Đã xuất phản hồi demo" : r?.confirmedBy ? "QA đã xác nhận trong demo" : "Chưa xuất phản hồi",
    checklist:r?.checklist.map(c=>c.label+": "+c.status)??[],
    iso:e?.result??"", buyerCriteria:e?.buyerCriteria??"",
    qa:r?.confirmedBy??"Chưa được QA xác nhận",
    dpp:s?.product.dpp.publishedSnapshot ? "DPP nguyên mẫu đã công bố" : "DPP nguyên mẫu chưa công bố",
  };

  async function ask(value?:string) {
    const question=(value??draft).trim();
    if (!question || pending) return;
    if (question.length>1000) { setError("Câu hỏi tối đa 1.000 ký tự."); return; }
    setDraft("");
    setError("");
    const past=messages.slice(-6);
    setMessages(prev=>[...prev,{role:"user",content:question}]);
    setPending(true);
    try {
      const response=await fetch("/api/tracepass-ai",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({mode:"demo",question,history:past,context}),
      });
      const data=await response.json() as {answer?:string;error?:string;mode?:string};
      if (!response.ok || !data.answer || data.mode!=="generative") {
        throw new Error(data.error||"Không nhận được câu trả lời từ mô hình AI.");
      }
      setMessages(prev=>[...prev,{role:"assistant",content:data.answer!}]);
    }catch(cause){
      const message=cause instanceof Error?cause.message:"Không thể kết nối AI.";
      setError(message);
      toast.error(message);
    }finally{setPending(false);}
  }

  return <div className="mx-auto max-w-[1300px] space-y-5">
    <header className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#0b4154] via-[#0b5b62] to-[#1d735a] p-6 text-white sm:p-9">
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide"><Bot size={16}/> WORKSPACE SME · TRỢ LÝ HỎI–ĐÁP</span>
          <h1 className="mt-5 text-3xl font-extrabold sm:text-4xl">Hỏi Trợ lý AI TRACEPASS</h1>
          <p className="mt-3 text-sm leading-7 text-white/80">Hỏi về tiến độ yêu cầu Buyer, PO/LOT, chứng từ thiếu, ISO và khả năng tạo DPP. AI chỉ tư vấn; QA và người phụ trách vẫn là bên xác nhận.</p>
        </div>
        <Link to="/tong-quan" className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20"><ArrowLeft size={16}/> Về workspace SME</Link>
      </div>
    </header>

    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,.75fr)]">
      <section className="flex min-h-[590px] min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm" aria-label="Trò chuyện với Trợ lý AI">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Sparkles size={20}/></span>
            <div><p className="font-bold">Trợ lý AI nghiệp vụ</p><p className="text-xs text-muted-foreground">Nguồn ngữ cảnh: bộ dữ liệu demo của Vision Textile</p></div>
          </div>
          {availability==="checking"
            ? <span className="text-xs font-semibold text-muted-foreground">Đang kiểm tra kết nối AI…</span>
            : availability==="ready"
              ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><CheckCircle2 size={14}/> Gateway đã cấu hình</span>
              : <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700"><CircleAlert size={14}/> Chưa kích hoạt Gateway</span>}
        </div>
        <div className="min-h-[300px] flex-1 space-y-5 overflow-y-auto bg-[#fafcfb] p-5 sm:p-7" aria-live="polite">
          {messages.length===0&&<div className="mx-auto max-w-lg py-8 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-700"><MessageCircle size={26}/></div>
            <h2 className="mt-5 text-xl font-bold">Doanh nghiệp cần hỗ trợ điều gì?</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">Chọn câu hỏi gợi ý hoặc nhập câu hỏi của riêng bạn. AI được cung cấp tình trạng dữ liệu PO/LOT mẫu để trả lời sát quy trình.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">{questions.map(q=>
              <button key={q} type="button" disabled={pending||availability!=="ready"} onClick={()=>void ask(q)}
                className="rounded-xl border border-border bg-white p-3 text-left text-xs font-medium leading-5 transition hover:border-primary/40 hover:shadow-sm disabled:opacity-55">{q}</button>)}</div>
          </div>}
          {messages.map((msg,i)=><div key={i} className={"flex gap-3 "+(msg.role==="user"?"justify-end":"justify-start")}>
            {msg.role==="assistant"&&<span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800"><Bot size={17}/></span>}
            <div className={"max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-7 whitespace-pre-wrap break-words sm:max-w-[82%] "+(msg.role==="user"?"bg-primary text-primary-foreground":"border border-border bg-white text-foreground")}>
              <p>{msg.content}</p>
              {msg.role==="assistant"&&<button type="button" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline" onClick={()=>navigator.clipboard.writeText(msg.content).then(()=>toast.success("Đã sao chép")).catch(()=>toast.error("Không thể sao chép"))}><Copy size={14}/> Sao chép</button>}
            </div>
            {msg.role==="user"&&<span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-700"><UserRound size={17}/></span>}
          </div>)}
          {pending&&<p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Sparkles className="size-4 animate-pulse"/> AI đang tổng hợp câu trả lời…</p>}
          {error&&<div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><CircleAlert className="mr-2 inline size-4"/>{error}</div>}
          <div ref={bottom}/>
        </div>
        <form className="border-t border-border bg-card p-4 sm:p-5" onSubmit={event=>{event.preventDefault();void ask()}}>
          <label htmlFor="tracepass-ai-question" className="mb-2 block text-xs font-bold text-muted-foreground">Câu hỏi của bạn</label>
          <div className="flex items-end gap-2">
            <textarea ref={input} id="tracepass-ai-question" rows={2} value={draft} maxLength={1000}
              onChange={event=>setDraft(event.target.value)}
              onKeyDown={event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();void ask();}}}
              placeholder="Ví dụ: Với PO-45812, tôi cần bổ sung chứng từ nào trước khi phản hồi Buyer?"
              className="min-h-[64px] min-w-0 flex-1 resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15" />
            <button type="submit" disabled={pending||availability!=="ready"||!draft.trim()}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 font-bold text-primary-foreground disabled:opacity-40"><Send size={16}/><span className="hidden sm:inline">Gửi</span></button>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">Enter để gửi · Shift+Enter xuống dòng · Không nhập chứng từ thật hoặc thông tin mật vào bản demo.</p>
        </form>
      </section>

      <aside className="space-y-4">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-bold"><ClipboardList className="size-5 text-primary"/> Dữ liệu AI đang tham chiếu</h2>
          <p className="mt-3 text-xs leading-6 text-muted-foreground">Chỉ gồm trường đã chọn của bộ dữ liệu mẫu. Không gửi tệp gốc, mật khẩu hay quyền Cloud.</p>
          <dl className="mt-5 space-y-4 text-sm">
            {[["Buyer",context.buyer],["PO",context.po],["LOT",context.lot],["ISO",e?.standard??""],["QA",context.qa],["DPP",context.dpp]].map(([name,value])=><div key={name} className="border-b border-border pb-3"><dt className="text-xs text-muted-foreground">{name}</dt><dd className="mt-1 break-words font-semibold">{value||"Chưa có dữ liệu"}</dd></div>)}
          </dl>
          <Link to="/quy-trinh" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Quay về quy trình xử lý <ArrowRight size={16}/></Link>
        </section>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs leading-6 text-amber-950">
          <div className="flex items-center gap-2 font-bold"><ShieldCheck size={18}/> Phạm vi sử dụng</div>
          <p className="mt-2">AI hỗ trợ giải thích và soạn gợi ý, không chứng nhận ISO, không tự đánh giá tuân thủ EU, không xác nhận QA và không công bố DPP.</p>
          {availability==="not-configured"&&<p className="mt-3 font-semibold">Chưa có kết nối AI tạo sinh đang hoạt động. Quản trị viên cần bật Lovable AI Gateway và cấp credits nếu cần.</p>}
        </div>
      </aside>
    </div>
  </div>;
}
