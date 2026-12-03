import { createClient } from "@supabase/supabase-js";

/**
 * Prototype demo-only client.
 * Dự án demo dùng Supabase project external do người dùng cung cấp.
 * Publishable key được phép để ở client. KHÔNG lưu dữ liệu nhạy cảm thật ở đây.
 */
// Lovable preview can inject optional VITE_* variables as empty strings.
// Nullish coalescing (??) does not handle "", causing createClient("", "") to
// throw during module evaluation and break SSR for every route.
const configuredUrl = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim();
const configuredKey = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined)?.trim();

const SUPABASE_URL = configuredUrl || "https://xrdqezvcgarzafxosksr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = configuredKey || "sb_publishable_HNkhUcCBOCtQt7LMil9CYw_0FQyniDd";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
