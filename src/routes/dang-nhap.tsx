import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  LockKeyhole,
  Mail,
  Network,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Brandmark } from "@/components/tracepass/Brandmark";
import { DemoEntryLink } from "@/lib/tracepass/demo-mode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { checkTracepassCloud, supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dang-nhap")({
  head: () => ({ meta: [{ title: "Đăng nhập B2B | TRACEPASS" }] }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [recoveryMode, setRecoveryMode] = useState<"none" | "request" | "update">(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode") === "recover"
      ? "update" : "none");
  const [newPassword, setNewPassword] = useState("");
  const [cloudHealth, setCloudHealth] = useState<"checking" | "ready" | "blocked">("checking");
  const [cloudHealthMessage, setCloudHealthMessage] = useState("");
  useEffect(() => {
    let active = true;
    void checkTracepassCloud().then(({ ok, message }) => {
      if (active) {
        setCloudHealth(ok ? "ready" : "blocked");
        setCloudHealthMessage(message);
      }
    }).catch(() => {
      if (active) { setCloudHealth("blocked"); setCloudHealthMessage("Không thể kiểm tra kết nối TRACEPASS Cloud."); }
    });
    return () => { active = false; };
  }, []);

  function readableAuthError(message: string) {
    const error = message.toLowerCase();
    if (error.includes("email logins are disabled")) {
      return "Máy chủ hiện từ chối đăng nhập bằng email/mật khẩu. Đây là vấn đề cấu hình Supabase Auth của môi trường đang mở, không phải lỗi mật khẩu. Hãy kiểm tra cấu hình Email provider trong Lovable Cloud.";
    }
    if (error.includes("invalid login credentials")) return "Email hoặc mật khẩu không đúng, hoặc tài khoản chưa được xác nhận. Vui lòng kiểm tra lại.";
    if (error.includes("email not confirmed")) return "Tài khoản chưa xác nhận email. Vui lòng mở email xác thực trước khi đăng nhập.";
    if (error.includes("signups not allowed") || error.includes("signup is disabled"))
      return "Máy chủ chưa cho phép đăng ký tài khoản bằng email trong cấu hình Auth.";
    if (error.includes("rate limit")) return "Hệ thống đang giới hạn yêu cầu. Vui lòng thử lại sau.";
    return message;
  }
  async function signIn() {
    setPending(true);
    setAuthError("");
    setAuthNotice("");
    const cloud = await checkTracepassCloud();
    if (!cloud.ok) { setPending(false); setAuthError(cloud.message); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (error) {
      setAuthError(readableAuthError(error.message));
      return;
    }
    toast.success("Đăng nhập thành công");
    // Preserve a pending organization invite without allowing external redirects.
    const nextParam = new URLSearchParams(window.location.search).get("next");
    if (nextParam) {
      const nextUrl = new URL(nextParam, window.location.origin);
      if (nextUrl.origin === window.location.origin && nextUrl.pathname === "/hop-tac") {
        window.location.assign(nextUrl.pathname + nextUrl.search);
        return;
      }
    }
    void navigate({ to: "/hop-tac" });
  }
  async function signUp() {
    setPending(true);
    setAuthError("");
    setAuthNotice("");
    const cloud = await checkTracepassCloud();
    if (!cloud.ok) { setPending(false); toast.error(cloud.message); return; }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/dang-nhap`,
      },
    });
    setPending(false);
    if (error) {
      setAuthError(readableAuthError(error.message));
      return;
    }
    setAuthNotice("Nếu email chưa tồn tại, hệ thống sẽ gửi hướng dẫn xác nhận tài khoản. Hãy kiểm tra hộp thư và thư rác.");
    toast.success("Kiểm tra email để xác nhận tài khoản");
  }
  async function requestPasswordReset() {
    if (!email.trim() || pending) return;
    setPending(true);
    setAuthError("");
    setAuthNotice("");
    try {
      const cloud = await checkTracepassCloud();
      if (!cloud.ok) { setAuthError(cloud.message); return; }
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/dang-nhap?mode=recover`,
      });
      if (error) { setAuthError(readableAuthError(error.message)); return; }
      setAuthNotice("Nếu email đã đăng ký, TRACEPASS sẽ gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư và thư rác.");
    } catch {
      setAuthError("Không gửi được yêu cầu khôi phục. Kiểm tra kết nối và thử lại.");
    } finally { setPending(false); }
  }
  async function changePassword() {
    if (newPassword.length < 8 || pending) return;
    setPending(true);
    setAuthError("");
    setAuthNotice("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setAuthError("Liên kết khôi phục chưa được xác nhận hoặc đã hết hạn. Hãy yêu cầu gửi lại email."); return; }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) { setAuthError(readableAuthError(error.message)); return; }
      await supabase.auth.signOut();
      setNewPassword("");
      setRecoveryMode("none");
      setAuthNotice("Đổi mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.");
      window.history.replaceState(null, "", "/dang-nhap");
    } catch {
      setAuthError("Không đổi được mật khẩu. Vui lòng yêu cầu liên kết khôi phục mới.");
    } finally { setPending(false); }
  }
  return (
    <div className="grid min-h-screen bg-[#f8faf9] lg:grid-cols-[1.04fr_.96fr]">
      <section className="tp-auth-aside relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white_0,transparent_32%),radial-gradient(circle_at_80%_75%,var(--emerald)_0,transparent_35%)]" />
        <Link to="/" className="relative flex items-center gap-3">
          <Brandmark className="size-11" />
          <div>
            <p className="font-extrabold">TRACEPASS</p>
            <p className="text-xs opacity-80">To local – Go global</p>
          </div>
        </Link>
        <div className="relative my-auto max-w-lg">
          <h1 className="text-4xl leading-tight font-extrabold">
            Cùng một nền tảng. Rõ quyền từng tổ chức.
          </h1>
          <p className="mt-5 text-lg leading-8 opacity-75">
            Doanh nghiệp, nhà cung cấp và Buyer cùng xử lý một luồng dữ liệu, nhưng mỗi tổ chức chỉ truy cập những hồ sơ và thao tác được cấp quyền.
          </p>
          <div className="mt-8 space-y-4">
            {[
              [Building2, "Doanh nghiệp SME: tiếp nhận yêu cầu và quản lý DPP"],
              [Network, "Supplier: phản hồi chứng từ và báo cáo kiểm nghiệm"],
              [ShieldCheck, "Buyer & QA: quyền truy cập theo tổ chức"],
            ].map(([Icon, text]) => {
              const I = Icon as typeof Building2;
              return (
                <div key={String(text)} className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white/10">
                    <I className="size-5" />
                  </span>
                  <span className="font-semibold">{String(text)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="tp-auth-card w-full max-w-md rounded-[25px] border border-emerald/10 bg-white p-6 shadow-[0_24px_70px_-55px_rgba(12,64,48,.5)] sm:p-9">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Về trang chủ
          </Link>
          <div className="mb-7">
            <div className="flex items-center gap-3 lg:hidden">
              <Brandmark className="size-10" />
              <strong>TRACEPASS</strong>
            </div>
            <h2 className="mt-5 text-3xl font-bold">Đăng nhập TRACEPASS</h2>
            <p className="mt-2 text-muted-foreground">
              Sử dụng tài khoản công việc. Sau đăng nhập, TRACEPASS chỉ mở dữ liệu của tổ chức mà bạn có quyền truy cập.
            </p>
          </div>
          <p role="status" className={"mb-5 rounded-xl border px-3 py-2 text-xs leading-5 " +
            (cloudHealth === "ready" ? "border-emerald-200 bg-emerald-50 text-emerald-900" :
              cloudHealth === "blocked" ? "border-amber-200 bg-amber-50 text-amber-900" :
                "border-border bg-muted text-muted-foreground")}>
            {cloudHealth === "checking" ? "Đang xác minh kết nối TRACEPASS Cloud…" :
              cloudHealth === "ready" ? "Kết nối TRACEPASS Cloud đã xác minh · phân quyền V2 sẵn sàng." :
                cloudHealthMessage}
          </p>
          {recoveryMode === "none" ? <Tabs defaultValue="login" onValueChange={() => { setAuthError(""); setAuthNotice(""); }}>
            {authError && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{authError}</div>}
            {authNotice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">{authNotice}</div>}
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Đăng nhập</TabsTrigger>
              <TabsTrigger value="signup">Tạo tài khoản</TabsTrigger>
            </TabsList>
            <TabsContent value="login" className="mt-5">
              <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (!pending && email && password) void signIn(); }}>
              <div className="grid gap-2">
                <Label htmlFor="tp-login-email">Email công việc</Label>
                <div className="relative">
                  <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="tp-login-email"
                    className="pl-9"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="tp-login-password">Mật khẩu</Label>
                <div className="relative">
                  <LockKeyhole className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="tp-login-password"
                    className="pl-9"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <Button
                className="h-11 w-full"
                type="submit"
                disabled={pending || !email || !password}
              >
                {pending ? "Đang đăng nhập..." : "Đăng nhập an toàn"}
              </Button>
                <button type="button" className="text-sm font-semibold text-primary hover:underline"
                  onClick={() => { setRecoveryMode("request"); setAuthError(""); setAuthNotice(""); }}>
                  Quên mật khẩu?
                </button>
              </form>
            </TabsContent>
            <TabsContent value="signup" className="mt-5">
              <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (!pending && name && email && password.length >= 8) void signUp(); }}>
              <div className="grid gap-2">
                <Label htmlFor="tp-signup-name">Họ và tên</Label>
                <Input id="tp-signup-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Email công việc</Label>
                <Input id="tp-signup-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Mật khẩu (tối thiểu 8 ký tự)</Label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button
                className="h-11 w-full"
                type="submit"
                disabled={pending || !name || !email || password.length < 8}
              >
                Tạo tài khoản B2B
              </Button>
              <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" />
                Sau khi xác nhận email, bạn có thể tạo tổ chức SME/Supplier/Buyer hoặc nhập mã mời đã nhận. Không tự chọn quyền QA.
              </p>
              </form>
            </TabsContent>
          </Tabs> : <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            if (recoveryMode === "request") void requestPasswordReset();
            else void changePassword();
          }}>
            <div role="status" className="rounded-xl bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">
              {recoveryMode === "request"
                ? "Nhập email đã đăng ký để nhận liên kết khôi phục mật khẩu."
                : "Mở liên kết trong email để xác thực, sau đó đặt mật khẩu mới (tối thiểu 8 ký tự)."}
            </div>
            {authError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{authError}</p>}
            {authNotice && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{authNotice}</p>}
            {recoveryMode === "request" ? <div className="space-y-2">
              <Label htmlFor="tp-recovery-email">Email công việc</Label>
              <Input id="tp-recovery-email" type="email" autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div> : <div className="space-y-2">
              <Label htmlFor="tp-recovery-password">Mật khẩu mới</Label>
              <Input id="tp-recovery-password" type="password" autoComplete="new-password"
                minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>}
            <Button className="h-11 w-full" type="submit"
              disabled={pending || (recoveryMode === "request" ? !email.trim() : newPassword.length < 8)}>
              {pending ? "Đang xử lý…" : recoveryMode === "request" ? "Gửi email khôi phục" : "Lưu mật khẩu mới"}
            </Button>
            <button type="button" className="text-sm font-semibold text-primary hover:underline"
              onClick={() => { setRecoveryMode("none"); setAuthError(""); setAuthNotice(""); }}>
              Quay lại đăng nhập
            </button>
          </form>}
          <div className="mt-7 border-t border-border pt-6">
            <p className="text-center text-sm font-semibold">Muốn trải nghiệm trước khi đăng ký?</p>
            <p className="mt-1 text-center text-xs leading-6 text-muted-foreground">Một quy trình rõ ràng từ yêu cầu Buyer, Supplier, đối chiếu ISO/QA đến DPP. Không cần tài khoản.</p>
            <DemoEntryLink destination="/quy-trinh" className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-900 transition hover:bg-emerald-100">
              Bắt đầu quy trình mẫu 6 bước <CheckCircle2 size={16}/>
            </DemoEntryLink>
          </div>
        </div>
      </section>
    </div>
  );
}
