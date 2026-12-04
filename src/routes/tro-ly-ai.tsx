import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Bot, Building2, CheckCircle2, CircleAlert,
  ClipboardList, Copy, LockKeyhole, MessageCircle, Send, ShieldCheck,
  Sparkles, UserRound, WandSparkles
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/tracepass/AppShell";
import { LiveAiWorkspace } from "@/components/tracepass/LiveAiWorkspace";
import { AiMessageContent } from "@/components/tracepass/AiMessageContent";
import { WorkspaceGate } from "@/components/tracepass/WorkspaceGate";
import { buildDemoRuleGuidance } from "@/lib/tracepass/demo-guidance";
import { DemoEntryLink, exitDemo, useDemoMode } from "@/lib/tracepass/demo-mode";
import type { Workspace } from "@/lib/tracepass/workspace";
import { buildAiContextPack, parseAiFocus, parseAiRef, type AiFocus, type AiReference } from "@/lib/tracepass/ai-context";

type AssistantSearch={
  focus:AiFocus;
  ref:string;
  mode?:"demo"|"live";
  org?:string;
  request?:string;
};
export const Route = createFileRoute("/tro-ly-ai")({
  validateSearch: (search: Record<string, unknown>):AssistantSearch => ({
    focus: parseAiFocus(search["focus"]),
    ref: parseAiRef(search["ref"]),
    ...(search["mode"]==="live" ? {mode:"live" as const} : {}),
    ...(typeof search["org"]==="string" ? {org:parseAiRef(search["org"])} : {}),
    ...(typeof search["request"]==="string" ? {request:parseAiRef(search["request"])} : {}),
  }),
  head: () => ({ meta: [
    { title: "Trợ lý AI hỏi–đáp | TRACEPASS" },
    { name: "description", content: "Hỏi đáp nghiệp vụ PO/LOT, ISO, Buyer và DPP trong không gian SME." },
  ] }),
  component: AssistantPage,
});

type Message = { role: "user" | "assistant"; content: string; citations?: AiReference[] };
type Availability = "checking" | "ready" | "not-configured";



function AssistantPage() {
  const demo = useDemoMode();
  const { focus, ref, mode, org, request } = Route.useSearch();
  useEffect(()=>{
    if(mode!=="live"||!demo||typeof window==="undefined")return;
    // An explicit Cloud route must never inherit the prior browser-demo mode.
    const url=new URL(window.location.href);
    url.searchParams.delete("demo");
    exitDemo(url.pathname+url.search);
  },[mode,demo]);
  if (mode==="live" && org && request)
    return <AppShell><LiveAiWorkspace orgId={org} requestId={request}/></AppShell>;
  if (mode==="live")
    return <AppShell><div className="mx-auto max-w-3xl rounded-3xl border border-border bg-card p-7 sm:p-10">
      <h1 className="text-2xl font-bold">Chọn yêu cầu trong TRACEPASS Cloud</h1>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">Để AI chỉ đọc dữ liệu đúng tổ chức, vui lòng mở cổng cộng tác, chọn doanh nghiệp SME và một yêu cầu PO/LOT. Sau đó bấm “Mở trợ lý AI” ngay trong hồ sơ.</p>
      <Link to="/hop-tac" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Về cổng cộng tác Cloud</Link>
    </div></AppShell>;
  if (!demo) return <AppShell><div className="mx-auto max-w-3xl rounded-3xl border border-border bg-card p-7 sm:p-10">
    <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><Sparkles/></div>
    <h1 className="mt-5 text-3xl font-bold">Trợ lý AI TRACEPASS</h1>
    <p className="mt-4 text-sm leading-7 text-muted-foreground">Môi trường doanh nghiệp thật chỉ được gửi dữ liệu có quyền sau khi xác thực người dùng và tổ chức. Bản hỏi–đáp dùng dữ liệu minh họa có thể truy cập không cần tài khoản.</p>
    <DemoEntryLink destination={"/tro-ly-ai?focus=" + focus + "&ref=" + ref} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground">
      Mở Trợ lý AI với dữ liệu mẫu <ArrowRight size={17}/>
    </DemoEntryLink>
  </div></AppShell>;
  return <AppShell><WorkspaceGate>{ws=><AssistantChat ws={ws} focus={focus} referenceId={ref}/>}</WorkspaceGate></AppShell>;
}

