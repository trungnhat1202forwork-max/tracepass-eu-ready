import { cn } from "@/lib/utils";
import type { EvidenceStatus, RequestStatus } from "@/lib/tracepass/workspace";

const tones = {
  ok: "border-emerald/25 bg-emerald-soft text-emerald",
  warn: "border-amber/30 bg-amber-soft text-amber",
  info: "border-info/25 bg-info-soft text-info",
  bad: "border-destructive/25 bg-danger-soft text-destructive",
  muted: "border-border bg-muted text-muted-foreground",
} as const;

export function Pill({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-medium whitespace-nowrap", tones[tone])}>
      {children}
    </span>
  );
}

export function EvidencePill({ status }: { status: EvidenceStatus }) {
  const tone = status === "Chưa có bằng chứng" || status === "Không đạt tiêu chí của buyer" ? "bad" : status === "Cần xem lại" ? "warn" : "ok";
  return <Pill tone={tone}>{status}</Pill>;
}

export function RequestPill({ status, overdue }: { status: RequestStatus; overdue?: boolean }) {
  const tone = status === "Đã xuất phản hồi" ? "ok" : status === "Đã xác nhận" ? "info" : status === "Chờ xác nhận" ? "warn" : "muted";
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <Pill tone={tone}>{status}</Pill>
      {overdue ? <Pill tone="bad">Quá hạn</Pill> : null}
    </span>
  );
}

export function DemoTag() {
  return <Pill tone="muted">Dữ liệu minh họa</Pill>;
}

export function fmtDateTime(s: string) {
  if (!s) return "—";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}
