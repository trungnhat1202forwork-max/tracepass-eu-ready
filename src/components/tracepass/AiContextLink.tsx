import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import type { AiFocus } from "@/lib/tracepass/ai-context";

/** A contextual jump; never sends file bytes or updates the source record. */
export function AiContextLink({
  focus, referenceId = "", label = "Hỏi AI về hồ sơ này", className = "",
}: {
  focus: AiFocus;
  referenceId?: string;
  label?: string;
  className?: string;
}) {
  return <Link to="/tro-ly-ai" search={{ focus, ref: referenceId }}
    className={"inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm font-bold text-violet-800 transition hover:border-violet-300 hover:bg-violet-100 " + className}>
    <Sparkles size={16} aria-hidden="true"/> {label}
  </Link>;
}