function AssistantChat({ ws, focus, referenceId }: {ws:Workspace; focus:AiFocus; referenceId:string}) {
  const pack=buildAiContextPack(ws, focus, referenceId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [availability, setAvailability] = useState<Availability>("checking");
  const [aiProvider, setAiProvider] = useState("");
  const [memoryReady, setMemoryReady] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const sessionKey="tracepass.ai.chat.v3." + pack.focus + "." + pack.referenceId;
  useEffect(()=>{
    setMemoryReady(false);
    try {
      const raw=sessionStorage.getItem(sessionKey);
      if (!raw) setMessages([]);
      else {
        const parsed:unknown=JSON.parse(raw);
        setMessages(Array.isArray(parsed) ? parsed.slice(-12).filter((m):m is Message=>
          !!m && typeof m==="object" &&
          (m.role==="user"||m.role==="assistant") && typeof m.content==="string"
        ).map(m=>({role:m.role,content:m.content.slice(0,5000)})) : []);
      }
    } catch {setMessages([]);}
    setMemoryReady(true);
  },[sessionKey]);
  useEffect(()=>{
    if (!memoryReady)return;
    try {
      sessionStorage.setItem(sessionKey,JSON.stringify(messages.slice(-12).map(m=>({
        role:m.role,content:m.content
      }))));
    } catch { /* Storage may be full or disabled */ }
  },[messages,sessionKey,memoryReady]);
  useEffect(() => {
    const controller=new AbortController();
    fetch("/api/tracepass-ai", { signal:controller.signal, cache:"no-store" })
      .then(async resp => {
        if (!resp.ok) throw new Error("unavailable");
        return await resp.json() as {available?:boolean;provider?:string};
      })
      .then(data => {setAvailability(data.available ? "ready" : "not-configured");setAiProvider(data.provider??"");})
      .catch(() => { if(!controller.signal.aborted) setAvailability("not-configured"); });
    return () => controller.abort();
  }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); },[messages,pending,error]);

  const context={
    ...pack.summary,
    focus:pack.focus,
    referenceId:pack.referenceId,
    blockers:pack.blockers,
    references:pack.references,
  };
  function clearConversation(){
    setMessages([]);
    setDraft("");
    setError("");
    try{sessionStorage.removeItem(sessionKey);}catch{/* no persistent session */}
  }

  async function ask(value?:string) {
    const question=(value??draft).trim();
    if (!question || pending || availability==="checking") return;
    if (!pack.references.length) {setError("Không tìm thấy đúng hồ sơ đã chọn. Hãy mở PO/LOT hợp lệ trước khi hỏi.");return;}
    if (question.length>1000) { setError("Câu hỏi tối đa 1.000 ký tự."); return; }
    setDraft("");
    setError("");
    const past=messages.slice(-6).map(m=>({role:m.role,content:m.content}));
    setMessages(prev=>[...prev,{role:"user",content:question}]);
    setPending(true);
    try {
      if (availability !== "ready") {
        const guidance=buildDemoRuleGuidance(pack,question);
        setMessages(prev=>[...prev,{role:"assistant",content:guidance.answer,citations:guidance.citations}]);
        return;
      }
      const response=await fetch("/api/tracepass-ai",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({mode:"demo",question,history:past,context}),
      });
      const data=await response.json() as {answer?:string;error?:string;mode?:string;citations?:Array<{id?:string}>};
      if (!response.ok || !data.answer || data.mode!=="generative") {
        throw new Error(data.error||"Không nhận được câu trả lời từ mô hình AI.");
      }
      const citedIds=new Set(data.citations?.map(item=>item.id)??[]);
      const citations=pack.references.filter(source=>citedIds.has(source.id));
      setMessages(prev=>[...prev,{role:"assistant",content:data.answer!,citations}]);
    }catch(cause){
      const message=cause instanceof Error?cause.message:"Không thể kết nối AI.";
      // Do not pretend that a failed model request was answered by AI.
      setMessages(prev=>prev.slice(0,-1));
      setDraft(question);
      setError("AI tạo sinh chưa phản hồi: "+message+" Câu hỏi của bạn được giữ lại để thử lại.");
    }finally{setPending(false);}
  }

  return <div className="mx-auto max-w-[1300px] space-y-5">
    <header className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#0b4154] via-[#0b5b62] to-[#1d735a] p-6 text-white sm:p-9">
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide"><Bot size={16}/> WORKSPACE SME · TRỢ LÝ HỎI–ĐÁP</span>
          <h1 className="mt-5 text-3xl font-extrabold sm:text-4xl">Hỏi Trợ lý AI TRACEPASS</h1>
          <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-lg border border-emerald-200/30 bg-white/10 px-3 py-2 text-sm font-semibold">Đang hỗ trợ: {pack.heading}</p>
          <p className="mt-3 text-sm leading-7 text-white/80">Hỏi về tiến độ yêu cầu Buyer, PO/LOT, chứng từ thiếu, ISO và khả năng tạo DPP. AI chỉ tư vấn; QA và người phụ trách vẫn là bên xác nhận.</p>
        </div>
        <a href={pack.returnTo} className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20"><ArrowLeft size={16}/> Về đúng hồ sơ đang xử lý</a>
      </div>
    </header>

    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,.75fr)]">
      <section className="flex min-h-[590px] min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm" aria-label="Trò chuyện với Trợ lý AI">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Sparkles size={20}/></span>
            <div><p className="font-bold">Trợ lý AI nghiệp vụ</p><p className="text-xs text-muted-foreground">Ngữ cảnh: {pack.heading} · dữ liệu demo, chưa xác thực máy chủ</p></div>
          </div>
          {availability==="checking"
            ? <span className="text-xs font-semibold text-muted-foreground">Đang kiểm tra kết nối AI…</span>
            : availability==="ready"
              ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><CheckCircle2 size={14}/> AI tạo sinh: {aiProvider==="workers-ai"?"Cloudflare Workers AI":"AI Gateway"}</span>
              : <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700"><CircleAlert size={14}/> Gợi ý dự phòng theo quy tắc</span>}
          {messages.length>0&&<button type="button" onClick={clearConversation}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-bold text-muted-foreground hover:bg-muted">Xóa cuộc trò chuyện</button>}
        </div>
        <div className="min-h-[300px] flex-1 space-y-5 overflow-y-auto bg-[#fafcfb] p-5 sm:p-7" aria-live="polite">
          {!pack.references.length&&<div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">Không tìm thấy hồ sơ PO/LOT hoặc tài liệu theo đường dẫn hiện tại. TRACEPASS không tự lấy hồ sơ khác để trả lời. Vui lòng mở yêu cầu hợp lệ.</div>}
          {messages.length===0&&pack.references.length>0&&<div className="mx-auto max-w-lg py-8 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-700"><MessageCircle size={26}/></div>
            <h2 className="mt-5 text-xl font-bold">Doanh nghiệp cần hỗ trợ điều gì?</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">AI nhận trạng thái hiện tại của hồ sơ này, chỉ tham khảo metadata và điều kiện QA; không đọc file gốc PDF/ảnh.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">{pack.prompts.map(q=>
              <button key={q} type="button" disabled={pending||availability==="checking"} onClick={()=>void ask(q)}
                className="rounded-xl border border-border bg-white p-3 text-left text-xs font-medium leading-5 transition hover:border-primary/40 hover:shadow-sm disabled:opacity-55">{q}</button>)}</div>
          </div>}
          {messages.map((msg,i)=><div key={i} className={"flex gap-3 "+(msg.role==="user"?"justify-end":"justify-start")}>
            {msg.role==="assistant"&&<span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800"><Bot size={17}/></span>}
            <div className={"max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-7 whitespace-pre-wrap break-words sm:max-w-[82%] "+(msg.role==="user"?"bg-primary text-primary-foreground":"border border-border bg-white text-foreground")}>
              {msg.role==="assistant"?<AiMessageContent content={msg.content}/>:<p className="whitespace-pre-wrap">{msg.content}</p>}
              {msg.role==="assistant"&&msg.citations&&msg.citations.length>0&&
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  {msg.citations.map(cite=><a key={cite.id} href={cite.href} title={cite.detail}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:underline">
                    [{cite.id}] Xem nguồn
                  </a>)}
                </div>}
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
            <textarea id="tracepass-ai-question" rows={2} value={draft} maxLength={1000}
              onChange={event=>setDraft(event.target.value)}
              onKeyDown={event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();void ask();}}}
              placeholder="Ví dụ: Với PO-45812, tôi cần bổ sung chứng từ nào trước khi phản hồi Buyer?"
              className="min-h-[64px] min-w-0 flex-1 resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15" />
            <button type="submit" disabled={pending||availability==="checking"||!draft.trim()||!pack.references.length}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 font-bold text-primary-foreground disabled:opacity-40"><Send size={16}/><span className="hidden sm:inline">Gửi</span></button>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">Enter để gửi · Shift+Enter xuống dòng · Gói dữ liệu tham chiếu là metadata DEMO, chưa đọc nội dung tệp. Không nhập thông tin mật.</p>
        </form>
      </section>

      <aside className="space-y-4">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-bold"><ClipboardList className="size-5 text-primary"/> Dữ liệu & căn cứ AI tham chiếu</h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">Nguồn hiển thị dưới đây lấy từ các bản ghi DEMO trên trình duyệt, không phải chứng nhận đã kiểm chứng. Nhấn để mở đúng hồ sơ.</p>
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">Các lỗi đang chặn QA: {pack.blockers.length}</p>
          <div className="mt-4 max-h-[530px] space-y-2 overflow-y-auto">
            {pack.references.map(source=><a key={source.id} href={source.href}
              className="block rounded-xl border border-border/80 bg-muted/20 p-3 transition hover:border-primary/40 hover:bg-muted/40">
              <p className="text-[11px] font-bold uppercase tracking-wide text-primary">{source.id} · {source.kind}</p>
              <p className="mt-1 text-sm font-semibold leading-5">{source.title}</p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">Trạng thái: {source.status}</p>
              <p className="mt-1 line-clamp-3 text-xs leading-5 text-muted-foreground">{source.detail}</p>
            </a>)}
          </div>
          <a href={pack.returnTo} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">
            Quay lại hồ sơ đang làm <ArrowRight size={16}/>
          </a>
        </section>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs leading-6 text-amber-950">
          <div className="flex items-center gap-2 font-bold"><ShieldCheck size={18}/> Giới hạn nghiệp vụ AI</div>
          <p className="mt-2">AI hỗ trợ xác định dữ liệu còn thiếu, lập checklist và soạn nháp. Không tự kiểm tra tính xác thực file PDF, không thay QA, không tự gửi Buyer hay công bố DPP.</p>
          {availability==="not-configured"&&<p className="mt-3 font-semibold">Chưa kết nối được mô hình AI tạo sinh. Hướng dẫn theo quy tắc chỉ hỗ trợ một số dạng câu hỏi và sẽ được ghi rõ nhãn; không phải AI thật. Có thể bật Cloudflare Workers AI bằng binding máy chủ mà không cần Lovable credits.</p>}
        </div>
      </aside>
    </div>
  </div>;
}
