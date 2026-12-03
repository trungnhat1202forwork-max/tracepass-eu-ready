/**
 * Parse only the PDF the SME explicitly selects, through an authenticated
 * per-user Supabase client and a private Storage bucket. This is text extraction,
 * NOT an ISO certificate verification, OCR, malware scan or QA approval.
 */
import { extractText, getDocumentProxy } from "unpdf";
import { CloudAiError, type CloudActor, type AiOrgSettings } from "./cloud-ai-server";
import type { SharedDoc, CloudAiSource } from "./cloud-ai-context";

const MAX_PDF_BYTES = 4 * 1024 * 1024;
const MAX_PAGES = 12;
const MAX_PAGE_CHARS = 1100;
const MAX_TOTAL_CHARS = 8500;

function stripControls(text:string) {
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g," ")
    .replace(/\s{3,}/g,"  ").trim();
}

export type PdfExtract = { pages: CloudAiSource[]; text: string; warnings:string[] };

export async function readAuthorizedPdf(
  actor:CloudActor,settings:AiOrgSettings|null,
  selectedDocId:string,documents:SharedDoc[]
):Promise<PdfExtract>{
  if(!settings?.enabled || !settings.allow_document_text){
    throw new CloudAiError(403,"Tổ chức chưa đồng ý cho AI xử lý văn bản từ chứng từ.");
  }
  // docs already come from a request-bound SELECT with the user's JWT + RLS.
  const doc=documents.find(d=>d.id===selectedDocId && d.request_id===actor.requestId
    && d.allow_sme_review===true);
  if(!doc)throw new CloudAiError(403,"Báo cáo này chưa được Supplier chia sẻ cho doanh nghiệp.");
  if(!doc.filename.toLowerCase().endsWith(".pdf")){
    throw new CloudAiError(422,"Hiện AI chỉ phân tích văn bản PDF. Với ảnh, QA cần đọc và nhập kết quả thủ công.");
  }
  const result=await actor.client.storage.from("tp-evidence").download(doc.storage_path);
  if(result.error || !result.data) {
    throw new CloudAiError(403,"Không có quyền tải nội dung báo cáo từ kho riêng tư.");
  }
  const bytes=new Uint8Array(await result.data.arrayBuffer());
  if(bytes.length<16 || bytes.length>MAX_PDF_BYTES)
    throw new CloudAiError(413,"PDF phải có dung lượng từ 16 byte đến tối đa 4 MB.");
  if(String.fromCharCode(...bytes.slice(0,5))!=="%PDF-")
    throw new CloudAiError(422,"Tệp tải về không có cấu trúc PDF hợp lệ.");
  let pdf:Awaited<ReturnType<typeof getDocumentProxy>>|null=null;
  try{
    pdf=await getDocumentProxy(bytes);
    if(pdf.numPages>MAX_PAGES) {
      throw new CloudAiError(413,"PDF có quá nhiều trang. Hãy chọn báo cáo tối đa 12 trang.");
    }
    const extracted=await extractText(pdf,{mergePages:false});
    const parts=Array.isArray(extracted.text)?extracted.text:[extracted.text];
    const sources:CloudAiSource[]=[];
    let remaining=MAX_TOTAL_CHARS;
    for(let i=0;i<parts.length;i++){
      if(remaining<=0)break;
      const fragment=stripControls(parts[i]??"").slice(0,Math.min(MAX_PAGE_CHARS,remaining));
      if(!fragment)continue;
      remaining-=fragment.length;
      sources.push({
        id:"PDF-"+doc.id+"-P"+(i+1),
        title:doc.filename+" · trang "+(i+1),
        kind:"document_page",status:"Trích xuất văn bản tự động",
        detail:fragment,verified:false,
        href:"/hop-tac?org="+encodeURIComponent(actor.orgId)+"&request="+encodeURIComponent(actor.requestId),
      });
    }
    if(!sources.length) {
      return {pages:[],text:"",warnings:[
        "PDF không có lớp văn bản đọc được (có thể là ảnh scan). Chưa có OCR, không được suy đoán nội dung."
      ]};
    }
    const blob=sources.map(p=>"["+p.id+"] "+p.title+"\n"+p.detail).join("\n\n");
    const warnings:string[]=[];
    if(sources.length<parts.length)warnings.push("Chỉ sử dụng một phần văn bản do giới hạn ký tự.");
    warnings.push("Nội dung trích xuất có thể thiếu bảng/định dạng; QA phải kiểm tra PDF gốc.");
    return {pages:sources,text:blob,warnings};
  } catch(error) {
    if(error instanceof CloudAiError)throw error;
    throw new CloudAiError(422,"Không đọc được lớp văn bản PDF. Hãy mở file để QA kiểm tra trực tiếp.");
  } finally {
    try {await pdf?.destroy()}catch{/* no persistent file handles */}
  }
}
