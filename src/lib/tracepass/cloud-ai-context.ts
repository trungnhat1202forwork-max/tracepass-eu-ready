import type { CloudActor, AiOrgSettings } from "./cloud-ai-server";
import { CloudAiError } from "./cloud-ai-server";

export type CloudAiSource = {
  id: string;
  title: string;
  kind: "request" | "document" | "qa" | "dpp" | "document_page";
  status: string;
  detail: string;
  href: string;
  verified: boolean;
};

type TraceReq = {
  id:string;owner_org_id:string;supplier_org_id:string;buyer_org_id:string|null;
  product_name:string;sku:string;po:string;lot:string;deadline:string;
  deadline_source:string;buyer_color_min:number;buyer_staining_min:number;
};
export type SharedDoc = {
  id:string;request_id:string;supplier_org_id:string;lot:string;
  standard:string;report_id:string;report_date:string;lab:string;
  method:string;color_grade:number;staining_grade:number;
  storage_path:string;filename:string;allow_sme_review:boolean;
};
type Review = {
  id:string;request_id:string;document_id:string;result:string;
  reviewed_at:string;
};
type Publication = {
  id:string;request_id:string;version:number;published_at:string;revoked_at:string|null;
};
export type CloudAiContext = {
  request:TraceReq;
  documents:SharedDoc[];
  sources:CloudAiSource[];
  blockers:string[];
  settings:AiOrgSettings|null;
  usage:{calls_used:number;limit:number};
  memberships:{role:string};
};

function sourceHref(actor:CloudActor) {
  return "/hop-tac?org="+encodeURIComponent(actor.orgId)+"&request="+encodeURIComponent(actor.requestId);
}
const limits:Record<string,number>={trial:25,starter:100,professional:500,premium:1500};

