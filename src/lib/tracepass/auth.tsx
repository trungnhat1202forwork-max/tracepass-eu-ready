import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: (scope?: "local" | "global") => Promise<void>;
};
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    void supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .catch((error: unknown) => {
        // An unavailable auth service or blocked iframe storage must not prevent
        // unauthenticated visitors from viewing the TRACEPASS homepage.
        console.warn("TRACEPASS: không đọc được phiên đăng nhập", error);
        setSession(null);
      })
      .finally(() => setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      // Normal sign-out only terminates this device; the deliberate
      // all-devices option revokes other refresh sessions on the server.
      signOut: async (scope: "local" | "global" = "local") => {
        const { error } = await supabase.auth.signOut({ scope });
        if (error) throw error;
        setSession(null);
      },
    }),
    [session, loading],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
