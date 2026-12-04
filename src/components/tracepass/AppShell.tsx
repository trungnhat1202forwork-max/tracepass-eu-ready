import { toast } from "sonner";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Building2,
  ClipboardList,
  FileText,
  Home,
  LayoutDashboard,
  Menu,
  Package,
  QrCode,
  Settings,
  ShieldCheck,
  Network,
  Database,
  Gauge,
  Sparkles,
  Users,
  Workflow,
  ChevronsUpDown,
  Cloud,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/lib/tracepass/i18n";
import { Brandmark } from "./Brandmark";
import { useWorkspaceRole } from "@/lib/tracepass/role";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/tracepass/auth";
import { exitDemo, resetDemoWorkspace, useDemoMode } from "@/lib/tracepass/demo-mode";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

function useNav() {
  const t = useTranslations();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { role } = useWorkspaceRole();
  const isLiveAssistant=useRouterState({select:(s)=>s.location.pathname==="/tro-ly-ai" &&
    (s.location.search as Record<string,unknown>)["mode"]==="live"});
  const demoMode = useDemoMode() && !isLiveAssistant;
  // Demo navigation is distinct from real Cloud membership and uses browser-local records only.
  if (demoMode) {
    // One stable information architecture on every demo page. View selection
    // does not implicitly reorder the menu or switch the organization's role.
    return [
      {to:"/quy-trinh",label:"Quy trình chính · 6 bước",icon:Workflow},
      {to:"/tong-quan",label:"Doanh nghiệp SME",icon:Building2},
      {to:"/cong-nha-cung-cap",label:"Nhà cung cấp Supplier",icon:Network},
      {to:"/cong-khach-hang",label:"Khách hàng Buyer",icon:Users},
      {to:"/tro-ly-ai",label:"Trợ lý AI doanh nghiệp",icon:Sparkles},
      {to:"/yeu-cau",label:"01 · Yêu cầu truy xuất",icon:ClipboardList},
      {to:"/dpp",label:"02 · Hộ chiếu DPP",icon:QrCode},
      {to:"/ho-so",label:"Hồ sơ và đối chiếu ISO",icon:ShieldCheck},
    ] as const;
  }
  const liveRoute = isLiveAssistant ||
    ["/hop-tac", "/tong-quan", "/cong-nha-cung-cap"].some(path =>
      pathname===path||pathname.startsWith(path+"/"));
  // A single stable information architecture across SME, Supplier and Buyer
  // Cloud perspectives; real organizational permissions remain controlled by RLS.
  if(liveRoute)return [
    {to:"/hop-tac",label:"Cổng cộng tác · Buyer / SME / Supplier",icon:Cloud},
    {to:"/tong-quan",label:"Không gian doanh nghiệp SME",icon:Building2},
    {to:"/cong-nha-cung-cap",label:"Không gian nhà cung cấp",icon:Network},
  ] as const;
  const sme = [
    { to: "/tong-quan", label: t.nav.overview, icon: LayoutDashboard },
    { to: "/tro-ly-ai", label: "Trợ lý AI (demo)", icon: Sparkles },
    { to: "/hop-tac", label: "Workspace trực tuyến", icon: Cloud },
    { to: "/yeu-cau", label: "Yêu cầu truy xuất", icon: ClipboardList },
    { to: "/san-pham", label: t.nav.products, icon: Package },
    { to: "/nha-cung-cap", label: "Nhà cung cấp", icon: Network },
    { to: "/kho-du-lieu", label: "Kho dữ liệu", icon: Database },
    { to: "/ho-so", label: t.nav.profile, icon: FileText },
    { to: "/muc-do-san-sang", label: t.nav.readiness, icon: ShieldCheck },
    { to: "/dpp", label: t.nav.dpp, icon: QrCode },
    { to: "/theo-doi", label: t.nav.tracking, icon: Bell },
    { to: "/cai-dat", label: t.nav.settings, icon: Settings },
  ] as const;
  const supplier = [
    { to: "/hop-tac", label: "Workspace trực tuyến", icon: Cloud },
    { to: "/cong-nha-cung-cap", label: "Tổng quan Supplier", icon: Gauge },
    { to: "/nha-cung-cap", label: "Kết nối đối tác", icon: Network },
    { to: "/kho-du-lieu", label: "Dữ liệu đã chia sẻ", icon: Database },
    { to: "/ho-so", label: "Hồ sơ & chứng nhận", icon: FileText },
    { to: "/muc-do-san-sang", label: "AI kiểm tra dữ liệu", icon: Sparkles },
    { to: "/theo-doi", label: "Yêu cầu & thời hạn", icon: Bell },
    { to: "/cai-dat", label: "Cài đặt", icon: Settings },
  ] as const;
  return role === "sme" ? sme : supplier;
}

