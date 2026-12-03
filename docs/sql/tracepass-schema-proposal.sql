-- DESIGN PROPOSAL ONLY — NOT APPLIED. Never run against survey or MISA projects.
-- Requires Supabase project specifically approved for TRACEPASS + security review.
-- This file is deliberately NOT in supabase/migrations and does not modify any live DB.
begin;

create table if not exists public.tp_organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tp_memberships (
  org_id uuid not null references public.tp_organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'qa', 'supplier', 'buyer', 'viewer')),
  active boolean not null default true,
  primary key (org_id, user_id)
);

create table if not exists public.tp_products (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.tp_organizations(id),
  sku text not null,
  name text not null,
  composition jsonb not null default '[]'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (org_id, sku),
  unique (id, org_id)
);

create table if not exists public.tp_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.tp_organizations(id),
  product_id uuid not null,
  buyer_name text not null,
  buyer_org_id uuid references public.tp_organizations(id),
  po text not null,
  lots text[] not null check (array_length(lots, 1) >= 1),
  deadline timestamptz not null,
  deadline_source text not null,
  request_status text not null default 'collecting',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (product_id, org_id) references public.tp_products(id, org_id)
);

create table if not exists public.tp_documents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.tp_organizations(id),
  product_id uuid,
  lot text not null,
  standard text,
  report_id text,
  report_version text,
  storage_key text not null unique,
  sha256 text,
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (product_id, org_id) references public.tp_products(id, org_id)
);

create table if not exists public.tp_request_checklist (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  request_id uuid not null,
  document_id uuid,
  label text not null,
  item_status text not null default 'missing'
    check (item_status in ('missing', 'received', 'verified')),
  foreign key (request_id, org_id) references public.tp_requests(id, org_id) on delete cascade,
  foreign key (document_id, org_id) references public.tp_documents(id, org_id)
);

-- A review is a separate immutable fact; do not store trusted approval as user-editable document text.
create table if not exists public.tp_qa_reviews (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  document_id uuid not null,
  reviewer_id uuid not null references auth.users(id),
  buyer_criteria jsonb not null,
  results jsonb not null,
  decision text not null check (decision in ('meets_buyer', 'below_buyer', 'needs_review')),
  reviewed_at timestamptz not null default now(),
  foreign key (document_id, org_id) references public.tp_documents(id, org_id)
);

create table if not exists public.tp_access_grants (
  id uuid primary key default gen_random_uuid(),
  owner_org_id uuid not null references public.tp_organizations(id),
  recipient_org_id uuid not null references public.tp_organizations(id),
  document_id uuid not null,
  lot text not null,
  granted_by uuid not null references auth.users(id),
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  foreign key (document_id, owner_org_id) references public.tp_documents(id, org_id),
  check (owner_org_id <> recipient_org_id)
);

create table if not exists public.tp_dpp_versions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  product_id uuid not null,
  version int not null check (version > 0),
  snapshot jsonb not null,
  published_by uuid not null references auth.users(id),
  published_at timestamptz not null default now(),
  unique (product_id, version),
  foreign key (product_id, org_id) references public.tp_products(id, org_id)
);

create table if not exists public.tp_audit_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.tp_organizations(id),
  actor_id uuid references auth.users(id),
  action text not null,
  resource_type text not null,
  resource_id uuid,
  event_payload jsonb not null default '{}'::jsonb,
  recorded_at timestamptz not null default now()
);

-- Every table in public must have RLS, no public blanket read.
alter table public.tp_organizations enable row level security;
alter table public.tp_memberships enable row level security;
alter table public.tp_products enable row level security;
alter table public.tp_requests enable row level security;
alter table public.tp_documents enable row level security;
alter table public.tp_request_checklist enable row level security;
alter table public.tp_qa_reviews enable row level security;
alter table public.tp_access_grants enable row level security;
alter table public.tp_dpp_versions enable row level security;
alter table public.tp_audit_events enable row level security;

-- Memberships provisioned ONLY through a verified owner invite/admin service.
-- Do not grant client write permissions to memberships or the organizations table.
create policy "tp_member_reads_self" on public.tp_memberships
  for select to authenticated
  using (user_id = (select auth.uid()) and active);

