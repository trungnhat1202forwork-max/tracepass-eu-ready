-- TRACEPASS Cloud V1. Apply only to Lovable Cloud database of TRACEPASS Ready.
-- Never run on tracepass-business-validation or misa-solution-hub.
BEGIN;
CREATE SCHEMA IF NOT EXISTS tp_private;

CREATE TABLE public.tp_orgs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
  kind text NOT NULL CHECK (kind IN ('sme','supplier','buyer')),
  owner_id uuid NOT NULL REFERENCES auth.users(id),
  discoverable boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.tp_members (
  org_id uuid NOT NULL REFERENCES public.tp_orgs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner','admin','qa','member')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id,user_id)
);
CREATE TABLE public.tp_invites (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.tp_orgs(id) ON DELETE CASCADE,
  invite_email text NOT NULL CHECK (invite_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  role text NOT NULL CHECK (role IN ('admin','qa','member')),
  invited_by uuid NOT NULL REFERENCES auth.users(id),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tp_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_org_id uuid NOT NULL REFERENCES public.tp_orgs(id),
  supplier_org_id uuid NOT NULL REFERENCES public.tp_orgs(id),
  buyer_org_id uuid REFERENCES public.tp_orgs(id),
  product_name text NOT NULL CHECK (char_length(btrim(product_name)) BETWEEN 2 AND 180),
  sku text NOT NULL CHECK (char_length(btrim(sku)) BETWEEN 2 AND 80),
  po text NOT NULL CHECK (char_length(btrim(po)) BETWEEN 2 AND 100),
  lot text NOT NULL CHECK (char_length(btrim(lot)) BETWEEN 2 AND 100),
  deadline timestamptz NOT NULL,
  deadline_source text NOT NULL DEFAULT 'Theo yêu cầu buyer',
  buyer_color_min numeric(2,1) NOT NULL CHECK (buyer_color_min BETWEEN 1 AND 5),
  buyer_staining_min numeric(2,1) NOT NULL CHECK (buyer_staining_min BETWEEN 1 AND 5),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tp_unique_org_po_lot UNIQUE(owner_org_id,po,lot),
  CONSTRAINT tp_distinct_request_orgs CHECK(owner_org_id <> supplier_org_id)
);
CREATE TABLE public.tp_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.tp_requests(id),
  supplier_org_id uuid NOT NULL REFERENCES public.tp_orgs(id),
  lot text NOT NULL,
  standard text NOT NULL DEFAULT 'ISO 105-C06:2010' CHECK (standard = 'ISO 105-C06:2010'),
  sample_code text NOT NULL CHECK (length(btrim(sample_code)) > 0),
  report_id text NOT NULL CHECK (length(btrim(report_id)) > 0),
  report_date date NOT NULL,
  lab text NOT NULL CHECK (length(btrim(lab)) > 0),
  method text NOT NULL CHECK (length(btrim(method)) > 0),
  color_grade numeric(2,1) NOT NULL CHECK (color_grade BETWEEN 1 AND 5 AND color_grade * 2 = trunc(color_grade * 2)),
  staining_grade numeric(2,1) NOT NULL CHECK (staining_grade BETWEEN 1 AND 5 AND staining_grade * 2 = trunc(staining_grade * 2)),
  storage_path text NOT NULL UNIQUE CHECK (length(storage_path) BETWEEN 10 AND 512),
  filename text NOT NULL CHECK (length(filename) BETWEEN 1 AND 180),
  allow_sme_review boolean NOT NULL DEFAULT false,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.tp_qa_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.tp_requests(id),
  document_id uuid NOT NULL UNIQUE REFERENCES public.tp_documents(id),
  owner_org_id uuid NOT NULL REFERENCES public.tp_orgs(id),
  reviewer_id uuid NOT NULL REFERENCES auth.users(id),
  result text NOT NULL CHECK (result IN ('meets_buyer','below_buyer')),
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.tp_dpp_publications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.tp_requests(id),
  owner_org_id uuid NOT NULL REFERENCES public.tp_orgs(id),
  version int NOT NULL CHECK (version BETWEEN 1 AND 100000),
  share_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  snapshot jsonb NOT NULL,
  published_by uuid NOT NULL REFERENCES auth.users(id),
  published_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE(request_id,version)
);
CREATE TABLE public.tp_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.tp_orgs(id),
  actor_id uuid REFERENCES auth.users(id),
  event_name text NOT NULL,
  subject_id uuid NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX tp_requests_supplier_idx ON public.tp_requests(supplier_org_id);
