import type { ReactNode } from "react";
import { HardDrive, Loader2, AlertTriangle } from "lucide-react";
import { useWorkspace, resetWorkspace, type Workspace } from "@/lib/tracepass/workspace";
import { Button } from "@/components/ui/button";

export function LocalStorageNote() {
  return (
    <p className="mb-5 flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-[13.5px] text-muted-foreground">
      <HardDrive className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        Dữ liệu ở phân hệ này đang <strong className="text-foreground">lưu trên thiết bị này</strong> (trình
        duyệt hiện tại), chưa đồng bộ cho nhiều tài khoản doanh nghiệp. Bước nâng cấp: chuyển sang bảng
        backend có phân quyền khi được cấp quyền ghi.
      </span>
    </p>
  );
}

export function WorkspaceGate({ children }: { children: (ws: Workspace) => ReactNode }) {
  const state = useWorkspace();
  if (state.status === "loading")
    return (
      <div role="status" className="flex items-center gap-2 py-16 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Đang tải dữ liệu…
      </div>
    );
  if (state.status === "error")
    return (
      <div role="alert" className="surface-card flex flex-col items-start gap-3 p-6">
        <p className="flex items-center gap-2 font-semibold text-destructive">
          <AlertTriangle className="size-4" aria-hidden /> Không đọc được dữ liệu trên thiết bị
        </p>
        <p className="text-[14px] text-muted-foreground">{state.message}</p>
        <Button variant="outline" onClick={() => resetWorkspace()}>
          Khởi tạo lại dữ liệu
        </Button>
      </div>
    );
  return <>{children(state.ws)}</>;
}

export function QueryErrorNotice({ errors }: { errors: (unknown | null | undefined)[] }) {
  const first = errors.find(Boolean);
  if (!first) return null;
  return (
    <div role="alert" className="mb-5 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[14px] text-destructive">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        Không tải được dữ liệu từ máy chủ — số liệu bên dưới có thể không đầy đủ, không phải “0 bản ghi”.{" "}
        {first instanceof Error ? `(${first.message})` : null}
      </span>
    </div>
  );
}
