import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  LockKeyhole,
  Mail,
  Network,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Brandmark } from "@/components/tracepass/Brandmark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { checkTracepassCloud, supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dang-nhap")({
  head: () => ({ meta: [{ title: "Đăng nhập B2B | TRACEPASS" }] }),
  component: Login,
});

function authMessage(message: string): string {
  if (/email logins are disabled|email provider is disabled/i.test(message))
    return "Đăng nhập email đang bị tắt trong TRACEPASS Cloud. Quản trị dự án cần bật Email/Password tại Lovable Cloud → Users → Settings → Email.";
  if (/email not confirmed/i.test(message)) return "Bạn chưa xác nhận email. Hãy mở hộp thư và bấm liên kết xác nhận trước khi đăng nhập.";
  if (/invalid login credentials/i.test(message)) return "Email hoặc mật khẩu không chính xác. Nếu chưa có tài khoản, hãy chọn Tạo tài khoản.";
  if (/user already registered/i.test(message)) return "Email này đã đăng ký. Hãy sử dụng tab Đăng nhập.";
  return message;
}
function Login() {
  const navigate = useNavigate();
  // Lovable's Vite Preview can display SSR controls before handlers hydrate.
  // Keep buttons disabled until React is interactive to avoid dropped clicks.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState(false);
  async function signIn() {
    setAuthError("");
    setSubmittedEmail(false);
    setPending(true);
    const cloud = await checkTracepassCloud();
    if (!cloud.ok) { setPending(false); setAuthError(cloud.message); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (error) {
      setAuthError(authMessage(error.message));
      return;
    }
    toast.success("Đăng nhập thành công");
    void navigate({ to: "/hop-tac" });
  }
  async function signUp() {
    setAuthError("");
    setSubmittedEmail(false);
    setPending(true);
    const cloud = await checkTracepassCloud();
    if (!cloud.ok) { setPending(false); setAuthError(cloud.message); return; }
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
      setAuthError(authMessage(error.message));
      return;
    }
    setSubmittedEmail(true);
    toast.success("Kiểm tra email để xác nhận tài khoản");
  }
  return (
    <div className="tp-auth-page grid min-h-screen lg:grid-cols-[1.05fr_.95fr]">
      <section className="tp-auth-brand-panel relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white_0,transparent_32%),radial-gradient(circle_at_80%_75%,var(--emerald)_0,transparent_35%)]" />
        <Link to="/" className="relative flex items-center gap-3">
          <Brandmark className="size-11" />
          <div>
            <p className="font-extrabold">TRACEPASS</p>
            <p className="text-xs opacity-70">To local – Go global</p>
          </div>
        </Link>
        <div className="relative my-auto max-w-lg">
          <h1 className="text-4xl leading-tight font-extrabold">
            Một tài khoản. Cộng tác đúng vai trò trong chuỗi cung ứng.
          </h1>
          <p className="mt-5 text-lg leading-8 opacity-75">
            Doanh nghiệp, nhà cung cấp và khách hàng cùng phối hợp theo từng PO/LOT,
            với dữ liệu và quyền truy cập do mỗi tổ chức kiểm soát.
          </p>
          <div className="mt-8 space-y-4">
            {[
              [Building2, "Không gian riêng cho từng tổ chức"],
              [Network, "Yêu cầu, chứng từ và DPP xuyên suốt"],
              [ShieldCheck, "Quyền truy cập được kiểm tra trên máy chủ"],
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
      <section className="tp-auth-form-area flex items-center justify-center p-6">
        <div className="tp-auth-form-card w-full max-w-md">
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
            <h2 className="mt-5 text-3xl font-bold">Chào mừng đến TRACEPASS</h2>
            <p className="mt-2 text-muted-foreground">
              Đăng nhập bằng email công việc. Sau đó chọn tổ chức đã tham gia hoặc tạo tổ chức mới để bắt đầu.
            </p>
          </div>
          <Tabs defaultValue="login">
            {authError ? <p role="alert" className="tp-auth-error">{authError}</p> : null}
            {submittedEmail ? <p role="status" className="tp-auth-success">Đã gửi yêu cầu đăng ký. Hãy kiểm tra hộp thư (kể cả Spam) và xác nhận email trước khi đăng nhập.</p> : null}
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login" disabled={!hydrated}>Đăng nhập</TabsTrigger>
              <TabsTrigger value="signup" disabled={!hydrated}>Tạo tài khoản</TabsTrigger>
            </TabsList>
            <TabsContent value="login" className="mt-5 space-y-4">
              <div className="grid gap-2">
                <Label>Email công việc</Label>
                <div className="relative">
                  <Mail className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Mật khẩu</Label>
                <div className="relative">
                  <LockKeyhole className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button type="button" className="tp-auth-eye" disabled={!hydrated} onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
              <Button
                className="h-11 w-full"
                onClick={signIn}
                disabled={!hydrated || pending || !email || !password}
              >
                {pending ? "Đang đăng nhập..." : "Đăng nhập an toàn"}
              </Button>
            </TabsContent>
            <TabsContent value="signup" className="mt-5 space-y-4">
              <div className="grid gap-2">
                <Label>Họ và tên</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Email công việc</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Mật khẩu (tối thiểu 8 ký tự)</Label>
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button
                className="h-11 w-full"
                onClick={signUp}
                disabled={!hydrated || pending || !name || !email || password.length < 8}
              >
                Tạo tài khoản B2B
              </Button>
              <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" />
                Sau khi xác nhận email, bạn có thể tạo tổ chức SME/Supplier/Buyer hoặc nhập mã mời đã nhận. Không tự chọn quyền QA.
              </p>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </div>
  );
}