CREATE INDEX tp_requests_buyer_idx ON public.tp_requests(buyer_org_id);
CREATE INDEX tp_docs_req_idx ON public.tp_documents(request_id);
CREATE INDEX tp_audit_org_idx ON public.tp_audit(org_id,recorded_at DESC);

-- Never trust a browser role switch or editable auth.user_metadata.
CREATE FUNCTION tp_private.my_role(_org uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT m.role FROM public.tp_members m WHERE m.org_id = _org AND m.user_id = auth.uid() LIMIT 1 $$;
CREATE FUNCTION tp_private.is_member(_org uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS(SELECT 1 FROM public.tp_members m WHERE m.org_id = _org AND m.user_id = auth.uid()) $$;
CREATE FUNCTION tp_private.is_admin(_org uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT COALESCE(tp_private.my_role(_org) IN ('owner','admin'),false) $$;
CREATE FUNCTION tp_private.is_qa(_org uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT COALESCE(tp_private.my_role(_org) IN ('owner','admin','qa'),false) $$;

CREATE FUNCTION tp_private.add_owner() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NEW.owner_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Organization owner must be the authenticated user';
  END IF;
  INSERT INTO public.tp_members(org_id,user_id,role) VALUES(NEW.id,NEW.owner_id,'owner');
  RETURN NEW;
END $$;
CREATE TRIGGER tp_add_org_owner AFTER INSERT ON public.tp_orgs
FOR EACH ROW EXECUTE FUNCTION tp_private.add_owner();

CREATE FUNCTION public.tp_make_invite(_org uuid, _email text, _role text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE t uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT tp_private.is_admin(_org) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF _role NOT IN ('admin','qa','member') OR _email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  THEN RAISE EXCEPTION 'Invalid invitation'; END IF;
  INSERT INTO public.tp_invites(org_id,invite_email,role,invited_by)
    VALUES(_org,lower(btrim(_email)),_role,auth.uid()) RETURNING token INTO t;
  RETURN t;
END $$;

CREATE FUNCTION public.tp_accept_invite(_token uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE inv public.tp_invites%ROWTYPE; uid uuid; verified_email text;
BEGIN
  uid := auth.uid();
  SELECT lower(email) INTO verified_email FROM auth.users
    WHERE id=uid AND email_confirmed_at IS NOT NULL;
  IF uid IS NULL OR verified_email IS NULL THEN RAISE EXCEPTION 'Verified login required'; END IF;
  SELECT * INTO inv FROM public.tp_invites WHERE token=_token FOR UPDATE;
  IF NOT FOUND OR inv.accepted_at IS NOT NULL OR inv.expires_at < now()
     OR inv.invite_email <> verified_email THEN RAISE EXCEPTION 'Invite invalid, expired or wrong email'; END IF;
  INSERT INTO public.tp_members(org_id,user_id,role)
    VALUES(inv.org_id,uid,inv.role)
    ON CONFLICT (org_id,user_id) DO NOTHING;
  UPDATE public.tp_invites SET accepted_at=now() WHERE token=_token;
  RETURN inv.org_id;
END $$;

CREATE FUNCTION public.tp_review_iso(_document uuid, _checked_original_pdf boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE d public.tp_documents%ROWTYPE; r public.tp_requests%ROWTYPE; verdict text;
BEGIN
  IF auth.uid() IS NULL OR NOT _checked_original_pdf THEN RAISE EXCEPTION 'QA must verify original PDF'; END IF;
  SELECT * INTO d FROM public.tp_documents WHERE id=_document;
  IF NOT FOUND THEN RAISE EXCEPTION 'No document'; END IF;
  SELECT * INTO r FROM public.tp_requests WHERE id=d.request_id;
  IF NOT tp_private.is_qa(r.owner_org_id) OR r.supplier_org_id <> d.supplier_org_id
    OR r.lot <> d.lot OR NOT d.allow_sme_review
    OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='tp-evidence' AND name=d.storage_path)
  THEN RAISE EXCEPTION 'Document, LOT, consent or QA permissions not valid'; END IF;
  verdict := CASE WHEN d.color_grade >= r.buyer_color_min
                        AND d.staining_grade >= r.buyer_staining_min
                        THEN 'meets_buyer' ELSE 'below_buyer' END;
  INSERT INTO public.tp_qa_reviews(request_id,document_id,owner_org_id,reviewer_id,result)
    VALUES(r.id,d.id,r.owner_org_id,auth.uid(),verdict);
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
    VALUES(r.owner_org_id,auth.uid(),'iso_qa_review',d.id);
  RETURN verdict;
END $$;

CREATE FUNCTION public.tp_publish_dpp(_request uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE r public.tp_requests%ROWTYPE; d public.tp_documents%ROWTYPE; rv public.tp_qa_reviews%ROWTYPE;
        new_version int; token uuid; snap jsonb;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Login required'; END IF;
  SELECT * INTO r FROM public.tp_requests WHERE id=_request;
  IF NOT FOUND OR NOT tp_private.is_admin(r.owner_org_id) THEN RAISE EXCEPTION 'Not permitted to publish'; END IF;
  SELECT rv0.* INTO rv FROM public.tp_qa_reviews rv0
    JOIN public.tp_documents d0 ON d0.id=rv0.document_id
    WHERE rv0.request_id=r.id AND rv0.result='meets_buyer'
      AND d0.allow_sme_review AND d0.lot=r.lot
      AND EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='tp-evidence' AND name=d0.storage_path)
    ORDER BY rv0.reviewed_at DESC LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'No QA-approved report meeting buyer thresholds'; END IF;
  SELECT * INTO d FROM public.tp_documents WHERE id=rv.document_id;
  SELECT COALESCE(max(version),0)+1 INTO new_version FROM public.tp_dpp_publications WHERE request_id=r.id;
  snap := jsonb_build_object(
    'title','TRACEPASS DPP prototype — not EU certification',
    'product_name',r.product_name,'sku',r.sku,'lot',r.lot,
    'iso_method',d.standard,'lab',d.lab,
    'wash_color_grade',d.color_grade,'staining_grade',d.staining_grade,
    'buyer_wash_color_min',r.buyer_color_min,'buyer_staining_min',r.buyer_staining_min,
    'qa_checked_at',rv.reviewed_at,
    'publication_version',new_version,'published_at',now(),
    'disclaimer','Buyer threshold comparison only. Not ISO certification, EU registry or ESPR compliance.'
  );
  INSERT INTO public.tp_dpp_publications(request_id,owner_org_id,version,snapshot,published_by)
    VALUES(r.id,r.owner_org_id,new_version,snap,auth.uid()) RETURNING share_token INTO token;
  INSERT INTO public.tp_audit(org_id,actor_id,event_name,subject_id)
    VALUES(r.owner_org_id,auth.uid(),'dpp_published',r.id);
  RETURN token;
END $$;

-- Public RPC reveals only sanitized snapshots, never report files or token listings.
CREATE FUNCTION public.tp_read_public_dpp(_token uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT snapshot FROM public.tp_dpp_publications
       WHERE share_token=_token AND revoked_at IS NULL LIMIT 1 $$;

CREATE FUNCTION public.tp_revoke_dpp(_token uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE o uuid;
BEGIN
  SELECT owner_org_id INTO o FROM public.tp_dpp_publications WHERE share_token=_token;
  IF o IS NULL OR NOT tp_private.is_admin(o) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  UPDATE public.tp_dpp_publications SET revoked_at=now()
  WHERE share_token=_token AND revoked_at IS NULL;
  RETURN FOUND;
END $$;

-- Every exposed table is secured; nobody may write trusted reviews, DPP or audits directly.
ALTER TABLE public.tp_orgs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tp_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tp_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tp_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tp_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tp_qa_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tp_dpp_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tp_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY tp_org_read ON public.tp_orgs FOR SELECT TO authenticated
  USING(discoverable OR tp_private.is_member(id));
CREATE POLICY tp_org_create ON public.tp_orgs FOR INSERT TO authenticated
  WITH CHECK(owner_id=(SELECT auth.uid()));
CREATE POLICY tp_members_self ON public.tp_members FOR SELECT TO authenticated
  USING(user_id=(SELECT auth.uid()));
CREATE POLICY tp_req_read ON public.tp_requests FOR SELECT TO authenticated
  USING(tp_private.is_member(owner_org_id) OR tp_private.is_member(supplier_org_id)
        OR (buyer_org_id IS NOT NULL AND tp_private.is_member(buyer_org_id)));
CREATE POLICY tp_req_create ON public.tp_requests FOR INSERT TO authenticated
  WITH CHECK(created_by=(SELECT auth.uid()) AND tp_private.is_admin(owner_org_id)
    AND (SELECT kind FROM public.tp_orgs WHERE id=owner_org_id)='sme'
    AND (SELECT kind FROM public.tp_orgs WHERE id=supplier_org_id)='supplier'
    AND (buyer_org_id IS NULL OR (SELECT kind FROM public.tp_orgs WHERE id=buyer_org_id)='buyer'));
CREATE POLICY tp_doc_read ON public.tp_documents FOR SELECT TO authenticated
  USING(EXISTS(SELECT 1 FROM public.tp_requests r
    WHERE r.id=request_id AND (tp_private.is_member(r.owner_org_id)
                             OR tp_private.is_member(r.supplier_org_id))));
CREATE POLICY tp_doc_create ON public.tp_documents FOR INSERT TO authenticated
  WITH CHECK(uploaded_by=(SELECT auth.uid()) AND tp_private.is_member(supplier_org_id)
    AND storage_path LIKE supplier_org_id::text||'/'||id::text||'/%'
    AND EXISTS(SELECT 1 FROM public.tp_requests r
      WHERE r.id=request_id AND r.supplier_org_id=supplier_org_id AND r.lot=lot));
CREATE POLICY tp_reviews_read ON public.tp_qa_reviews FOR SELECT TO authenticated
  USING(tp_private.is_member(owner_org_id));
CREATE POLICY tp_pubs_read ON public.tp_dpp_publications FOR SELECT TO authenticated
  USING(tp_private.is_member(owner_org_id));
CREATE POLICY tp_audit_read ON public.tp_audit FOR SELECT TO authenticated
  USING(tp_private.is_admin(org_id));

-- Private PDF Storage: upload only the document uploader's own immutable path.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 VALUES('tp-evidence','tp-evidence',false,15728640,
        ARRAY['application/pdf','image/png','image/jpeg'])
 ON CONFLICT(id) DO NOTHING;
CREATE POLICY tp_storage_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK(bucket_id='tp-evidence' AND EXISTS(
    SELECT 1 FROM public.tp_documents d
    WHERE d.storage_path=name AND d.uploaded_by=(SELECT auth.uid())));
CREATE POLICY tp_storage_read ON storage.objects FOR SELECT TO authenticated
  USING(bucket_id='tp-evidence' AND EXISTS(
    SELECT 1 FROM public.tp_documents d
    JOIN public.tp_requests r ON r.id=d.request_id
    WHERE d.storage_path=name
      AND (tp_private.is_member(r.supplier_org_id)
        OR (d.allow_sme_review AND tp_private.is_member(r.owner_org_id)))));

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon,authenticated;
GRANT SELECT ON public.tp_orgs,public.tp_members,public.tp_requests,public.tp_documents,
  public.tp_qa_reviews,public.tp_dpp_publications,public.tp_audit TO authenticated;
GRANT INSERT ON public.tp_orgs,public.tp_requests,public.tp_documents TO authenticated;
REVOKE ALL ON FUNCTION public.tp_make_invite(uuid,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.tp_accept_invite(uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.tp_review_iso(uuid,boolean) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.tp_publish_dpp(uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.tp_read_public_dpp(uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.tp_revoke_dpp(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tp_make_invite(uuid,text,text),
  public.tp_accept_invite(uuid),public.tp_review_iso(uuid,boolean),
  public.tp_publish_dpp(uuid),public.tp_revoke_dpp(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.tp_read_public_dpp(uuid) TO anon,authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA tp_private FROM PUBLIC,anon;
GRANT USAGE ON SCHEMA tp_private TO authenticated;
GRANT EXECUTE ON FUNCTION tp_private.my_role(uuid),tp_private.is_member(uuid),
  tp_private.is_admin(uuid),tp_private.is_qa(uuid) TO authenticated;
COMMIT;
