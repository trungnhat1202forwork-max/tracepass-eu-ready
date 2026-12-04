# TRACEPASS — AI presentation and evidence integrity acceptance

Source: customer screenshots from 04 December 2026, PO-45812 / LOT-2611-A.

## Fixed
1. AI chat in both demo and real Cloud workspace renders Markdown as safe structured text (real tables, headings, bold, bullet and ordered lists, inline code); no HTML injection, no raw pipe delimiters. Long tables scroll horizontally on mobile.
2. No new UI framework dependencies; uses React text nodes only; original layout and logo unchanged.
3. AI context exposes checklist document saved/not saved, ISO report record ID, PDF saved/not saved, QA verified/unverified, and owner sharing permission separately.
4. Server prompt forbids saying PDF is saved merely because there is an ISO report identifier or an item has status "Đã nhận".
5. Supplier provides requested original evidence for SME/QA to check; Supplier cannot be required to provide a report already approved by SME QA if QA has not performed that step.
6. Action priority must follow prerequisites and the actual Buyer deadline; it cannot label every item "Cao" without evidence.
7. Test `tests/ai-message-renderer.test.ts` checks realistic four-column markdown, lists and safe literal HTML.

## Acceptance
- Open https://tracepass-eu-ready.pages.dev/tro-ly-ai?demo=1
- Ask: "Đối với PO-45812, LOT-2611-A, tôi cần thực hiện việc gì tiếp theo? Hãy xác định người phụ trách, chứng từ còn thiếu và mức độ ưu tiên."
- Expected: any four-column Markdown table is rendered as a styled table, not literal pipes.
- Ask: "Báo cáo ISO 105-C06 đã có bản PDF và được QA duyệt chưa?" 
- Expected: clear distinction between report metadata, actual PDF storage and QA verification, with linked metadata sources.
- No claims of real PDF reading in browser demo. AI model output must still be reviewed by users.
- E2E test tenant permissions and commercial billing remain separate from these improvements.

## Deployment safety
Release branch: `release/tracepass-ai-evidence-markdown-dec04`; Worker production: `deploy/cloudflare-free-tracepass-dec04`; Pages gateway stays `deploy/cloudflare-pages-shortlink-dec04`.
Only fast-forward production Worker after GitHub CI is green. If Workers deployment fails, inspect Deploying logs; do not claim final success from GitHub CI alone.

## Production release trigger

Source code was validated by GitHub Actions run 47279134716 (passed), including Bun unit tests, TypeScript, Wrangler dry-run, SSR smoke and browser E2E. This documentation-only commit explicitly triggers the Cloudflare production branch webhook after fast-forward promotion. It does not alter runtime behavior.
