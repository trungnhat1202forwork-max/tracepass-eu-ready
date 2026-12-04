import { readFileSync } from "node:fs";
import { expect, test } from "bun:test";

/**
 * Structural contract tests are preventive checks of SQL + application code.
 * They do NOT replace real, independent tenant sessions and RLS integration tests.
 */
const root = process.cwd();
const file=(name:string)=>readFileSync(root+"/"+name,"utf8");
const sqlV1=file("docs/sql/tracepass_cloud_v1.sql");
const sqlV12=file("docs/sql/tracepass_cloud_v1_2.sql");
const sqlV2=file("database/2026-12-04_tracepass_tenant_security.sql");
const upload=file("src/routes/hop-tac.tsx");
const auth=file("src/lib/tracepass/auth.tsx");

test("Every tenant table is protected with Row Level Security",()=>{
  for(const table of [
    "tp_orgs","tp_members","tp_invites","tp_requests",
    "tp_documents","tp_qa_reviews","tp_dpp_publications","tp_audit",
  ]){
    expect(sqlV1).toContain("ALTER TABLE public."+table+" ENABLE ROW LEVEL SECURITY");
  }
  expect(sqlV12).toContain("ALTER TABLE public.tp_buyer_inquiries ENABLE ROW LEVEL SECURITY");
  const commercial=file("database/2026-12-04_tracepass_ai_commercial.sql");
  for(const table of ["tp_ai_settings","tp_ai_usage","tp_ai_drafts"]){
    expect(commercial).toContain("ALTER TABLE public."+table+" ENABLE ROW LEVEL SECURITY");
  }
});

test("Supplier upload RLS rejects mixed supplier and LOT",()=>{
  expect(sqlV2).toContain("r.supplier_org_id = public.tp_documents.supplier_org_id");
  expect(sqlV2).toContain("r.lot = public.tp_documents.lot");
  expect(sqlV2).toContain("uploaded_by = (select auth.uid())");
  expect(sqlV2).not.toMatch(/r\.supplier_org_id\s*=\s*r\.supplier_org_id/);
  expect(sqlV2).not.toMatch(/r\.lot\s*=\s*r\.lot/);
});

test("SME only sees Supplier evidence with explicit sharing permission",()=>{
  expect(sqlV12).toContain("(allow_sme_review AND tp_private.is_member(r.owner_org_id))");
  expect(sqlV1).toContain("d.allow_sme_review AND tp_private.is_member(r.owner_org_id)");
  expect(sqlV1).not.toContain("GRANT SELECT ON storage.objects TO anon");
});

test("Invites require authenticated email owner match",()=>{
  expect(sqlV1).toContain("email_confirmed_at IS NOT NULL");
  expect(sqlV1).toContain("inv.invite_email <> verified_email");
  expect(sqlV1).toContain("tp_private.is_admin(_org)");
});

test("QA and public DPP require genuine storage object and human authority",()=>{
  expect(sqlV2).toContain("NOT _checked_original_pdf");
  expect(sqlV2).toContain("NOT tp_private.is_qa(r.owner_org_id)");
  expect(sqlV2).toContain("bucket_id = 'tp-evidence' AND name = d.storage_path");
  expect(sqlV1).toContain("rv0.result='meets_buyer'");
  expect(sqlV1).toContain("d0.allow_sme_review");
  expect(sqlV1).toContain("revoked_at IS NULL");
});

test("Failed uploads reuse the same document ID and sharing follows Storage",()=>{
  expect(upload).toContain("pendingEvidenceUpload");
  expect(upload).toContain("retry?.id ?? crypto.randomUUID()");
  expect(upload).toContain("allow_sme_review: false, uploaded_by: userId");
  const storage=upload.indexOf('.upload(storagePath, file');
  const share=upload.indexOf('supabase.rpc("tp_set_document_review_access"');
  expect(storage).toBeGreaterThan(0);
  expect(share).toBeGreaterThan(storage);
});

test("Failed-upload metadata can only be cancelled by the owning Supplier while no Storage object exists",()=>{
  const sql=file("database/2026-12-04_tracepass_ops_upload_safety.sql");
  expect(sql).toContain("d.uploaded_by <> auth.uid()");
  expect(sql).toContain("tp_private.is_member(d.supplier_org_id)");
  expect(sql).toContain("bucket_id='tp-evidence' AND name=d.storage_path");
  expect(sql).toContain("EXISTS (SELECT 1 FROM public.tp_qa_reviews WHERE document_id=d.id)");
  expect(sql).toContain("REVOKE ALL ON FUNCTION public.tp_cancel_incomplete_document(uuid) FROM PUBLIC,anon");
  expect(upload).toContain('supabase.rpc("tp_cancel_incomplete_document"');
});

test("Account session controls distinguish this device and global revocation",()=>{
  expect(auth).toContain('scope: "local" | "global" = "local"');
  expect(auth).toContain("supabase.auth.signOut({ scope })");
  const shell=file("src/components/tracepass/AppShell.tsx");
  expect(shell).toContain('handleSignOut("local")');
  expect(shell).toContain('handleSignOut("global")');
});
