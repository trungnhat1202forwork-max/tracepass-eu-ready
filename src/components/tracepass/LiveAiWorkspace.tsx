import { AiMessageContent } from "@/components/tracepass/AiMessageContent";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { cloudEvidenceHref,parsePdfEvidenceRef } from "@/lib/tracepass/cloud-ai-evidence";
import {
  ArrowLeft, ArrowRight, Bot, CheckCircle2, CircleAlert, Clock3,
  FileCheck2, FileSearch, LockKeyhole, MessageCircle, Send, ShieldCheck, X, ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/tracepass/auth";
import { supabase } from "@/integrations/supabase/client";
import { exitDemo } from "@/lib/tracepass/demo-mode";

type Source = {
  id:string;title:string;kind:string;status:string;detail:string;
  href:string;verified:boolean;
};
type CloudSettings = {
  enabled:boolean;allow_document_text:boolean;plan_code:string;plan_status:string;
};
type Context = {
  configured:boolean;
  request:{id:string;po:string;lot:string;product_name:string};
  sources:Source[];
  blockers:string[];
  documents:Array<{id:string;filename:string;standard:string;lot:string;report_id:string}>;
  settings:CloudSettings|null;
  usage:{calls_used:number;limit:number};
  role:string;allowedToConfigure:boolean;
};
type Draft = {
  id:string;content:string;status:string;draft_kind:string;created_at:string;created_by:string;
  reviewed_at:string|null;source_ids:string[];
};
type Answer = { question:string;content:string;citations:Source[];warnings:string[];used:number };

export function LiveAiWorkspace({orgId,requestId}:{orgId:string;requestId:string}){
  const {session,user,loading:authLoading}=useAuth();
  // Dispose all old tenant/request/user React state on identity transition.
  if(authLoading)return <div className="surface-card p-8">Đang kiểm tra tài khoản Cloud…</div>;
  if(!session||!user)return <div className="mx-auto max-w-3xl rounded-3xl border bg-card p-8">
    <LockKeyhole className="text-primary" size={27}/>
    <h1 className="mt-4 text-2xl font-bold">Trợ lý AI dành cho doanh nghiệp</h1>
    <p className="mt-3 text-sm text-muted-foreground">Đăng nhập TRACEPASS Cloud để truy cập dữ liệu được cấp quyền; bản demo không dùng để đọc hồ sơ thật.</p>
    <Link to="/dang-nhap" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Đăng nhập Cloud</Link>
  </div>;
  return <AuthorizedAiWorkspace key={user.id+":"+orgId+":"+requestId}
    orgId={orgId} requestId={requestId} userId={user.id} token={session.access_token}/>;
}

function AuthorizedAiWorkspace({orgId,requestId,userId,token}:{
  orgId:string;requestId:string;userId:string;token:string;
}){
  const [context,setContext]=useState<Context|null>(null);
  const [loadError,setLoadError]=useState("");
  const [loading,setLoading]=useState(true);
  const [working,setWorking]=useState(false);
  const [question,setQuestion]=useState("");
  const [answers,setAnswers]=useState<Answer[]>([]);
  const [selectedDoc,setSelectedDoc]=useState("");
  const [readPdf,setReadPdf]=useState(false);
  const [drafts,setDrafts]=useState<Draft[]>([]);
  const [decisionBusy,setDecisionBusy]=useState(false);
  const [preview,setPreview]=useState<{url:string;source:Source;page:number}|null>(null);
  const [previewLoading,setPreviewLoading]=useState(false);
  const previewUrl=useRef<string|null>(null);
  const [draftKind,setDraftKind]=useState("buyer_response");
  useEffect(()=>()=>{if(previewUrl.current)URL.revokeObjectURL(previewUrl.current)},[]);
  const cloudReturn="/hop-tac?org="+encodeURIComponent(orgId)+"&request="+encodeURIComponent(requestId);
  function returnToCloud(event:React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    exitDemo(cloudReturn);
  }

  const reload=useCallback(async()=>{
    if(!token)return;
    setLoading(true);
    setLoadError("");
    try {
      const r=await fetch("/api/tracepass-ai-live?org="+encodeURIComponent(orgId)+
        "&request="+encodeURIComponent(requestId),{
          headers:{Authorization:"Bearer "+token},cache:"no-store"
        });
      const body=await r.json() as Context&{error?:string};
      if(!r.ok)throw new Error(body.error??"Không đọc được ngữ cảnh có quyền.");
      setContext(body);

      const draftsResponse=await supabase.from("tp_ai_drafts").select(
        "id,content,status,draft_kind,source_ids,created_at,reviewed_at,created_by"
      ).eq("org_id",orgId).eq("request_id",requestId)
        .order("created_at",{ascending:false}).limit(20);
      if(draftsResponse.error){
        throw new Error("Không thể đọc các bản nháp chờ QA.");
      }
      setDrafts((draftsResponse.data??[]) as Draft[]);
    }catch(e){
      setContext(null);
      setAnswers([]);
      setDrafts([]);
      setLoadError(e instanceof Error?e.message:"Chưa tải được TRACEPASS Cloud.");
    }finally{setLoading(false);}
  },[orgId,requestId,token]);
  useEffect(()=>{void reload()},[reload]);

  async function consent(enabled:boolean,allowDocs:boolean){
    if(!context?.allowedToConfigure||working)return;
    setWorking(true);
    try{
      const {data,error}=await supabase.rpc("tp_ai_set_consent",{
        _org:orgId,_enabled:enabled,_allow_document_text:allowDocs,
      });
      if(error||data!==true)throw new Error(error?.message??"Không đổi được quyền AI.");
      toast.success(enabled?"Đã lưu sự đồng ý cho AI của tổ chức.":"Đã tắt AI doanh nghiệp.");
      await reload();
    }catch(e){toast.error(e instanceof Error?e.message:"Lỗi lưu quyền AI.");}
    finally{setWorking(false);}
  }

  async function ask(){
    if(!context?.settings?.enabled||working||!token||!question.trim())return;
    setWorking(true);
    const prompt=question.trim();
    try{
      const resp=await fetch("/api/tracepass-ai-live",{
        method:"POST",
        headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify({
          org:orgId,request:requestId,question:prompt,
          includeDocumentText:readPdf,
          documentId:readPdf?selectedDoc:undefined,
          history:answers.slice(-2).flatMap(a=>[
            {role:"user",content:a.question.slice(0,900)},
            {role:"assistant",content:a.content.slice(0,900)}
          ]),
        }),
      });
      const body=await resp.json() as {
        error?:string;answer?:string;citations?:Source[];
        pdf_warnings?:string[];used_calls?:number;
      };
      if(!resp.ok||!body.answer)throw new Error(body.error??"Chưa nhận được phản hồi.");
      setAnswers(old=>[...old,{
        question:prompt,content:body.answer!,
        citations:body.citations??[],warnings:body.pdf_warnings??[],
        used:body.used_calls??context.usage.calls_used+1
      }]);
      setQuestion("");
      setContext(old=>old?{...old,usage:{...old.usage,calls_used:body.used_calls??old.usage.calls_used+1}}:old);
    }catch(e){toast.error(e instanceof Error?e.message:"AI chưa xử lý được câu hỏi.");}
    finally{setWorking(false);}
  }

  async function saveDraft(answer:Answer,kind:string){
    if(!userId||working)return;
    setWorking(true);
    try{
      const {error}=await supabase.from("tp_ai_drafts").insert({
        org_id:orgId,request_id:requestId,created_by:userId,
        content:answer.content,source_ids:answer.citations.map(s=>s.id),
        draft_kind:kind,status:"proposed",
      });
      if(error)throw new Error(error.message);
      toast.success("Đã lưu bản nháp. QA có thể xem và phê duyệt.");
      await reload();
    }catch(e){toast.error(e instanceof Error?e.message:"Không lưu được bản nháp.");}
    finally{setWorking(false);}
  }
  async function decideDraft(draftId:string,decision:"approved"|"rejected"){
    if(decisionBusy)return;
    setDecisionBusy(true);
    try{
      const {data,error}=await supabase.rpc("tp_ai_review_draft",{
        _draft:draftId,_decision:decision,
      });
      if(error||data!==true)throw new Error(error?.message??"QA không đủ quyền.");
      toast.success(decision==="approved"?"QA đã duyệt bản nháp.":"QA đã từ chối bản nháp.");
      await reload();
    }catch(e){toast.error(e instanceof Error?e.message:"Không duyệt được bản nháp.");}
    finally{setDecisionBusy(false);}
  }

  function closePreview(){
    if(previewUrl.current){
      URL.revokeObjectURL(previewUrl.current);
      previewUrl.current=null;
    }
    setPreview(null);
  }
  async function showSource(source:Source){
    const pdf=parsePdfEvidenceRef(source);
    if(!pdf || !context?.documents.some(doc=>doc.id===pdf.documentId &&
      doc.filename.toLowerCase().endsWith(".pdf"))){
      exitDemo(cloudEvidenceHref(orgId,requestId,source));
      return;
    }
    setPreviewLoading(true);
    try {
      const resp=await fetch("/api/tracepass-ai-document",{
        method:"POST",cache:"no-store",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
        body:JSON.stringify({org:orgId,request:requestId,document:pdf.documentId}),
      });
      if(!resp.ok){
        const error=await resp.json() as {error?:string};
        throw new Error(error.error??"Không tải được PDF gốc.");
      }
      const content=await resp.blob();
      if(content.type!=="application/pdf")throw new Error("Máy chủ không trả tệp PDF hợp lệ.");
      closePreview();
      const objectUrl=URL.createObjectURL(content);
      previewUrl.current=objectUrl;
      setPreview({url:objectUrl,source,page:pdf.page});
    }catch(error){toast.error(error instanceof Error?error.message:"Không mở được bằng chứng.");}
    finally{setPreviewLoading(false);}
  }

  return <div className="mx-auto max-w-[1340px] space-y-5">
    <header className="rounded-3xl bg-[#0b4154] px-6 py-7 text-white sm:px-9">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"><LockKeyhole size={15}/> AI CLOUD · DOANH NGHIỆP ĐÃ XÁC THỰC</p>
      <h1 className="mt-3 text-3xl font-extrabold">Trợ lý AI TRACEPASS</h1>
      <p className="mt-3 text-sm text-slate-200">AI hỗ trợ chuẩn bị hồ sơ theo PO/LOT và dẫn nguồn. Kết quả phải được người có thẩm quyền kiểm tra trước khi áp dụng.</p>
      <a href={cloudReturn} onClick={returnToCloud}
        className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">
        <ArrowLeft size={16}/> Quay về đúng hồ sơ Cloud
      </a>
    </header>

    {loadError&&<div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
      <CircleAlert size={19} className="mb-2"/>
      <p className="font-bold">Chưa thể sử dụng AI doanh nghiệp</p>
      <p className="mt-1">{loadError}</p>
      <p className="mt-2">Bạn vẫn có thể làm việc với các chức năng truy xuất, QA và DPP hiện có.</p>
    </div>}
    {loading&&!loadError&&<p className="text-sm text-muted-foreground">Đang đọc trạng thái yêu cầu và quyền Cloud…</p>}
    {context&&<div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,.7fr)]">
      <section className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold"><Bot size={21} className="text-primary"/> Hỏi AI về PO {context.request.po}</h2>
            <p className="mt-1 text-xs text-muted-foreground">LOT {context.request.lot} · {context.request.product_name}</p>
          </div>
          <p className="rounded-lg bg-muted px-3 py-2 text-xs font-semibold">AI {context.usage.calls_used}/{context.usage.limit} lượt trong tháng</p>
        </div>
        {!context.settings?.enabled?<div className="border-b border-border bg-amber-50 p-5 text-sm">
          <h3 className="font-bold text-amber-900">Cần sự đồng ý của doanh nghiệp trước khi dùng AI</h3>
          <p className="mt-2 leading-6 text-amber-950">AI sẽ gửi metadata PO/LOT và những chứng từ được chọn tới nhà cung cấp mô hình Lovable AI Gateway. Không gửi tự động tất cả dữ liệu và không tự mở PDF.</p>
          {context.allowedToConfigure
            ? <button type="button" disabled={working} onClick={()=>void consent(true,false)}
                className="mt-4 rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground disabled:opacity-50">
                Tôi có quyền quản trị và đồng ý bật AI
              </button>
            : <p className="mt-3 font-semibold">Chỉ chủ sở hữu hoặc quản trị viên tổ chức có thể bật AI.</p>}
        </div>:null}
        {context.settings?.enabled&&<div className="space-y-4 border-b border-border bg-muted/20 p-5">
          <p className="flex items-center gap-2 text-xs font-semibold text-emerald-700"><CheckCircle2 size={17}/> Tổ chức đã đồng ý dùng AI · {context.settings.plan_code} ({context.settings.plan_status})</p>
          {context.allowedToConfigure&&<button type="button" disabled={working} onClick={()=>void consent(false,false)}
             className="text-xs font-bold text-destructive underline disabled:opacity-40">Tắt AI cho tổ chức</button>}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={readPdf} disabled={!context.settings.allow_document_text} onChange={e=>setReadPdf(e.target.checked)} className="mt-1"/>
            <span>Phân tích văn bản PDF được Supplier cấp quyền (tùy chọn). AI chỉ đọc đúng tệp được chọn; không thay QA kiểm chứng.</span>
          </label>
          {!context.settings.allow_document_text&&context.allowedToConfigure&&<button type="button"
             disabled={working} onClick={()=>void consent(true,true)} className="text-xs font-bold text-primary underline">
             Cho phép phân tích văn bản PDF cho tổ chức
          </button>}
          {readPdf&&<select aria-label="Chọn báo cáo PDF cần đọc" value={selectedDoc} onChange={e=>setSelectedDoc(e.target.value)}
            className="w-full rounded-xl border border-border bg-background p-3 text-sm">
            <option value="">Chọn một báo cáo có quyền…</option>
            {context.documents.filter(d=>d.filename.toLowerCase().endsWith(".pdf")).map(d=>
              <option key={d.id} value={d.id}>{d.report_id} · {d.filename} · LOT {d.lot}</option>)}
          </select>}
        </div>}
        <div className="min-h-[180px] space-y-4 p-5">
          {!answers.length?<div className="rounded-xl bg-muted/30 p-4 text-sm leading-7 text-muted-foreground">
            <p className="font-bold text-foreground">Bạn có thể bắt đầu bằng:</p>
            <p>“PO này còn thiếu điều kiện gì trước khi QA duyệt?”</p>
            <p>“Hãy soạn bản nháp phản hồi Buyer và dẫn nguồn theo mã chứng từ.”</p>
            <p>“So sánh kết quả ISO 105-C06 với ngưỡng Buyer đã cấu hình.”</p>
          </div>:null}
          {answers.map((answer,i)=><article key={i} className="rounded-2xl border border-border p-4">
            <p className="text-xs font-bold text-muted-foreground">Câu hỏi</p>
            <p className="mt-1 text-sm font-semibold">{answer.question}</p>
            <div className="mt-4 min-w-0 rounded-xl bg-emerald-50/60 p-4"><AiMessageContent content={answer.content}/></div>
            {!!answer.citations.length&&<div className="mt-3 flex flex-wrap gap-2">
              {answer.citations.map(s=><button key={s.id} type="button"
                disabled={previewLoading} onClick={()=>void showSource(s)}
                title={s.title+" — "+s.status}
                className="rounded-lg border border-primary/20 px-2.5 py-1.5 text-xs font-bold text-primary hover:underline disabled:opacity-50">
                [{s.id}] {s.kind==="document_page"?"Xem trang PDF":"Xem bằng chứng"} <ExternalLink size={12} className="ml-1 inline"/>
              </button>)}
            </div>}
            {!!answer.warnings.length&&<p className="mt-3 text-xs leading-6 text-amber-800">{answer.warnings.join(" ")}</p>}
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <label className="text-xs font-semibold text-muted-foreground">Loại bản nháp
                <select value={draftKind} onChange={e=>setDraftKind(e.target.value)}
                  className="mt-1 block rounded-lg border border-border bg-background px-3 py-2 text-xs">
                  <option value="buyer_response">Phản hồi Buyer</option>
                  <option value="supplier_followup">Yêu cầu Supplier bổ sung</option>
                  <option value="qa_checklist">Checklist QA</option>
                  <option value="dpp_gap_checklist">Checklist thiếu dữ liệu DPP</option>
                </select>
              </label>
              <button type="button" disabled={working||answer.content.length>10000}
                onClick={()=>void saveDraft(answer,draftKind)}
                className="inline-flex items-center gap-2 rounded-lg border border-primary/30 px-4 py-2 text-xs font-bold text-primary disabled:opacity-50">
                <FileCheck2 size={15}/> Lưu nháp để người khác duyệt
              </button>
            </div>
          </article>)}
        </div>
        <form onSubmit={e=>{e.preventDefault();void ask()}} className="border-t border-border p-5">
          <label htmlFor="commercial-ai-question" className="block text-xs font-bold text-muted-foreground">Câu hỏi về hồ sơ của tổ chức</label>
          <textarea id="commercial-ai-question" value={question} onChange={e=>setQuestion(e.target.value)}
            maxLength={1000} rows={3}
            className="mt-2 w-full rounded-xl border border-border bg-background p-3 text-sm"
            placeholder="Ví dụ: PO này còn những chứng từ nào chưa đủ điều kiện gửi Buyer?"/>
          <button type="submit" disabled={working||!context.settings?.enabled||!context.configured||!question.trim()||(readPdf&&!selectedDoc)}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-45">
            {working?<Clock3 size={17}/>:<Send size={17}/>} {working?"Đang xử lý…":"Hỏi AI (có dẫn nguồn)"}
          </button>
          <p className="mt-3 text-xs leading-6 text-muted-foreground">Không nhập dữ liệu ngoài phạm vi tổ chức. Văn bản tự động trích xuất có thể thiếu bảng và không phải bằng chứng kiểm định. Lượt đã gửi được tính vào hạn mức.</p>
        </form>
      </section>

      <aside className="space-y-4">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold"><FileSearch size={19} className="text-primary"/> Nguồn có quyền đã xác minh</h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">Metadata lấy trên máy chủ bằng token người dùng và RLS. “Đã QA” không đồng nghĩa báo cáo gốc được phòng thử chứng thực.</p>
          <div className="mt-4 max-h-[400px] space-y-2 overflow-y-auto">
            {context.sources.map(s=><div key={s.id} className="rounded-xl border border-border bg-muted/10 p-3">
              <p className="break-all text-[11px] font-bold text-primary">{s.id}</p>
              <p className="mt-1 text-sm font-semibold">{s.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.status}</p>
            </div>)}
          </div>
          {!!context.blockers.length&&<p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900">
            {context.blockers.length} điều kiện cần bổ sung hoặc QA kiểm tra.
          </p>}
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold"><ShieldCheck size={19} className="text-primary"/> Bản nháp và phê duyệt QA</h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">Phản hồi do AI soạn chỉ được lưu trạng thái đề xuất. QA hoặc quản trị viên cần duyệt. Duyệt bản nháp không tự gửi Buyer.</p>
          <div className="mt-3 max-h-[330px] space-y-3 overflow-y-auto">
            {!drafts.length&&<p className="text-xs text-muted-foreground">Chưa có bản nháp từ AI.</p>}
            {drafts.map(d=><div key={d.id} className="rounded-xl border border-border p-3">
              <p className="text-xs font-semibold">{d.status==="proposed"?"Chờ QA duyệt":d.status==="approved"?"Đã được QA duyệt":"Đã từ chối"}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Loại: {d.draft_kind.replaceAll("_"," ")} · Nguồn: {d.source_ids.length} · {new Date(d.created_at).toLocaleString("vi-VN")}</p>
              <details className="mt-2 text-xs leading-6">
                <summary className="cursor-pointer font-semibold text-primary">Đọc toàn bộ bản nháp và nguồn trước khi duyệt</summary>
                <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-muted/30 p-3">{d.content}</p>
                <p className="mt-2 break-all text-[11px] text-muted-foreground">Nguồn tham chiếu: {d.source_ids.join(", ")||"Không có mã nguồn"}</p>
              </details>
              {d.status==="proposed"&&d.created_by===userId&&<p className="mt-2 text-xs text-amber-800">Người tạo không được tự phê duyệt. Hãy chuyển cho QA hoặc quản trị viên khác.</p>}
              {d.status==="proposed"&&d.created_by!==userId&&["owner","admin","qa"].includes(context.role)&&<div className="mt-3 flex gap-2">
                <button type="button" disabled={decisionBusy} onClick={()=>void decideDraft(d.id,"approved")} className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white">Duyệt</button>
                <button type="button" disabled={decisionBusy} onClick={()=>void decideDraft(d.id,"rejected")} className="rounded-md border border-destructive/30 px-3 py-1.5 text-xs font-bold text-destructive">Từ chối</button>
              </div>}
            </div>)}
          </div>
        </section>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">
          <strong>Giới hạn thương mại:</strong> Hạn mức và vai trò được kiểm tra trên Cloud. Thanh toán, hóa đơn, lưu trữ lịch sử hội thoại theo hợp đồng và giám sát mức sử dụng còn cần được nghiệm thu trước khi bán rộng rãi.
        </p>
      </aside>
    </div>}
    {preview&&<div role="dialog" aria-modal="true" aria-label="Xem chứng từ PDF riêng tư"
      className="fixed inset-0 z-[100] flex flex-col bg-slate-950/85 p-3 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-xl bg-background p-3 sm:px-5">
        <div>
          <p className="text-sm font-bold">{preview.source.title}</p>
          <p className="text-xs text-muted-foreground">Trang {preview.page} · PDF riêng tư của Supplier · Chỉ đọc, cần QA đối chiếu bản gốc</p>
        </div>
        <button type="button" onClick={closePreview} aria-label="Đóng bản xem PDF"
          className="rounded-lg border border-border p-2 hover:bg-muted"><X size={18}/></button>
      </div>
      <iframe title={"PDF nguồn "+preview.source.id} src={preview.url+"#page="+preview.page+"&zoom=page-width"}
        className="min-h-0 w-full flex-1 rounded-b-xl bg-white"/>
      <p className="py-2 text-center text-xs text-white/85">
        Chỉ hiển thị chứng từ được phép xem; văn bản AI trích xuất có thể sai thứ tự bảng, QA phải kiểm tra trực tiếp.
      </p>
    </div>}
  </div>;
}