create policy "tp_org_read_member" on public.tp_organizations
  for select to authenticated
  using (exists (
    select 1 from public.tp_memberships m
    where m.org_id = id and m.user_id = (select auth.uid()) and m.active
  ));

create policy "tp_product_read_member" on public.tp_products
  for select to authenticated
  using (exists (
    select 1 from public.tp_memberships m
    where m.org_id = org_id and m.user_id = (select auth.uid()) and m.active
  ));

create policy "tp_request_read_owner" on public.tp_requests
  for select to authenticated
  using (exists (
    select 1 from public.tp_memberships m
    where m.org_id = org_id and m.user_id = (select auth.uid()) and m.active
  ));

create policy "tp_document_read_owner_or_granted" on public.tp_documents
  for select to authenticated
  using (
    exists (
      select 1 from public.tp_memberships m
      where m.org_id = org_id and m.user_id = (select auth.uid()) and m.active
    )
    or exists (
      select 1 from public.tp_access_grants g
      join public.tp_memberships m on m.org_id = g.recipient_org_id
      where g.document_id = id and g.owner_org_id = org_id and g.lot = lot
        and g.revoked_at is null and (g.expires_at is null or g.expires_at > now())
        and m.user_id = (select auth.uid()) and m.active
    )
  );

create policy "tp_checklist_read_owner" on public.tp_request_checklist
  for select to authenticated
  using (exists (
    select 1 from public.tp_memberships m
    where m.org_id = org_id and m.user_id = (select auth.uid()) and m.active
  ));

create policy "tp_review_read_owner" on public.tp_qa_reviews
  for select to authenticated
  using (exists (
    select 1 from public.tp_memberships m
    where m.org_id = org_id and m.user_id = (select auth.uid()) and m.active
  ));

create policy "tp_grant_read_sender_or_recipient" on public.tp_access_grants
  for select to authenticated
  using (exists (
    select 1 from public.tp_memberships m
    where m.user_id = (select auth.uid()) and m.active
      and m.org_id in (owner_org_id, recipient_org_id)
  ));

create policy "tp_dpp_read_owner" on public.tp_dpp_versions
  for select to authenticated
  using (exists (
    select 1 from public.tp_memberships m
    where m.org_id = org_id and m.user_id = (select auth.uid()) and m.active
  ));

create policy "tp_audit_read_owner_admin" on public.tp_audit_events
  for select to authenticated
  using (exists (
    select 1 from public.tp_memberships m
    where m.org_id = org_id and m.user_id = (select auth.uid()) and m.active
      and m.role in ('owner', 'admin')
  ));

-- Insert reviews only as current QA of the document owner's org.
create policy "tp_qa_review_insert_by_qa" on public.tp_qa_reviews
  for insert to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and exists (
      select 1 from public.tp_memberships m
      where m.org_id = org_id and m.user_id = (select auth.uid())
        and m.active and m.role in ('qa', 'owner', 'admin')
    )
  );

-- Immutable DPP publish event. No UPDATE/DELETE policy.
create policy "tp_dpp_publish_by_owner_admin" on public.tp_dpp_versions
  for insert to authenticated
  with check (
    published_by = (select auth.uid())
    and exists (
      select 1 from public.tp_memberships m
      where m.org_id = org_id and m.user_id = (select auth.uid())
        and m.active and m.role in ('owner', 'admin')
    )
  );

-- Permissions for Data API are explicit and narrow. Additional insert/update
-- paths for products/requests/documents must be implemented after security tests.
revoke all on public.tp_organizations, public.tp_memberships, public.tp_products,
  public.tp_requests, public.tp_documents, public.tp_request_checklist,
  public.tp_qa_reviews, public.tp_access_grants, public.tp_dpp_versions,
  public.tp_audit_events from anon, authenticated;
grant select on public.tp_organizations, public.tp_memberships, public.tp_products,
  public.tp_requests, public.tp_documents, public.tp_request_checklist,
  public.tp_qa_reviews, public.tp_access_grants, public.tp_dpp_versions,
  public.tp_audit_events to authenticated;
grant insert on public.tp_qa_reviews, public.tp_dpp_versions to authenticated;

-- No anon SELECT to DPP versions. Public DPP requires a separate reviewed
-- endpoint returning sanitized published snapshots by unguessable token.
-- No bucket is created here; Storage RLS and upload authorization need a
-- separate reviewed migration before accepting real documents.

commit;
