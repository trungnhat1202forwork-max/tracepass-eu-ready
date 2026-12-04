# TRACEPASS Final Candidate — 04/12/2026

## Canonical site and deployed infrastructure
- User-facing: https://tracepass-eu-ready.pages.dev/
- Pages project `tracepass-eu-ready` on branch `deploy/cloudflare-pages-shortlink-dec04`: minimal gateway/service binding `TRACEPASS_WORKER`.
- Worker project `tracepass-eu-ready` on branch `deploy/cloudflare-free-tracepass-dec04`: real TanStack SSR/API + static assets.
- This release branch: `release/tracepass-final-ai-workers-dec04`. Never switch the Pages project to the Worker branch.

## What was fixed in source
- Cloudflare Workers AI binding `AI` declared in Workers' `wrangler.jsonc`.
- Vietnamese-native `@cf/aisingapore/gemma-sea-lion-v4-27b-it` used for *real* generated answers via `cloudflare:workers` binding. No Lovable credits/key required when Cloudflare Workers AI is available. Optional existing Lovable Gateway key only when no Cloudflare AI binding is present.
- `/api/tracepass-ai` now reports `provider`, `model`, `available` and only returns generative responses from a real model.
- `/api/tracepass-ai-live` uses the same provider but **only after** user JWT, Cloud V2 security marker, organization membership, SME request authorization, opt-in AI consent and atomic tenant quota.
- Cloudflare has a daily **free** AI allowance; no promise of free/unlimited usage. Quota/provider failures are errors, not invented answers.
- Question-intent formatting: actual emails for email requests, criterion comparisons for ISO, blockers for missing evidence, deadlines, next action, DPP.
- Deterministic guidance is explicitly labelled `KHÔNG PHẢI AI TẠO SINH`, classifies the actual question first, and declines unrelated topics instead of returning the same canned checklist.
- Explicit missing reference `?ref=...` no longer silently chooses the first available PO/LOT. UI blocks sending and asks user to open a valid dossier.
- AI model errors are shown, with question retained for retry. No canned substitute when model was expected; prior chat cache bumped to `v3`.
- Existing visual brand, logo, website homepage, 6-step workflow, SME/Supplier/Buyer portals, QA and DPP remain unchanged.

## Verified database state — production TRACEPASS Cloud
Lovable project: `2292569a-97a5-4139-bb71-67625e071e18`.
- `tp_cloud_ping()` = `TRACEPASS_CLOUD_V1`.
- `tp_cloud_security_version()` = `TRACEPASS_CLOUD_V2_RLS`.
- Migration `database/2026-12-04_tracepass_ai_commercial.sql` applied via Lovable database connection.
- The three tables `tp_ai_settings`, `tp_ai_usage`, `tp_ai_drafts` all exist and have RLS enabled.
- Three AI RPCs exist: `tp_ai_set_consent`, `tp_ai_reserve`, `tp_ai_review_draft`.
- Anonymous clients cannot read `tp_ai_settings` or execute `tp_ai_reserve`. Authenticated user has SELECT but not direct UPDATE to AI settings; explicit RPC applies checks.
- One confirmed existing Auth user and zero real organizations at time of audit; creating real tenant data must be performed through a signed-in user's own workspace, never inserted on behalf of a user.
- Because there is no real organization/workspace data yet, **cross-account end-to-end auth/RLS with multiple users remains unverified**.

## Manual acceptance steps (never use passwords in chat)
1. On deployed site `/tro-ly-ai?demo=1`, verify provider status says **Cloudflare Workers AI** if AI binding is truly active; if only rules, visit the Worker settings/bindings and Cloudflare Workers AI usage/dashboard.
2. Ask *"Soạn email cho Supplier yêu cầu bổ sung báo cáo ISO đúng LOT trước hạn Buyer"*. Check response has a coherent email, cites source IDs only when actually used, and does NOT claim QA done.
3. Ask *"Kết quả ISO so với ngưỡng Buyer thế nào?"* and *"DPP được công bố chưa?"*. Answers should match current PO/LOT and correctly qualify any missing evidence.
4. Ask unknown question in Rules mode: transparent refusal/clarification, not off-topic boilerplate.
5. Open `/dang-nhap` and verify Cloud V2 ready; sign-in / sign-up / password recovery with your own confirmed email only.
6. Under real multi-tenant identities, create SME, Supplier, Buyer, invite user, Buyer request → SME assignment → Supplier private upload → explicit document sharing → QA verifies source → DPP public/revoke; independently verify forbidden users cannot view private evidence.
7. Verify mobile nav at 390px width and all legacy deep-links.

## Not yet a full paid SaaS
- No subscription billing gateway, invoicing, trial expiry/dunning, commercial SLAs or automated backups/DR testing.
- OCR not implemented for image-based PDFs; AI document analysis supports text PDF with 4 MB / 12-page cap and explicit consent. It must never assert a scanned PDF was read.
- EU ESPR DPP remains a prototype, not certification or registration.
- Cloudflare Workers AI Free allocation is usage-capped; model availability and dashboard billing control must be verified under user's Cloudflare account before claiming generative AI live.
