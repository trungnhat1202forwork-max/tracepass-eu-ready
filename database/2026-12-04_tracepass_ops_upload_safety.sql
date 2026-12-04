-- TRACEPASS production hardening: cancel only a failed, supplier-owned upload.
-- Safe to re-run. This does NOT delete any uploaded PDF, approved QA evidence
-- or published DPP. The RPC is never used for successful uploads.
BEGIN;

CREATE OR REPLACE FUNCTION public.tp_cancel_incomplete_document(_document uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  d public.tp_documents%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR _document IS NULL THEN
    RAISE EXCEPTION 'Sign-in and document ID required';
  END IF;
  SELECT * INTO d FROM public.tp_documents WHERE id=_document FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF d.uploaded_by <> auth.uid()
    OR NOT tp_private.is_member(d.supplier_org_id)
    OR EXISTS (
      SELECT 1 FROM public.tp_requests r
      WHERE r.id=d.request_id AND r.supplier_org_id <> d.supplier_org_id
    )
  THEN RAISE EXCEPTION 'Supplier owner permission required'; END IF;

  -- An existing Storage object or QA review is never deleted by this RPC.
  IF EXISTS (SELECT 1 FROM storage.objects
             WHERE bucket_id='tp-evidence' AND name=d.storage_path)
    OR EXISTS (SELECT 1 FROM public.tp_qa_reviews WHERE document_id=d.id)
  THEN RAISE EXCEPTION 'Uploaded or reviewed evidence cannot be discarded'; END IF;

  DELETE FROM public.tp_documents WHERE id=d.id;
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
    VALUES(d.supplier_org_id,auth.uid(),'upload_metadata_cancelled',d.id);
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.tp_cancel_incomplete_document(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tp_cancel_incomplete_document(uuid) TO authenticated;

-- Non-sensitive, read-only health marker and operational schema version.
CREATE OR REPLACE FUNCTION public.tp_ops_security_version()
RETURNS text LANGUAGE sql STABLE SECURITY INVOKER
SET search_path TO ''
AS $$ SELECT 'TRACEPASS_OPERATIONS_V1'::text $$;
REVOKE ALL ON FUNCTION public.tp_ops_security_version() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.tp_ops_security_version() TO anon,authenticated;

COMMIT;
