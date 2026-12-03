BEGIN;
-- Harmless identity probe: never sign up or upload to an unrelated Supabase endpoint.
CREATE FUNCTION public.tp_cloud_ping() RETURNS text
LANGUAGE sql STABLE SECURITY INVOKER
AS $$ SELECT 'TRACEPASS_CLOUD_V1'::text $$;
REVOKE ALL ON FUNCTION public.tp_cloud_ping() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tp_cloud_ping() TO anon,authenticated;

CREATE FUNCTION tp_private.audit_request_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
BEGIN
 INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
 VALUES(NEW.owner_org_id,NEW.created_by,'request_created',NEW.id);
 RETURN NEW;
END $$;
CREATE TRIGGER tp_request_created_audit AFTER INSERT ON public.tp_requests
FOR EACH ROW EXECUTE FUNCTION tp_private.audit_request_insert();

CREATE FUNCTION tp_private.audit_document_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
BEGIN
 INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
 VALUES(NEW.supplier_org_id,NEW.uploaded_by,'iso_document_registered',NEW.id);
 RETURN NEW;
END $$;
CREATE TRIGGER tp_document_created_audit AFTER INSERT ON public.tp_documents
FOR EACH ROW EXECUTE FUNCTION tp_private.audit_document_insert();

REVOKE ALL ON FUNCTION tp_private.audit_request_insert(),
  tp_private.audit_document_insert() FROM PUBLIC,anon,authenticated;
COMMIT;