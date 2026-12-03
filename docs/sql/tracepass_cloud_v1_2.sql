BEGIN;
-- Buyer initiates inquiry; SME explicitly accepts and assigns a supplier.
CREATE TABLE public.tp_buyer_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_org_id uuid NOT NULL REFERENCES public.tp_orgs(id),
  sme_org_id uuid NOT NULL REFERENCES public.tp_orgs(id),
  product_name text NOT NULL CHECK(length(btrim(product_name)) BETWEEN 2 AND 180),
  sku text NOT NULL CHECK(length(btrim(sku)) BETWEEN 2 AND 80),
  po text NOT NULL CHECK(length(btrim(po)) BETWEEN 2 AND 100),
  lot text NOT NULL CHECK(length(btrim(lot)) BETWEEN 2 AND 100),
  deadline timestamptz NOT NULL,
  buyer_color_min numeric(2,1) NOT NULL CHECK(buyer_color_min BETWEEN 1 AND 5),
  buyer_staining_min numeric(2,1) NOT NULL CHECK(buyer_staining_min BETWEEN 1 AND 5),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_request_id uuid UNIQUE REFERENCES public.tp_requests(id),
  CHECK(buyer_org_id <> sme_org_id),
  UNIQUE(buyer_org_id,sme_org_id,po,lot)
);
ALTER TABLE public.tp_buyer_inquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY tp_inquiries_read ON public.tp_buyer_inquiries FOR SELECT TO authenticated
 USING(tp_private.is_member(buyer_org_id) OR tp_private.is_member(sme_org_id));
CREATE POLICY tp_inquiries_create ON public.tp_buyer_inquiries FOR INSERT TO authenticated
 WITH CHECK(created_by=(SELECT auth.uid()) AND tp_private.is_admin(buyer_org_id)
   AND (SELECT kind FROM public.tp_orgs WHERE id=buyer_org_id)='buyer'
   AND (SELECT kind FROM public.tp_orgs WHERE id=sme_org_id)='sme');
GRANT SELECT,INSERT ON public.tp_buyer_inquiries TO authenticated;
CREATE FUNCTION public.tp_accept_buyer_inquiry(_inquiry uuid, _supplier_org uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE iq public.tp_buyer_inquiries%ROWTYPE; out_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Login required'; END IF;
  SELECT * INTO iq FROM public.tp_buyer_inquiries WHERE id=_inquiry FOR UPDATE;
  IF NOT FOUND OR iq.accepted_request_id IS NOT NULL OR NOT tp_private.is_admin(iq.sme_org_id)
    OR (SELECT kind FROM public.tp_orgs WHERE id=_supplier_org) <> 'supplier'
  THEN RAISE EXCEPTION 'Inquiry not available for SME acceptance'; END IF;
  INSERT INTO public.tp_requests(owner_org_id,supplier_org_id,buyer_org_id,product_name,sku,po,lot,deadline,
    deadline_source,buyer_color_min,buyer_staining_min,created_by)
    VALUES(iq.sme_org_id,_supplier_org,iq.buyer_org_id,iq.product_name,iq.sku,iq.po,iq.lot,iq.deadline,
      'Buyer inquiry',iq.buyer_color_min,iq.buyer_staining_min,auth.uid())
    RETURNING id INTO out_id;
  UPDATE public.tp_buyer_inquiries SET accepted_request_id=out_id WHERE id=iq.id;
  RETURN out_id;
END $$;
REVOKE ALL ON FUNCTION public.tp_accept_buyer_inquiry(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.tp_accept_buyer_inquiry(uuid,uuid) TO authenticated;

-- Supplier consent hides even ISO metadata (sample code, lab) from SME until granted.
DROP POLICY tp_doc_read ON public.tp_documents;
CREATE POLICY tp_doc_read ON public.tp_documents FOR SELECT TO authenticated
  USING(EXISTS(SELECT 1 FROM public.tp_requests r WHERE r.id=request_id
     AND (tp_private.is_member(r.supplier_org_id)
      OR (allow_sme_review AND tp_private.is_member(r.owner_org_id)))));
COMMIT;