export async function loadCloudAiContext(actor:CloudActor,settings:AiOrgSettings|null):Promise<CloudAiContext> {
  const [r,d,q,p,u]=await Promise.all([
    actor.client.from("tp_requests").select("id,owner_org_id,supplier_org_id,buyer_org_id,product_name,sku,po,lot,deadline,deadline_source,buyer_color_min,buyer_staining_min").eq("id",actor.requestId).eq("owner_org_id",actor.orgId).single(),
    actor.client.from("tp_documents").select("id,request_id,supplier_org_id,lot,standard,report_id,report_date,lab,method,color_grade,staining_grade,storage_path,filename,allow_sme_review").eq("request_id",actor.requestId).eq("allow_sme_review",true).order("created_at",{ascending:false}).limit(20),
    actor.client.from("tp_qa_reviews").select("id,request_id,document_id,result,reviewed_at").eq("request_id",actor.requestId).order("reviewed_at",{ascending:false}).limit(20),
    actor.client.from("tp_dpp_publications").select("id,request_id,version,published_at,revoked_at").eq("request_id",actor.requestId).order("version",{ascending:false}).limit(10),
    actor.client.from("tp_ai_usage").select("calls_used").eq("org_id",actor.orgId)
      .eq("month_utc",new Date().toISOString().slice(0,7)+"-01").maybeSingle(),
  ]);
  if(r.error || !r.data) throw new CloudAiError(403,"Không có quyền xem yêu cầu truy xuất này.");
  if(d.error || q.error || p.error || u.error)
    throw new CloudAiError(503,"Dữ liệu doanh nghiệp hoặc hạn mức AI chưa sẵn sàng.");
  const request=r.data as TraceReq;
  // Do not infer that an unshared supplier document exists: RLS supplies visibility.
  const allAccessibleDocs=(d.data??[]) as SharedDoc[];
  // Defense in depth beyond RLS: reject mismatched supplier/LOT metadata
  // before sending it to the AI provider or exposing it in its source list.
  const docs=allAccessibleDocs.filter(doc=>
    doc.request_id===request.id &&
    doc.supplier_org_id===request.supplier_org_id &&
    doc.lot===request.lot &&
    doc.allow_sme_review===true
  );
  const reviews=(q.data??[]) as Review[];
  const publications=(p.data??[]) as Publication[];
  const href=sourceHref(actor);
  const sources:CloudAiSource[]=[{
    id:"REQ-"+request.id,title:"Yêu cầu "+request.po+" · LOT "+request.lot,
    kind:"request",status:"Đang xử lý",detail:
      "Buyer PO "+request.po+"; hạn "+request.deadline+
      "; ngưỡng Buyer: thay đổi màu ≥"+request.buyer_color_min+
      ", dây màu ≥"+request.buyer_staining_min,
    href,verified:true,
  }];
  const blockers:string[]=[];
  if(allAccessibleDocs.length!==docs.length)
    blockers.push("Một số chứng từ có thông tin Supplier/LOT không khớp đã bị loại khỏi ngữ cảnh AI.");
  const exactShared=docs.filter(doc=>doc.lot===request.lot &&
    doc.supplier_org_id===request.supplier_org_id);
  if(!exactShared.length)blockers.push("Chưa có báo cáo được Supplier cho phép SME xem và khớp LOT.");
  for(const doc of docs){
    const latest=reviews.find(rev=>rev.document_id===doc.id);
    const lotValid=doc.lot===request.lot && doc.supplier_org_id===request.supplier_org_id;
    const isoC06=/^ISO\s*105\s*-\s*C06/i.test(doc.standard);
    const validReview=Boolean(latest && lotValid && isoC06);
    if(!lotValid)blockers.push("Báo cáo "+doc.report_id+" chưa khớp supplier hoặc LOT của yêu cầu.");
    if(!validReview)blockers.push("Báo cáo "+doc.report_id+" chưa có QA xác nhận hợp lệ cho yêu cầu này.");
    const thresholdFromData=doc.color_grade>=request.buyer_color_min &&
      doc.staining_grade>=request.buyer_staining_min;
    sources.push({
      id:"DOC-"+doc.id,kind:"document",
      title:"Báo cáo "+doc.report_id+" · "+doc.standard,
      status:validReview?"QA đã đánh giá ("+latest!.result+")":"Chờ QA xác minh",
      detail:"LOT "+doc.lot+"; phòng thử khai báo "+doc.lab+
        "; điểm thay đổi màu "+doc.color_grade+", dây màu "+doc.staining_grade+
        "; so với ngưỡng Buyer: "+(thresholdFromData?"đủ trên dữ liệu số":"chưa đạt trên dữ liệu số")+
        "; có quyền đọc tệp theo RLS, nội dung tệp chưa được đọc nếu không bật xử lý PDF.",
      href,verified:validReview,
    });
    if(latest && validReview)sources.push({
      id:"QA-"+latest.id,title:"QA "+latest.result+" · "+doc.report_id,
      kind:"qa",status:latest.result,detail:"QA xét duyệt ngày "+latest.reviewed_at+
        "; kết quả so ngưỡng Buyer, không phải chứng nhận ISO/EU.",
      href,verified:true,
    });
  }
  if(!reviews.some(rev=>exactShared.some(doc=>doc.id===rev.document_id)&&rev.result==="meets_buyer"))
    blockers.push("Chưa có báo cáo được QA xác nhận đạt ngưỡng Buyer.");
  for(const pub of publications){
    sources.push({
      id:"DPP-"+pub.id,kind:"dpp",title:"DPP nguyên mẫu phiên bản "+pub.version,
      status:pub.revoked_at?"Đã thu hồi":"Đã công bố",
      detail:"Công bố "+pub.published_at+"; không đồng nghĩa EU Registry hay ESPR certification.",
      href,verified:!pub.revoked_at,
    });
  }
  return {
    request,documents:docs,sources:sources.slice(0,24),blockers:[...new Set(blockers)].slice(0,12),
    settings,
    usage:{calls_used:Number(u.data?.calls_used??0),limit:limits[settings?.plan_code??"trial"]??25},
    memberships:{role:actor.role},
  };
}

export function cloudAiPromptContext(context:CloudAiContext, pages?:CloudAiSource[]) {
  // Share only fields needed for the business task with the model.
  // Never send internal organization UUIDs or creation identifiers.
  const r=context.request;
  return {
    request:{
      product_name:r.product_name,sku:r.sku,po:r.po,lot:r.lot,
      deadline:r.deadline,deadline_source:r.deadline_source,
      buyer_color_min:r.buyer_color_min,buyer_staining_min:r.buyer_staining_min,
    },
    blockers:context.blockers,
    sources:[...context.sources,...(pages??[])].map(({id,title,kind,status,detail,verified})=>
      ({id,title,kind,status,detail,verified})),
    meaningOfVerified:"verified chỉ nghĩa là đã có QA hoặc bản ghi máy chủ, không xác minh tính chính xác của bản PDF/phòng thử.",
  };
}
