/**
 * Navigation for authenticated, server-sourced evidence references.
 * Source IDs are not authorization: the API always validates JWT, RLS,
 * organization, request, Supplier permission and LOT independently.
 */
export type EvidenceLink = {kind:string;id:string;href:string};
const uuid="[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const pagePattern=new RegExp("^PDF-("+uuid+")-P([1-9][0-9]?)$","i");
const documentPattern=new RegExp("^DOC-("+uuid+")$","i");

export function parsePdfEvidenceRef(source:EvidenceLink) {
  if(source.kind==="document_page"){
    const parts=pagePattern.exec(source.id);
    if(!parts)return null;
    const page=Number(parts[2]);
    return page>=1&&page<=12 ? {documentId:parts[1]!,page} : null;
  }
  if(source.kind==="document"){
    const parts=documentPattern.exec(source.id);
    return parts ? {documentId:parts[1]!,page:1} : null;
  }
  return null;
}

export function cloudEvidenceAnchor(source:EvidenceLink) {
  if(source.kind==="document"||source.kind==="document_page"){
    const parsed=parsePdfEvidenceRef(source);
    return parsed ? "tracepass-doc-"+parsed.documentId : "tracepass-evidence";
  }
  if(source.kind==="qa")return "tracepass-qa";
  if(source.kind==="dpp")return "tracepass-dpp";
  return "tracepass-request";
}
export function cloudEvidenceHref(
  orgId:string, requestId:string, source:EvidenceLink
) {
  return "/hop-tac?org="+encodeURIComponent(orgId)+
    "&request="+encodeURIComponent(requestId)+
    "#"+cloudEvidenceAnchor(source);
}
