/**
 * A read-only authenticated viewer source. Delivers private evidence bytes
 * exclusively after JWT, RLS and SME request/Supplier/LOT checks.
 * Never issues a public URL or serves files by an unchecked storage path.
 */
import { createFileRoute } from "@tanstack/react-router";
import { CloudAiError, isUuid, requireCloudAiActor, safeCloudError } from "@/lib/tracepass/cloud-ai-server";

const fail=(message:string,status:number)=>Response.json({error:message},{
  status,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"},
});
const MAX_BYTES=4*1024*1024;
export const Route=createFileRoute("/api/tracepass-ai-document")({
  server:{handlers:{
    POST:async({request})=>{
      try{
        const origin=request.headers.get("Origin");
        if(origin&&origin!==new URL(request.url).origin)
          throw new CloudAiError(403,"Yêu cầu xem tệp phải đến từ chính TRACEPASS.");
        if(Number(request.headers.get("content-length")||"0")>1600)
          throw new CloudAiError(413,"Yêu cầu quá lớn.");
        const raw=await request.text();
        if(raw.length>1600)throw new CloudAiError(413,"Yêu cầu quá lớn.");
        let parsed:unknown;
        try{parsed=JSON.parse(raw)}catch{throw new CloudAiError(400,"Dữ liệu không hợp lệ.");}
        if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))
          throw new CloudAiError(400,"Dữ liệu không hợp lệ.");
        const body=parsed as Record<string,unknown>;
        const actor=await requireCloudAiActor(request,body["org"],body["request"]);
        if(!isUuid(body["document"]))
          throw new CloudAiError(400,"Mã chứng từ không hợp lệ.");
        const [{data:doc,error:docError},{data:trace,error:traceError}]=await Promise.all([
          actor.client.from("tp_documents")
            .select("id,request_id,supplier_org_id,lot,filename,storage_path,allow_sme_review")
            .eq("id",body["document"]).eq("request_id",actor.requestId)
            .eq("allow_sme_review",true).maybeSingle(),
          actor.client.from("tp_requests").select("id,supplier_org_id,lot")
            .eq("id",actor.requestId).eq("owner_org_id",actor.orgId).single(),
        ]);
        if(docError||traceError||!doc||!trace||
          doc.request_id!==trace.id||
          doc.supplier_org_id!==trace.supplier_org_id||
          doc.lot!==trace.lot||!doc.allow_sme_review)
          throw new CloudAiError(403,"Chứng từ chưa được chia sẻ đúng tổ chức và LOT.");
        if(!doc.filename.toLowerCase().endsWith(".pdf"))
          throw new CloudAiError(422,"Chỉ cho xem báo cáo PDF trên trang này.");
        const result=await actor.client.storage.from("tp-evidence").download(doc.storage_path);
        if(result.error||!result.data)
          throw new CloudAiError(403,"Không có quyền tải chứng từ riêng tư.");
        if(result.data.size>MAX_BYTES)
          throw new CloudAiError(413,"Tệp PDF vượt giới hạn xem 4 MB.");
        const bytes=await result.data.arrayBuffer();
        if(bytes.byteLength<16||bytes.byteLength>MAX_BYTES)
          throw new CloudAiError(413,"Tệp PDF phải có kích thước tối đa 4 MB.");
        const header=new TextDecoder("ascii").decode(bytes.slice(0,5));
        if(header!=="%PDF-")
          throw new CloudAiError(422,"Tệp không có định dạng PDF hợp lệ.");
        return new Response(bytes,{
          status:200,headers:{
            "Content-Type":"application/pdf",
            "Content-Disposition":'inline; filename="tracepass-evidence.pdf"',
            "Content-Length":String(bytes.byteLength),
            "Cache-Control":"no-store, private",
            "X-Content-Type-Options":"nosniff",
            "Referrer-Policy":"no-referrer",
          },
        });
      }catch(e){
        const safe=safeCloudError(e);
        return fail(safe.message,safe.status);
      }
    },
  }},
});
