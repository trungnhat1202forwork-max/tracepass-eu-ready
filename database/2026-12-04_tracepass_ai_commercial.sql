-- TRACEPASS Cloud: opt-in AI for real B2B tenant data. Apply AFTER tenant_security.sql.
-- Does not backfill/mutate existing organization data. Paid plans require manual
-- contract provisioning; this migration does NOT collect payment or activate a plan.
BEGIN;

CREATE TABLE IF NOT EXISTS public.tp_ai_settings (
  org_id uuid PRIMARY KEY REFERENCES public.tp_orgs(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  allow_document_text boolean NOT NULL DEFAULT false,
  plan_code text NOT NULL DEFAULT 'trial' CHECK (plan_code IN ('trial','starter','professional','premium')),
  plan_status text NOT NULL DEFAULT 'trial' CHECK (plan_status IN ('trial','active','suspended')),
  agreed_at timestamptz,
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tp_ai_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tp_ai_settings_read ON public.tp_ai_settings;
CREATE POLICY tp_ai_settings_read ON public.tp_ai_settings FOR SELECT TO authenticated
USING (tp_private.is_member(org_id));
REVOKE ALL ON public.tp_ai_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.tp_ai_settings TO authenticated;

CREATE TABLE IF NOT EXISTS public.tp_ai_usage (
  org_id uuid NOT NULL REFERENCES public.tp_orgs(id) ON DELETE CASCADE,
  month_utc date NOT NULL,
  calls_used integer NOT NULL DEFAULT 0 CHECK (calls_used >= 0),
  PRIMARY KEY (org_id,month_utc)
);
ALTER TABLE public.tp_ai_usage ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tp_ai_usage_read ON public.tp_ai_usage;
CREATE POLICY tp_ai_usage_read ON public.tp_ai_usage FOR SELECT TO authenticated
USING (tp_private.is_member(org_id));
REVOKE ALL ON public.tp_ai_usage FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.tp_ai_usage TO authenticated;

CREATE TABLE IF NOT EXISTS public.tp_ai_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.tp_orgs(id) ON DELETE CASCADE,
  request_id uuid NOT NULL REFERENCES public.tp_requests(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  content text NOT NULL CHECK (length(btrim(content)) BETWEEN 10 AND 10000),
  source_ids text[] NOT NULL DEFAULT ARRAY[]::text[] CHECK (cardinality(source_ids) <= 25),
  draft_kind text NOT NULL DEFAULT 'buyer_response'
    CHECK (draft_kind IN ('buyer_response','supplier_followup','qa_checklist','dpp_gap_checklist')),
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  CONSTRAINT tp_ai_draft_decision CHECK (
    (status='proposed' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status IN ('approved','rejected') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS tp_ai_drafts_org_request_created_idx
  ON public.tp_ai_drafts(org_id,request_id,created_at DESC);
ALTER TABLE public.tp_ai_drafts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tp_ai_drafts_read ON public.tp_ai_drafts;
CREATE POLICY tp_ai_drafts_read ON public.tp_ai_drafts FOR SELECT TO authenticated
USING (tp_private.is_member(org_id));
DROP POLICY IF EXISTS tp_ai_drafts_insert ON public.tp_ai_drafts;
CREATE POLICY tp_ai_drafts_insert ON public.tp_ai_drafts FOR INSERT TO authenticated
WITH CHECK (
  created_by = (SELECT auth.uid())
  AND status = 'proposed'
  AND reviewed_by IS NULL AND reviewed_at IS NULL
  AND tp_private.is_member(org_id)
  AND EXISTS (
    SELECT 1 FROM public.tp_requests r
    WHERE r.id = public.tp_ai_drafts.request_id AND r.owner_org_id = public.tp_ai_drafts.org_id
  )
);
REVOKE ALL ON public.tp_ai_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.tp_ai_drafts TO authenticated;

CREATE OR REPLACE FUNCTION public.tp_ai_set_consent(
  _org uuid, _enabled boolean, _allow_document_text boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
BEGIN
  IF auth.uid() IS NULL OR NOT tp_private.is_admin(_org)
     OR NOT EXISTS (SELECT 1 FROM public.tp_orgs WHERE id=_org AND kind='sme')
  THEN RAISE EXCEPTION 'Not permitted to change AI settings'; END IF;
  INSERT INTO public.tp_ai_settings(org_id,enabled,allow_document_text,agreed_at,updated_by)
  VALUES(_org,_enabled,(_enabled AND _allow_document_text),
    CASE WHEN _enabled THEN now() ELSE NULL END,auth.uid())
  ON CONFLICT (org_id) DO UPDATE SET
    enabled=EXCLUDED.enabled,
    allow_document_text=EXCLUDED.allow_document_text,
    agreed_at=CASE WHEN EXCLUDED.enabled THEN now() ELSE NULL END,
    updated_by=auth.uid(),
    updated_at=now();
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
    VALUES(_org,auth.uid(),CASE WHEN _enabled THEN 'ai_opt_in' ELSE 'ai_opt_out' END,_org);
  RETURN true;
END $f$;
REVOKE ALL ON FUNCTION public.tp_ai_set_consent(uuid,boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tp_ai_set_consent(uuid,boolean,boolean) TO authenticated;

-- Atomic monthly reservation. Calls on unsuccessful provider responses still count.
-- Caller cannot choose/modify a paid plan. No use of mutable user_metadata.
CREATE OR REPLACE FUNCTION public.tp_ai_reserve(_org uuid,_request uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE s public.tp_ai_settings%ROWTYPE; cap integer; n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT tp_private.is_member(_org) OR
    NOT EXISTS (SELECT 1 FROM public.tp_requests r WHERE r.id=_request AND r.owner_org_id=_org)
  THEN RAISE EXCEPTION 'AI request outside authorized SME organization'; END IF;
  SELECT * INTO s FROM public.tp_ai_settings WHERE org_id=_org;
  IF NOT FOUND OR NOT s.enabled OR (s.plan_status NOT IN ('trial','active')) THEN
    RAISE EXCEPTION 'Organization has not enabled AI or its plan is inactive'; END IF;
  IF s.plan_code<>'trial' AND s.plan_status<>'active' THEN
    RAISE EXCEPTION 'Paid plan has not been activated'; END IF;
  cap:=CASE s.plan_code
    WHEN 'trial' THEN 25 WHEN 'starter' THEN 100
    WHEN 'professional' THEN 500 WHEN 'premium' THEN 1500 ELSE 0 END;
  INSERT INTO public.tp_ai_usage(org_id,month_utc,calls_used)
    VALUES(_org,date_trunc('month',now() AT TIME ZONE 'UTC')::date,1)
    ON CONFLICT (org_id,month_utc) DO UPDATE
    SET calls_used=public.tp_ai_usage.calls_used+1
    WHERE public.tp_ai_usage.calls_used < cap
    RETURNING calls_used INTO n;
  IF n IS NULL THEN RAISE EXCEPTION 'AI monthly quota exceeded'; END IF;
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
    VALUES(_org,auth.uid(),'ai_request_reserved',_request);
  RETURN n;
END $f$;
REVOKE ALL ON FUNCTION public.tp_ai_reserve(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tp_ai_reserve(uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.tp_ai_review_draft(_draft uuid, _decision text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE d public.tp_ai_drafts%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR _decision NOT IN ('approved','rejected') THEN
    RAISE EXCEPTION 'Invalid review'; END IF;
  SELECT * INTO d FROM public.tp_ai_drafts WHERE id=_draft FOR UPDATE;
  IF NOT FOUND OR d.status<>'proposed' OR NOT tp_private.is_qa(d.org_id) THEN
    RAISE EXCEPTION 'QA or administrator approval required'; END IF;
  IF _decision='approved' AND d.created_by=auth.uid() THEN
    RAISE EXCEPTION 'Independent QA reviewer required: author cannot approve own AI draft';
  END IF;
  IF _decision='approved' AND cardinality(d.source_ids)=0 THEN
    RAISE EXCEPTION 'AI draft has no evidence references: QA cannot approve without source review';
  END IF;
  -- A revoked Supplier document invalidates any AI draft citing that evidence.
  -- PDF-page references are handled by finding the UUID inside the source ID.
  IF _decision='approved' AND EXISTS (
    SELECT 1
    FROM public.tp_documents evidence
    WHERE evidence.request_id=d.request_id
      AND evidence.allow_sme_review=false
      AND EXISTS (
        SELECT 1 FROM unnest(d.source_ids) src
        WHERE src LIKE ('DOC-'||evidence.id::text)
           OR src LIKE ('PDF-'||evidence.id::text||'-P%')
      )
  ) THEN
    RAISE EXCEPTION 'Supplier permission revoked: re-evaluate AI draft sources before QA approval';
  END IF;
  UPDATE public.tp_ai_drafts SET status=_decision,reviewed_by=auth.uid(),reviewed_at=now()
    WHERE id=d.id;
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
    VALUES(d.org_id,auth.uid(),'ai_draft_' || _decision,d.id);
  RETURN true;
END $f$;
REVOKE ALL ON FUNCTION public.tp_ai_review_draft(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.tp_ai_review_draft(uuid,text) TO authenticated;

COMMIT;