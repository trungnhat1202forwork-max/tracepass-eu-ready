import { expect,test } from "bun:test";
import { cloudEvidenceAnchor,cloudEvidenceHref,parsePdfEvidenceRef } from "../src/lib/tracepass/cloud-ai-evidence";

const doc="12345678-1234-4234-9234-123456789abc";
const req="12345678-1234-4234-9234-123456789abd";
const org="12345678-1234-4234-9234-123456789abe";

test("PDF source IDs open original document at exactly cited page",()=>{
  const ref={kind:"document_page",id:"PDF-"+doc+"-P9",href:"/"};
  expect(parsePdfEvidenceRef(ref)).toEqual({documentId:doc,page:9});
  expect(cloudEvidenceAnchor(ref)).toBe("tracepass-doc-"+doc);
  const href=cloudEvidenceHref(org,req,ref);
  expect(href).toContain("org="+org);
  expect(href).toContain("request="+req);
  expect(href).toEndWith("#tracepass-doc-"+doc);
});

test("Never interpret untrusted citation IDs as PDF authorization",()=>{
  const valid={kind:"document",id:"DOC-"+doc,href:"/"};
  expect(parsePdfEvidenceRef(valid)).toEqual({documentId:doc,page:1});
  for(const id of ["PDF-"+doc+"-P0","PDF-"+doc+"-P13","PDF-"+doc+"-P100",
    "PDF-../../secret-P1","PDF-"+doc+"-P1?doc=other","DOC-<script>"]){
    expect(parsePdfEvidenceRef({kind:id.startsWith("DOC")?"document":"document_page",id,href:"/"})).toBe(null);
  }
});

test("Link to non-PDF records stays on authorized Cloud PO/LOT",()=>{
  const ref={kind:"qa",id:"QA-"+doc,href:"/"};
  expect(cloudEvidenceHref(org,req,ref)).toBe("/hop-tac?org="+org+"&request="+req+"#tracepass-qa");
  expect(cloudEvidenceAnchor({kind:"dpp",id:"DPP-"+doc,href:"/"})).toBe("tracepass-dpp");
  expect(cloudEvidenceAnchor({kind:"request",id:"REQ-"+doc,href:"/"})).toBe("tracepass-request");
});
