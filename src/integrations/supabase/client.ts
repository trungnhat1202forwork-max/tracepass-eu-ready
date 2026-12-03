import { createClient } from "@supabase/supabase-js";

/**
 * TRACEPASS Cloud is a separate Supabase-backed Lovable database.
 * NEVER fall back to the historic external sample Supabase project.
 * Lovable injects public URL/key when its Cloud backend is connected.
 * A public publishable key is safe for frontend; service_role is never used here.
 */
const configuredUrl = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim();
const configuredKey = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined)?.trim();

export const cloudConfigured = Boolean(
  configuredUrl?.startsWith("https://") && configuredKey?.length,
);

export const supabase = createClient(
  cloudConfigured ? configuredUrl! : "https://tracepass-cloud-unconfigured.invalid",
  cloudConfigured ? configuredKey! : "sb_publishable_unconfigured",
  {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  },
);

/** Prevent credentials, documents and invitations from being sent to a stale project. */
export async function checkTracepassCloud(): Promise<{ ok: boolean; message: string }> {
  if (!cloudConfigured) {
    return {
      ok: false,
      message: "Lovable Cloud đã bật nhưng chưa cấp VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY cho Preview.",
    };
  }
  try {
    const { data, error } = await supabase.rpc("tp_cloud_ping");
    if (error || data !== "TRACEPASS_CLOUD_V1") {
      return {
        ok: false,
        message: "Endpoint Supabase chưa trỏ tới database TRACEPASS Cloud riêng. Không đăng nhập hoặc tải hồ sơ để tránh gửi nhầm dữ liệu.",
      };
    }
    return { ok: true, message: "Đã xác nhận kết nối Supabase TRACEPASS Cloud." };
  } catch {
    return { ok: false, message: "Không kết nối được tới Supabase TRACEPASS Cloud." };
  }
}
