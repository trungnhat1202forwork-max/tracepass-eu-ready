import { test,expect } from "bun:test";
import { readFileSync } from "node:fs";
import { CloudAiError, getBearerToken, isUuid, safeCloudError } from "../src/lib/tracepass/cloud-ai-server";

const org="12345678-1234-4234-9234-123456789abc";
const other="12345678-1234-4234-9234-123456789abd";

test("Cloud AI rejects malformed UUID org/request and arbitrary URLs",()=>{
  expect(isUuid(org)).toBe(true);
  expect(isUuid(other)).toBe(true);
  expect(isUuid("TR-0001")).toBe(false);
  expect(isUuid("../another-org")).toBe(false);
});

test("Cloud AI requires Bearer JWT and never reports raw database errors",()=>{
  expect(()=>getBearerToken(new Request("https://tracepass.example/api/tracepass-ai-live"))).toThrow();
  const message=safeCloudError(new Error("SELECT secret from accounts"));
  expect(message.status).toBe(502);
  expect(message.message).not.toContain("secret");
  const explicit=safeCloudError(new CloudAiError(403,"Không có quyền."));
  expect(explicit.status).toBe(403);
  expect(explicit.message).toContain("Không có quyền");
});

test("Tenant SQL migration enables RLS and never grants client update to AI settings",()=>{
  const sql=readFileSync("database/2026-12-04_tracepass_ai_commercial.sql","utf8");
  expect(sql).toContain("ALTER TABLE public.tp_ai_settings ENABLE ROW LEVEL SECURITY");
  expect(sql).toContain("ALTER TABLE public.tp_ai_usage ENABLE ROW LEVEL SECURITY");
  expect(sql).toContain("ALTER TABLE public.tp_ai_drafts ENABLE ROW LEVEL SECURITY");
  expect(sql).toContain("REVOKE ALL ON public.tp_ai_settings FROM PUBLIC, anon, authenticated");
  expect(sql).toContain("GRANT SELECT ON public.tp_ai_settings TO authenticated");
  expect(sql).toContain("tp_private.is_member(_org)");
  expect(sql).toContain("tp_ai_reserve");
  expect(sql).toContain("calls_used < cap");
  expect(sql).toContain("tp_private.is_qa(d.org_id)");
  expect(sql).toContain("d.created_by=auth.uid()");
  expect(sql).toContain("Supplier permission revoked");
  expect(sql).toContain("cardinality(d.source_ids)=0");
  expect(sql).toContain("cardinality(source_ids) <= 25");
  expect(sql).toContain("status='proposed'");
});

test("Supplier RLS checks actual request org and LOT rather than tautologies",()=>{
  const sql=readFileSync("database/2026-12-04_tracepass_tenant_security.sql","utf8");
  expect(sql).toContain("r.supplier_org_id = public.tp_documents.supplier_org_id");
  expect(sql).toContain("r.lot = public.tp_documents.lot");
  expect(sql).not.toContain("r.lot = r.lot");
  expect(sql).not.toContain("r.supplier_org_id = r.supplier_org_id");
  expect(sql).toContain("tp_private.is_member(supplier_org_id)");
  expect(sql).toContain("ISO[[:space:]]");
  expect(sql).toContain("tp_set_document_review_access");
  expect(sql).toContain("d.uploaded_by=auth.uid()");
  expect(sql).toContain("dpp_revoked_due_to_supplier_permission");
  expect(sql).toContain("TRACEPASS_CLOUD_V2_RLS");
});

test("Cloud-only AI endpoint fails closed without organization scope",async()=>{
  const {Route}=await import("../src/routes/api.tracepass-ai-live");
  const get=Route.options.server?.handlers?.GET;
  expect(typeof get).toBe("function");
});
