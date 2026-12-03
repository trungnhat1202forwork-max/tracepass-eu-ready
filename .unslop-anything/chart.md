# TRACEPASS · Unslop design chart

Stack: React 19 + TanStack Start/Router, TypeScript, Tailwind CSS 4, shadcn/ui; Lovable Preview/hosting, Supabase Cloud.
Platforms: responsive web (desktop, tablet, phone); marketing homepage and authenticated SaaS workspace.
Visits: on

## Top tasks
1. New textile SME or supplier understands TRACEPASS, signs in via `/dang-nhap`, and reaches the real online workspace at `/hop-tac`.
2. Buyer submits a PO/LOT traceability request; SME coordinates supplier evidence and QA review in `/hop-tac`.
3. SME prepares and publishes permitted DPP data; buyer opens the revocable QR-linked public snapshot.

## Users and context
Textile exporters/SMEs, suppliers and international buyers, primarily working with documents and deadlines on desktop, checking details on phones.
Product nouns: PO, LOT, buyer request, supplier, lab report, ISO 105-C06, QA, DPP, QR, permission.

## Brand
- Color: TRACEPASS dark navy, white and leaf green. New homepage roles are scoped in `src/styles.css`; existing workspace colors stay intact.
- Type: preserve existing Plus Jakarta Sans and logo image `/tracepass-mark.png`.
- Keep: **original logo** exactly (no AI redraw or distortion); slogan “To local – Go global”; continuity of two equal business subsystems.
- UI reference: two earlier TRACEPASS solution visuals showing navy/white/green layout, laptop & phone dossier view, supplier-evidence-to-DPP workflow.
- Style: product-first, evidence-led B2B SaaS, not presentation/AI-generated template.

## Accepted
- The original TRACEPASS navy/green identity remains even if heuristic rules consider accent hues decorative.
- 03/12/2026 user explicitly requested the **softness and gentle motion of the original homepage**: navy–teal–leaf gradient, slow product-device levitation, subtle data-flow path and one-time scroll reveals are approved as brand character. No exaggerated parallax, flashing status dots or layout-shifting motion. Always honor `prefers-reduced-motion: reduce`.
- 03/12/2026 motion reference: https://greancompass.vercel.app/ ("GreenBeauty Compass"). Visually inspected live: deep green gradient rounded hero; four translucent feature cards surrounding a light central hub, animated dotted connectors and breathing dots, very slight floating movement; polished sticky navigation and lightweight scroll entrances. Translate to TRACEPASS navy–teal–leaf palette and truthful Buyer–Supplier–QA–DPP information. Do not copy their logo, marketing claims, code, colors verbatim or niche-specific content.
- Marketing product illustration is intentionally an illustration; no invented KPIs, customer counts, certification claims or live-data badges.

## Off limits
- Existing authenticated routes, Supabase Auth/RLS and database, product/business logic, and backend migrations.
- No changes to live production Publish without explicit separate decision.
- Do not advertise ISO 105-C06 test methods as ISO certification or claim EU/ESPR conformity without evidence.
- Current three recurring SaaS tiers: Starter 1.45, Professional 2.99, Premium 4.59 million VND/month; no setup fee, overage, or standalone expert fees.
