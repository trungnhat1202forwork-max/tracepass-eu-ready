import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type WorkspaceRole = "sme" | "supplier";

type RoleContextValue = {
  role: WorkspaceRole;
  setRole: (role: WorkspaceRole) => void;
  organizationName: string;
};

const RoleContext = createContext<RoleContextValue | null>(null);
const KEY = "tracepass-workspace-role";

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<WorkspaceRole>("sme");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved === "supplier" || saved === "sme") setRoleState(saved);
    } catch {
      // Lovable embeds the preview in an iframe where third-party storage can
      // be blocked. Keep the default SME role instead of crashing the app.
    }
  }, []);

  const setRole = (next: WorkspaceRole) => {
    setRoleState(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Role remains usable during this session if persistence is blocked.
    }
  };

  const value = useMemo(
    () => ({
      role,
      setRole,
      organizationName: role === "sme" ? "Vision Textile JSC" : "GreenWeave Spinning Mill",
    }),
    [role],
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useWorkspaceRole() {
  const value = useContext(RoleContext);
  if (!value) throw new Error("useWorkspaceRole must be used inside RoleProvider");
  return value;
}
