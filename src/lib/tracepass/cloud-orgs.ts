import { useEffect, useState } from "react";
import { checkTracepassCloud, cloudConfigured, supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/tracepass/auth";

export type OrgKind = "sme" | "supplier" | "buyer";
export type MemberRole = "owner" | "admin" | "qa" | "member";
export type MyOrg = { id: string; name: string; kind: OrgKind; role: MemberRole };

export type SmeStats = {
  openInquiries: number;
  activeRequests: number;
  awaitingQa: number;
  activeDpp: number;
};
export type SupplierStats = {
  assigned: number;
  missingEvidence: number;
  uploaded: number;
  sharedWithSme: number;
};

export type CloudWorkspace =
  | { status: "checking" }
  | { status: "offline"; message: string }
  | { status: "signed-out" }
  | { status: "error"; message: string }
  | { status: "ready"; orgs: MyOrg[]; sme: SmeStats; supplier: SupplierStats };

type Row = Record<string, unknown>;
const list = (r: { data: unknown; error: { message: string } | null }): Row[] => {
  if (r.error) throw new Error(r.error.message);
  return Array.isArray(r.data) ? (r.data as Row[]) : [];
};

/** Pure aggregation so the counting rules stay testable and role-scoped. */
export function computeStats(
  orgs: MyOrg[],
  data: { inquiries: Row[]; requests: Row[]; docs: Row[]; reviews: Row[]; pubs: Row[] },
): { sme: SmeStats; supplier: SupplierStats } {
  const smeIds = new Set(orgs.filter((o) => o.kind === "sme").map((o) => o.id));
  const supIds = new Set(orgs.filter((o) => o.kind === "supplier").map((o) => o.id));
  const reviewed = new Set(data.reviews.map((r) => String(r["document_id"])));
  const smeReqIds = new Set(
    data.requests.filter((r) => smeIds.has(String(r["owner_org_id"]))).map((r) => String(r["id"])),
  );
  const supReqs = data.requests.filter((r) => supIds.has(String(r["supplier_org_id"])));
  const supDocs = data.docs.filter((d) => supIds.has(String(d["supplier_org_id"])));
  const reqWithDocs = new Set(supDocs.map((d) => String(d["request_id"])));
  return {
    sme: {
      openInquiries: data.inquiries.filter(
        (i) => smeIds.has(String(i["sme_org_id"])) && !i["accepted_request_id"],
      ).length,
      activeRequests: smeReqIds.size,
      awaitingQa: data.docs.filter(
        (d) => smeReqIds.has(String(d["request_id"])) && d["allow_sme_review"] === true && !reviewed.has(String(d["id"])),
      ).length,
      activeDpp: data.pubs.filter((p) => smeReqIds.has(String(p["request_id"])) && !p["revoked_at"]).length,
    },
    supplier: {
      assigned: supReqs.length,
      missingEvidence: supReqs.filter((r) => !reqWithDocs.has(String(r["id"]))).length,
      uploaded: supDocs.length,
      sharedWithSme: supDocs.filter((d) => d["allow_sme_review"] === true).length,
    },
  };
}

/** Reads only what RLS lets the signed-in user see; membership comes from tp_members. */
export function useCloudWorkspace(): CloudWorkspace {
  const { user, loading } = useAuth();
  const [state, setState] = useState<CloudWorkspace>({ status: "checking" });
  useEffect(() => {
    if (loading) return;
    if (!cloudConfigured) {
      setState({ status: "offline", message: "Chưa cấu hình kết nối TRACEPASS Cloud. Dữ liệu minh họa chỉ có thể truy cập khi chủ động mở chế độ trải nghiệm." });
      return;
    }
    // Unauthenticated visitors should see onboarding immediately. Never block
    // the sign-in prompt behind an unavailable/slow Cloud health check.
    if (!user) {
      setState({ status: "signed-out" });
      return;
    }
    let live = true;
    setState({ status: "checking" });
    void (async () => {
      const cloud = await checkTracepassCloud();
      if (!live) return;
      if (!cloud.ok) return setState({ status: "offline", message: cloud.message });
      try {
        const [m, o, i, r, d, q, p] = await Promise.all([
          supabase.from("tp_members").select("org_id,role").eq("user_id", user.id),
          supabase.from("tp_orgs").select("id,name,kind"),
          supabase.from("tp_buyer_inquiries").select("id,sme_org_id,accepted_request_id"),
          supabase.from("tp_requests").select("id,owner_org_id,supplier_org_id"),
          supabase.from("tp_documents").select("id,request_id,supplier_org_id,allow_sme_review"),
          supabase.from("tp_qa_reviews").select("document_id"),
          supabase.from("tp_dpp_publications").select("request_id,revoked_at"),
        ]);
        const roles = new Map(list(m).map((x) => [String(x["org_id"]), String(x["role"]) as MemberRole]));
        const orgs: MyOrg[] = list(o)
          .filter((x) => roles.has(String(x["id"])))
          .map((x) => ({
            id: String(x["id"]),
            name: String(x["name"]),
            kind: String(x["kind"]) as OrgKind,
            role: roles.get(String(x["id"])) ?? "member",
          }));
        const stats = computeStats(orgs, {
          inquiries: list(i), requests: list(r), docs: list(d), reviews: list(q), pubs: list(p),
        });
        if (live) setState({ status: "ready", orgs, ...stats });
      } catch (e) {
        if (live) setState({ status: "error", message: e instanceof Error ? e.message : "Không tải được dữ liệu." });
      }
    })();
    return () => { live = false; };
  }, [user, loading]);
  return state;
}

export const roleLabel: Record<MemberRole, string> = {
  owner: "Chủ sở hữu", admin: "Quản trị", qa: "QA", member: "Thành viên",
};
export const kindLabel: Record<OrgKind, string> = {
  sme: "Doanh nghiệp SME", supplier: "Nhà cung cấp", buyer: "Buyer",
};
