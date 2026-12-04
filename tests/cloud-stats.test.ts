import { expect, test } from "bun:test";
import { computeStats, type MyOrg } from "../src/lib/tracepass/cloud-orgs";

const orgs: MyOrg[] = [
  { id: "sme-1", name: "Xưởng A", kind: "sme", role: "admin" },
  { id: "supplier-1", name: "Vải B", kind: "supplier", role: "member" },
];

test("workspace totals never include organizations without membership", () => {
  const result = computeStats(orgs, {
    inquiries: [
      { id: "i-1", sme_org_id: "sme-1", accepted_request_id: null },
      { id: "i-2", sme_org_id: "other-sme", accepted_request_id: null },
      { id: "i-3", sme_org_id: "sme-1", accepted_request_id: "r-1" },
    ],
    requests: [
      { id: "r-1", owner_org_id: "sme-1", supplier_org_id: "supplier-1" },
      { id: "r-2", owner_org_id: "other-sme", supplier_org_id: "other-supplier" },
    ],
    docs: [
      { id: "doc-1", request_id: "r-1", supplier_org_id: "supplier-1", allow_sme_review: true },
      { id: "doc-2", request_id: "r-2", supplier_org_id: "other-supplier", allow_sme_review: true },
    ],
    reviews: [],
    pubs: [
      { request_id: "r-1", revoked_at: null },
      { request_id: "r-2", revoked_at: null },
    ],
  });
  expect(result.sme).toEqual({
    openInquiries: 1, activeRequests: 1, awaitingQa: 1, activeDpp: 1,
  });
  expect(result.supplier).toEqual({
    assigned: 1, missingEvidence: 0, uploaded: 1, sharedWithSme: 1,
  });
});

test("QA-reviewed, revoked, and missing evidence change only relevant counters", () => {
  const result = computeStats(orgs, {
    inquiries: [],
    requests: [
      { id: "r-1", owner_org_id: "sme-1", supplier_org_id: "supplier-1" },
      { id: "r-3", owner_org_id: "sme-1", supplier_org_id: "supplier-1" },
    ],
    docs: [{ id: "doc-1", request_id: "r-1", supplier_org_id: "supplier-1", allow_sme_review: true }],
    reviews: [{ document_id: "doc-1" }],
    pubs: [{ request_id: "r-1", revoked_at: "2026-12-04T00:00:00Z" }],
  });
  expect(result.sme.awaitingQa).toBe(0);
  expect(result.sme.activeDpp).toBe(0);
  expect(result.supplier.assigned).toBe(2);
  expect(result.supplier.missingEvidence).toBe(1);
});
