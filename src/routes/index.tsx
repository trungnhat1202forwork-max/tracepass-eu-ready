import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bot,
  Database,
  FileCheck2,
  Network,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Brandmark } from "@/components/tracepass/Brandmark";
import { SupplyNetwork } from "@/components/tracepass/SupplyNetwork";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TRACEPASS — Hạ tầng dữ liệu tuân thủ chuỗi cung ứng" },
      {
        name: "description",
        content:
          "Nền tảng B2B kết nối SME và nhà cung cấp, tạo lịch sử dữ liệu truy xuất và DPP cho thị trường EU.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen overflow-hidden bg-background">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <Brandmark className="size-11" />
          <div>
            <p className="text-lg font-extrabold tracking-tight">TRACEPASS</p>
            <p className="text-[11px] font-bold tracking-[.18em] text-emerald uppercase">
              To local – Go global
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="hidden sm:flex">
            <span className="mr-2 size-2 rounded-full bg-emerald tp-live-dot" />
            Trải nghiệm sản phẩm minh họa
          </Badge>
          <Button asChild variant="ghost">
            <Link to="/dang-nhap">Đăng nhập</Link>
          </Button>
          <Button asChild>
            <Link to="/hop-tac">
              Workspace online
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </header>
      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 pt-12 pb-20 lg:grid-cols-[.9fr_1.1fr] lg:pt-20">
          <div className="relative z-10">
            <Badge className="mb-5 border border-primary/15 bg-primary-soft text-primary hover:bg-primary-soft">
              <Sparkles className="mr-1.5 size-3.5" />
              Hạ tầng dữ liệu tuân thủ B2B
            </Badge>
            <h1 className="max-w-3xl text-5xl leading-[1.05] font-extrabold tracking-[-.045em] sm:text-6xl">
              Biến dữ liệu rời rạc thành{" "}
              <span className="bg-[image:var(--gradient-brand)] bg-clip-text text-transparent">
                hộ chiếu số có lịch sử.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
              TRACEPASS kết nối doanh nghiệp xuất khẩu và nhà cung cấp trên một luồng dữ liệu có
              bằng chứng, quyền chia sẻ, phiên bản và dấu vết xác nhận — sẵn sàng cho DPP tại EU.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 px-7">
                <Link to="/tong-quan">
                  Thử demo SME
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-7">
                <Link to="/cong-nha-cung-cap">
                  Demo Supplier
                  <Users className="size-4" />
                </Link>
              </Button>
            </div>
            <p className="mt-4 max-w-xl text-[13px] text-muted-foreground">Chế độ demo sử dụng dữ liệu mẫu cục bộ. Workspace online sử dụng tài khoản Supabase và quyền tổ chức thật; không tự chuyển dữ liệu demo sang Cloud.</p>
            <div className="mt-9 grid max-w-xl grid-cols-3 gap-3">
              {[
                ["02", "Phân hệ nghiệp vụ"],
                ["03", "Cấp tái sử dụng dữ liệu"],
                ["01", "Bộ đối chiếu ISO mẫu"],
              ].map(([v, l]) => (
                <div key={l} className="rounded-xl border bg-card p-3">
                  <p className="text-xl font-bold">{v}</p>
                  <p className="text-xs text-muted-foreground">{l}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-16 -z-10 rounded-full bg-primary/5 blur-3xl" />
            <div className="tp-float rounded-3xl border bg-card p-4 shadow-[var(--shadow-raised)]">
              <SupplyNetwork compact />
              <div className="grid grid-cols-3 gap-3 p-2">
                {[
                  [FileCheck2, "Đối chiếu ISO", "QA"],
                  [ShieldCheck, "EU readiness", "Đang chuẩn bị"],
                  [FileCheck2, "DPP prototype", "Có phiên bản"],
                ].map(([Icon, l, v]) => {
                  const I = Icon as typeof Bot;
                  return (
                    <div key={String(l)} className="rounded-xl bg-muted/60 p-3">
                      <I className="mb-2 size-5 text-primary" />
                      <p className="text-xs text-muted-foreground">{String(l)}</p>
                      <p className="font-bold">{String(v)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
        <section className="border-y bg-card">
          <div className="mx-auto grid max-w-7xl gap-4 px-6 py-12 md:grid-cols-4">
            {[
              [
                Network,
                "Kết nối hai chiều",
                "Mô phỏng tiếp nhận yêu cầu buyer và công việc cần phối hợp với supplier.",
              ],
              [
                Database,
                "Kho dữ liệu lịch sử",
                "Liên kết dữ liệu theo sản phẩm/LOT. Hiện lưu cục bộ trên trình duyệt.",
              ],
              [
                Bot,
                "Đối chiếu ISO có QA",
                "Đối chiếu kết quả ISO 105-C06 với ngưỡng buyer, cần QA kiểm tra báo cáo.",
              ],
              [
                FileCheck2,
                "DPP có phiên bản",
                "Đóng gói dữ liệu đã xác nhận thành từng snapshot có thể truy vết.",
              ],
            ].map(([Icon, title, desc]) => {
              const I = Icon as typeof Network;
              return (
                <article key={String(title)} className="rounded-2xl border bg-background p-5">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <I className="size-5" />
                  </span>
                  <h2 className="mt-4 font-bold">{String(title)}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{String(desc)}</p>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
