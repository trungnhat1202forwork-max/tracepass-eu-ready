-- TRACEPASS Cloud hotfix: harden supplier-owned document metadata and ISO QA.
-- Intentionally non-destructive to existing rows; RLS remains enabled.
-- Verified against public.tp_requests/public.tp_documents on 2026-12-04.
BEGIN;

DROP POLICY IF EXISTS tp_doc_create ON public.tp_documents;
CREATE POLICY tp_doc_create ON public.tp_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = (select auth.uid())
    AND tp_private.is_member(supplier_org_id)
    AND storage_path LIKE (supplier_org_id::text || '/' || id::text || '/%')
    AND EXISTS (
      SELECT 1 FROM public.tp_requests r
      WHERE r.id = public.tp_documents.request_id
        AND r.supplier_org_id = public.tp_documents.supplier_org_id
        AND r.lot = public.tp_documents.lot
    )
  );

CREATE OR REPLACE FUNCTION public.tp_review_iso(_document uuid, _checked_original_pdf boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE d public.tp_documents%ROWTYPE;
        r public.tp_requests%ROWTYPE;
        verdict text;
BEGIN
  IF auth.uid() IS NULL OR NOT _checked_original_pdf THEN
    RAISE EXCEPTION 'QA must verify original report';
  END IF;
  SELECT * INTO d FROM public.tp_documents WHERE id = _document;
  IF NOT FOUND THEN RAISE EXCEPTION 'No document'; END IF;
  SELECT * INTO r FROM public.tp_requests WHERE id = d.request_id;
  IF NOT FOUND OR NOT tp_private.is_qa(r.owner_org_id)
    OR r.supplier_org_id <> d.supplier_org_id
    OR r.lot <> d.lot
    OR NOT d.allow_sme_review
    OR NOT (d.standard ~* '^ISO[[:space:]]*105[[:space:]]*-[[:space:]]*C06')
    OR length(btrim(d.report_id)) = 0
    OR length(btrim(d.lab)) = 0
    OR NOT EXISTS (
      SELECT 1 FROM storage.objects
      WHERE bucket_id = 'tp-evidence' AND name = d.storage_path
    )
  THEN RAISE EXCEPTION 'Document, method, LOT, owner consent or QA permissions invalid'; END IF;
  verdict := CASE
    WHEN d.color_grade >= r.buyer_color_min
      AND d.staining_grade >= r.buyer_staining_min
    THEN 'meets_buyer'
    ELSE 'below_buyer' END;
  INSERT INTO public.tp_qa_reviews(request_id,document_id,owner_org_id,reviewer_id,result)
  VALUES (r.id,d.id,r.owner_org_id,auth.uid(),verdict);
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
  VALUES(r.owner_org_id,auth.uid(),'iso_qa_review',d.id);
  RETURN verdict;
END $function$;

-- Supplier can revoke a previously granted document sharing consent.
-- Revocation also invalidates active public DPP snapshots tied to that request;
-- SME must re-review/re-publish after obtaining renewed consent.
CREATE OR REPLACE FUNCTION public.tp_set_document_review_access(_document uuid,_allow boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE d public.tp_documents%ROWTYPE;
        r public.tp_requests%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Login required'; END IF;
  SELECT * INTO d FROM public.tp_documents WHERE id=_document FOR UPDATE;
  IF NOT FOUND OR NOT tp_private.is_member(d.supplier_org_id)
    OR NOT (d.uploaded_by=auth.uid() OR tp_private.is_admin(d.supplier_org_id))
  THEN RAISE EXCEPTION 'Supplier permission required'; END IF;
  SELECT * INTO r FROM public.tp_requests WHERE id=d.request_id;
  IF NOT FOUND OR r.supplier_org_id<>d.supplier_org_id OR r.lot<>d.lot
  THEN RAISE EXCEPTION 'Document not associated with matching Supplier/LOT'; END IF;
  UPDATE public.tp_documents SET allow_sme_review=_allow WHERE id=d.id;
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
  VALUES(d.supplier_org_id,auth.uid(),
    CASE WHEN _allow THEN 'supplier_doc_granted' ELSE 'supplier_doc_revoked' END,d.id);
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
  VALUES(r.owner_org_id,auth.uid(),
    CASE WHEN _allow THEN 'sme_doc_granted' ELSE 'sme_doc_revoked' END,d.id);
  IF NOT _allow THEN
    UPDATE public.tp_dpp_publications SET revoked_at=now()
      WHERE request_id=r.id AND revoked_at IS NULL;
    INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
      VALUES(r.owner_org_id,auth.uid(),'dpp_revoked_due_to_supplier_permission',r.id);
  END IF;
  RETURN true;
END $f$;
REVOKE ALL ON FUNCTION public.tp_set_document_review_access(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tp_set_document_review_access(uuid,boolean) TO authenticated;

-- Version marker ensures clients refuse to operate against the old tenant policy.
CREATE OR REPLACE FUNCTION public.tp_cloud_security_version()
RETURNS text LANGUAGE sql STABLE
SET search_path TO '' AS $f$
  SELECT 'TRACEPASS_CLOUD_V2_RLS'::text
$f$;
REVOKE ALL ON FUNCTION public.tp_cloud_security_version() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.tp_cloud_security_version() TO anon, authenticated, service_role;

COMMIT;