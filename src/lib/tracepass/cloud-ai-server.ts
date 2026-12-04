/**
 * Server-only TRACEPASS Cloud identity + RLS-scoped data access.
 * NEVER import this module into a browser component.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type AiOrgSettings = {
  org_id: string;
  enabled: boolean;
  allow_document_text: boolean;
  plan_code: "trial" | "starter" | "professional" | "premium";
  plan_status: "trial" | "active" | "suspended";
};
export type CloudActor = {
  userId: string;
  role: "owner" | "admin" | "qa" | "member";
  orgId: string;
  requestId: string;
  client: SupabaseClient;
};
export class CloudAiError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}
const uuidPattern = /^[a-f\d]{8}-[a-f\d]{4}-[1-8][a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && uuidPattern.test(value);
}

/** Environment is read only on the server. Do not accept a URL from a request. */
function cloudConfig() {
  const url = (process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"] ||
    import.meta.env["VITE_SUPABASE_URL"] || "").trim();
  const key = (process.env["SUPABASE_PUBLISHABLE_KEY"] ||
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || "").trim();
  if (!url.startsWith("https://") || !key || key.includes("unconfigured")) {
    throw new CloudAiError(503,"TRACEPASS Cloud chưa có cấu hình truy cập trên máy chủ.");
  }
  const host = new URL(url).hostname;
  // Lovable may expose a regional Supabase API domain or an internal proxy.
  // The expected Cloud project is verified again using tp_cloud_ping below.
  if (!(host.endsWith(".supabase.co") || host.endsWith(".lovable.cloud") ||
        host.endsWith(".lovable.app"))) {
    throw new CloudAiError(503,"Máy chủ AI không có địa chỉ Cloud được cho phép.");
  }
  return { url, key };
}

export function getBearerToken(request: Request) {
  const header = request.headers.get("Authorization") ?? "";
  const match = /^Bearer ([A-Za-z0-9_.~-]{30,6000})$/.exec(header);
  if (!match) throw new CloudAiError(401, "Cần đăng nhập TRACEPASS Cloud trước khi dùng AI doanh nghiệp.");
  return match[1]!;
}

export async function requireCloudAiActor(request: Request, orgId: unknown, requestId: unknown): Promise<CloudActor> {
  if (!isUuid(orgId) || !isUuid(requestId)) {
    throw new CloudAiError(400, "Mã tổ chức hoặc yêu cầu không hợp lệ.");
  }
  const bearer = getBearerToken(request);
  const {url,key} = cloudConfig();
  // New client for every request: never share sessions or auth headers across tenants.
  const client = createClient(url,key,{
    global:{headers:{Authorization:"Bearer " + bearer}},
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  });
  const { data: identity, error: authError } = await client.auth.getUser(bearer);
  if(authError || !identity.user?.id) {
    throw new CloudAiError(401,"Phiên đăng nhập không còn hợp lệ.");
  }
  const {data: ping,error:pingError}=await client.rpc("tp_cloud_ping");
  if(pingError || ping!=="TRACEPASS_CLOUD_V1") {
    throw new CloudAiError(503,"Đường kết nối Cloud chưa được xác minh.");
  }
  const {data:securityVersion,error:securityError}=await client.rpc("tp_cloud_security_version");
  if(securityError || securityVersion!=="TRACEPASS_CLOUD_V2_RLS"){
    throw new CloudAiError(503,"Máy chủ Cloud chưa áp dụng bản vá phân quyền V2.");
  }
  const [
    memberResponse,orgResponse,requestResponse
  ]=await Promise.all([
    client.from("tp_members").select("role").eq("org_id",orgId).eq("user_id",identity.user.id).maybeSingle(),
    client.from("tp_orgs").select("kind").eq("id",orgId).maybeSingle(),
    client.from("tp_requests").select("id").eq("id",requestId).eq("owner_org_id",orgId).maybeSingle(),
  ]);
  if(memberResponse.error || orgResponse.error || requestResponse.error) {
    throw new CloudAiError(503,"Không thể xác minh quyền truy cập dữ liệu Cloud.");
  }
  if(!memberResponse.data || orgResponse.data?.kind!=="sme" || !requestResponse.data) {
    throw new CloudAiError(403,"Tài khoản không có quyền xem yêu cầu thuộc doanh nghiệp này.");
  }
  const role=memberResponse.data.role;
  if(role!=="owner"&&role!=="admin"&&role!=="qa"&&role!=="member") {
    throw new CloudAiError(403,"Vai trò thành viên không được hỗ trợ.");
  }
  return {userId:identity.user.id,role,orgId,requestId,client};
}

export async function getCloudAiSettings(actor:CloudActor):Promise<AiOrgSettings | null> {
  const {data,error}=await actor.client.from("tp_ai_settings")
    .select("org_id,enabled,allow_document_text,plan_code,plan_status")
    .eq("org_id",actor.orgId).maybeSingle();
  if(error) {
    // Schema not yet provisioned is a hard failure, not permission to use AI.
    throw new CloudAiError(503,"Chức năng AI doanh nghiệp chưa được kích hoạt trong database TRACEPASS Cloud.");
  }
  return (data as AiOrgSettings|null)??null;
}

export function assertCloudAiEnabled(settings:AiOrgSettings|null) {
  if(!settings?.enabled || settings.plan_status==="suspended") {
    throw new CloudAiError(403,"Doanh nghiệp chưa đồng ý sử dụng AI hoặc quyền truy cập đã bị tạm dừng.");
  }
  if(settings.plan_code!=="trial" && settings.plan_status!=="active") {
    throw new CloudAiError(403,"Gói AI chưa được kích hoạt theo hợp đồng.");
  }
}

export function safeCloudError(error:unknown) {
  if(error instanceof CloudAiError)return {status:error.status,message:error.message};
  // Never echo raw Postgres, provider or auth errors to the browser.
  return {status:502,message:"TRACEPASS Cloud chưa xử lý được thao tác. Vui lòng thử lại hoặc liên hệ quản trị."};
}
