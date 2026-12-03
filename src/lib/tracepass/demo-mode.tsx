import { useSyncExternalStore, type ReactNode } from "react";

const FLAG = "tracepass.demo.active.v1";
export const DEMO_WORKSPACE_KEY = "tracepass.demo.workspace.v1";
const LOCAL_EVENT = "tracepass-demo-mode-changed";

export function demoEnabledInBrowser(): boolean {
  if (typeof window === "undefined") return false;
  try {
    // Native link navigation before hydration must enter the sample workspace too.
    // The URL is an explicit user-selected demo intent, never a security role.
    if (new URLSearchParams(window.location.search).get("demo") === "1") {
      window.sessionStorage.setItem(FLAG, "1");
      return true;
    }
    return window.sessionStorage.getItem(FLAG) === "1";
  } catch { return new URLSearchParams(window.location.search).get("demo") === "1"; }
}

function subscribe(callback: () => void) {
  window.addEventListener(LOCAL_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(LOCAL_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** SSR-safe: always hydrate the actual app before enabling browser-local demo. */
export function useDemoMode(): boolean {
  return useSyncExternalStore(subscribe, demoEnabledInBrowser, () => false);
}

/** This grants no authentication or server rights. All demo writes stay in a separate browser-local key. */
export function enterDemo(destination = "/tong-quan") {
  if (typeof window === "undefined") return;
  try { window.sessionStorage.setItem(FLAG, "1"); } catch { /* no writable session */ }
  window.dispatchEvent(new Event(LOCAL_EVENT));
  window.location.assign(destination);
}

export function exitDemo(destination = "/") {
  if (typeof window === "undefined") return;
  try { window.sessionStorage.removeItem(FLAG); } catch { /* no session */ }
  window.dispatchEvent(new Event(LOCAL_EVENT));
  window.location.assign(destination);
}

export function resetDemoWorkspace() {
  if (typeof window === "undefined") return;
  try { window.localStorage.removeItem(DEMO_WORKSPACE_KEY); } catch { /* read only preview */ }
  window.location.reload();
}

export function DemoEntryLink({ children, className, destination = "/tong-quan" }: {
  children: ReactNode; className?: string; destination?: string;
}) {
  return <a href={destination + (destination.includes("?") ? "&" : "?") + "demo=1"} className={className} data-demo-entry="true"
    onClick={(event) => { event.preventDefault(); enterDemo(destination); }}>{children}</a>;
}