export function AppShell({ children }: { children: ReactNode }) {
  // In Lovable's Vite preview, the SSR HTML may be interactive-looking
  // before hydration. Disable menu until handlers actually exist.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isLiveAssistant=useRouterState({select:(s)=>s.location.pathname==="/tro-ly-ai" &&
    (s.location.search as Record<string,unknown>)["mode"]==="live"});
  const demoMode = useDemoMode() && !isLiveAssistant;
  const isOnline = isLiveAssistant || (!demoMode &&
    ["/hop-tac", "/tong-quan", "/cong-nha-cung-cap"].some(
      (path) => pathname===path || pathname.startsWith(path+"/")
    ));
  const t = useTranslations();
  const nav = useNav();
  const { role, setRole, organizationName } = useWorkspaceRole();
  const { user, signOut } = useAuth();
  const [signingOut,setSigningOut]=useState(false);
  const handleSignOut = async (scope:"local"|"global"="local")=>{
    if(signingOut)return;
    if(scope==="global"&&typeof window!=="undefined"&&!window.confirm("Đăng xuất tài khoản TRACEPASS khỏi tất cả thiết bị?"))return;
    setSigningOut(true);
    try{
      await signOut(scope);
      toast.success(scope==="global"?"Đã yêu cầu đăng xuất tất cả thiết bị.":"Đã đăng xuất khỏi thiết bị này.");
      void navigate({to:"/dang-nhap"});
    }catch{
      toast.error("Không thể đăng xuất an toàn. Kiểm tra kết nối rồi thử lại.");
    }finally{setSigningOut(false);}
  };
  const navigate = useNavigate();
  const demoPage = pathname === "/quy-trinh" ? "Quy trình 6 bước"
    : pathname.startsWith("/tro-ly-ai") ? "Trợ lý AI doanh nghiệp"
    : pathname.startsWith("/tong-quan") ? "Doanh nghiệp SME"
    : pathname.startsWith("/cong-nha-cung-cap") ? "Nhà cung cấp Supplier"
    : pathname.startsWith("/cong-khach-hang") ? "Khách hàng Buyer"
    : pathname.startsWith("/dpp") ? "Phân hệ DPP"
    : pathname.startsWith("/yeu-cau") ? "Phân hệ yêu cầu"
    : pathname.startsWith("/ho-so") ? "Kho chứng từ ISO" : "Cổng cộng tác";
  const switchRole = (nextRole: "sme" | "supplier") => {
    setRole(nextRole);
    void navigate({ to: nextRole === "sme" ? "/tong-quan" : "/cong-nha-cung-cap" });
  };

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex items-center gap-2 px-4 pt-6 pb-2">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
            aria-label={t.shell.backHome}
          >
            <Home className="size-3.5" aria-hidden />
            {t.shell.backHome}
          </Link>
        </div>
        <Link to={demoMode ? "/quy-trinh" : isOnline ? "/hop-tac" : "/tong-quan"} className="flex items-center gap-3 px-6 pt-2 pb-6">
          <Brandmark className="size-10" />
          <span className="leading-tight">
            <span className="block text-[17px] font-bold tracking-tight text-sidebar-foreground">
              TRACEPASS
            </span>
            <span className="block text-xs font-medium text-muted-foreground">
              {t.shell.tagline}
            </span>
          </span>
        </Link>

        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3" aria-label="Các phân hệ TRACEPASS">
          {nav.map((item) => {
            const section = demoMode
              ? item.to === "/quy-trinh" ? "Lộ trình thao tác" :
                item.to === "/tong-quan" ? "Xem theo vai trò" :
                item.to === "/yeu-cau" ? "Hai phân hệ nghiệp vụ" : null
              : !isOnline && role === "sme" && item.to === "/yeu-cau" ? "01 · Quản lý & phản hồi truy xuất" :
                !isOnline && role === "sme" && item.to === "/dpp" ? "02 · Tạo & quản lý DPP" : null;
            const active =
              pathname === item.to || (item.to !== "/tong-quan" && pathname.startsWith(item.to));
            return (
              <div key={item.to}>
                {section ? <p className="mt-3 px-3 pb-1 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">{section}</p> : null}
              <Link
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent",
                )}
              >
                <item.icon className="size-[18px]" aria-hidden />
                {item.label}
              </Link>
              </div>
            );
          })}
        </nav>

        <div className={cn("border-t border-sidebar-border p-4", demoMode && "hidden")}>
          {demoMode ? null : isOnline ? <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-[12px] font-bold text-primary">Supabase Cloud · Online</p>
            <p className="mt-1 text-[12px] text-muted-foreground">Mỗi không gian chỉ hiển thị tổ chức và hồ sơ mà tài khoản có quyền truy cập. SME và Supplier không dùng dữ liệu vai trò giả lập.</p>
          </div> : (          <DropdownMenu>
            <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left shadow-sm transition-colors hover:bg-muted/50">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                {role === "sme" ? "SME" : "SUP"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                  Vai trò {role === "sme" ? "Doanh nghiệp" : "Nhà cung cấp"}
                </span>
                <span className="block truncate text-sm font-semibold">{organizationName}</span>
              </span>
              <ChevronsUpDown className="size-4 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
              <DropdownMenuItem onClick={() => switchRole("sme")}>
                <span className="flex size-7 items-center justify-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground">
                  SME
                </span>
                <span>
                  <strong className="block">Vision Textile JSC</strong>
                  <small className="text-muted-foreground">Không gian doanh nghiệp</small>
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => switchRole("supplier")}>
                <span className="flex size-7 items-center justify-center rounded-md bg-emerald text-[10px] font-bold text-white">
                  SUP
                </span>
                <span>
                  <strong className="block">GreenWeave Mill</strong>
                  <small className="text-muted-foreground">Không gian nhà cung cấp</small>
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-border bg-card/85 px-3 py-3 backdrop-blur sm:gap-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Mở menu điều hướng" className="shrink-0" disabled={!hydrated}>
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[290px] overflow-y-auto p-4">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2 text-left">
                    <Brandmark className="size-8" /> TRACEPASS
                  </SheetTitle>
                </SheetHeader>
                <nav aria-label="Điều hướng di động" className="mt-6 flex flex-col gap-1">
                  {nav.map((item) => {
                    const active = pathname === item.to || (item.to !== "/tong-quan" && pathname.startsWith(item.to));
                    return (
                      <SheetClose key={item.to} asChild>
                        <Link to={item.to}
                          className={cn("flex items-center gap-3 rounded-lg px-3 py-3 text-[14px] font-medium",
                            active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted")}>
                          <item.icon className="size-[18px]" aria-hidden />
                          {item.label}
                        </Link>
                      </SheetClose>
                    );
                  })}
                </nav>
                <p className="mt-5 border-t border-border pt-3 text-[12px] text-muted-foreground">
                  {demoMode ? "Tất cả các góc nhìn sử dụng chung một tình huống. Chọn Quy trình chính để xem thứ tự thao tác."
                    : isOnline ? "Workspace trực tuyến: tổ chức và quyền do Supabase RLS kiểm soát."
                    : "Các màn hình cũ có dữ liệu cục bộ. Để cộng tác thật, hãy mở Cổng cộng tác trực tuyến."}
                </p>
              </SheetContent>
            </Sheet>
            <Link to="/" className="shrink-0" aria-label={t.shell.backHome}>
              <Brandmark className="size-8" />
            </Link>
            <span className="text-base font-bold">TRACEPASS</span>
            <Link
              to="/"
              className="ml-1 hidden items-center gap-1 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:flex"
              aria-label={t.shell.backHome}
            >
              <Home className="size-4" />
            </Link>
          </div>
          {demoMode
            ? <div className="hidden items-center gap-2 text-sm lg:flex">
                <span className="font-semibold text-foreground">{demoPage}</span>
                {pathname !== "/quy-trinh" && <Link to="/quy-trinh" className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 font-bold text-primary hover:bg-primary/10">← Trở về quy trình chính</Link>}
              </div>
            : <nav className="hidden items-center gap-1 lg:flex">
            {nav.filter((item) => isOnline || role !== "sme" || ["/tong-quan", "/hop-tac", "/yeu-cau", "/kho-du-lieu", "/dpp"].includes(item.to)).slice(0, 5).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>}
          <div className="flex items-center gap-3">
            {!isOnline && <Link
              to="/theo-doi"
              className="relative rounded-lg border border-border p-2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={t.shell.alertsAria}
            >
              <Bell className="size-[18px]" />
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                7
              </span>
            </Link>}
            {user && !demoMode ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5">
                  <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {(user.email?.slice(0, 2) ?? "TP").toUpperCase()}
                  </span>
                  <span className="hidden max-w-[200px] truncate text-sm font-medium sm:block">{isOnline ? user.email : organizationName}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-semibold">
                      {user.user_metadata["full_name"] ?? "Thành viên TRACEPASS"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <DropdownMenuItem disabled={signingOut} onClick={() => void handleSignOut("local")}>Đăng xuất thiết bị này</DropdownMenuItem>
                  <DropdownMenuItem disabled={signingOut} onClick={() => void handleSignOut("global")}>Đăng xuất tất cả thiết bị</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : demoMode ? (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800">DEMO · Vision Textile / GreenWeave</span>
            ) : (
              <Button asChild size="sm"><Link to="/dang-nhap">Đăng nhập B2B</Link></Button>
            )}
          </div>
        </header>

        {demoMode ? <div role="status" className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-[#fff9e9] px-4 py-3 text-xs sm:px-6 lg:px-10">
          <span className="font-semibold text-amber-900">Đang xem: {demoPage} <span className="font-normal">· Dữ liệu minh họa</span></span>
          <span className="flex flex-wrap items-center gap-3">
            {pathname !== "/quy-trinh" && <Link to="/quy-trinh" className="font-bold text-primary underline underline-offset-2">Quay về quy trình</Link>}
            <button type="button" onClick={resetDemoWorkspace} className="font-bold text-amber-950 underline underline-offset-2 hover:text-primary">Bắt đầu lại</button>
            <button type="button" onClick={() => exitDemo("/dang-nhap")} className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-bold text-amber-950 hover:bg-amber-50">Thoát demo</button>
          </span>
        </div> : null}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[30px] leading-tight font-bold text-foreground">{title}</h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-[15px] text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
