import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  FileCheck2,
  FileText,
  LockKeyhole,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { Brandmark } from "@/components/tracepass/Brandmark";
import { SupplyNetwork } from "@/components/tracepass/SupplyNetwork";
import { DemoEntryLink } from "@/lib/tracepass/demo-mode";
import { SupplyFlowHero } from "@/components/tracepass/SupplyFlowHero";
import textilePhoto from "@/assets/tshirt-hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title: "TRACEPASS | Truy xuất chuỗi cung ứng và quản lý DPP cho ngành dệt may",
      },
      {
        name: "description",
        content:
          "TRACEPASS giúp doanh nghiệp dệt may xử lý yêu cầu truy xuất theo PO/LOT, cộng tác với nhà cung cấp, đối chiếu ISO 105-C06 và quản lý DPP có phân quyền.",
      },
      { property: "og:title", content: "TRACEPASS | To local – Go global" },
      {
        property: "og:description",
        content: "Từ yêu cầu của buyer đến hồ sơ DPP: một luồng dữ liệu có bằng chứng, trách nhiệm và quyền chia sẻ.",
      },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

const workflow = [
  {
    number: "01",
    title: "Tiếp nhận yêu cầu",
    desc: "Ghi nhận buyer, PO, LOT, hạn phản hồi và tiêu chí cần chứng minh.",
  },
  {
    number: "02",
    title: "Thu thập bằng chứng",
    desc: "Điều phối supplier cung cấp chứng từ và kết quả kiểm nghiệm theo đúng lô.",
  },
  {
    number: "03",
    title: "Phát hiện phần thiếu",
    desc: "Rà soát hồ sơ, phiên bản tài liệu và những hạng mục chưa đủ căn cứ.",
  },
  {
    number: "04",
    title: "QA đối chiếu",
    desc: "Kiểm tra báo cáo thử nghiệm với ngưỡng riêng do buyer yêu cầu.",
  },
  {
    number: "05",
    title: "Quản lý DPP",
    desc: "Công bố dữ liệu được phép chia sẻ theo phiên bản và mở qua QR.",
  },
] as const;

const plans = [
  { name: "Starter", price: "1,45", description: "Bắt đầu quản lý dữ liệu truy xuất trong một không gian làm việc." },
  { name: "Professional", price: "2,99", description: "Dành cho doanh nghiệp cần phối hợp thường xuyên với đối tác." },
  { name: "Premium", price: "4,59", description: "Dành cho quy trình cần quản trị dữ liệu và quyền chia sẻ sâu hơn." },
] as const;

function Landing() {
  useEffect(() => {
    // Scroll reveals only on the public marketing page. The default remains
    // visible for SSR, no-JS, unsupported browsers and reduced-motion users.
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!("IntersectionObserver" in window) || motionPreference.matches) return;
    const root = document.querySelector<HTMLElement>(".tp-home");
    if (!root) return;
    const targets = root.querySelectorAll<HTMLElement>("[data-tp-reveal]");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("tp-home-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px 30px 0px" });
    root.classList.add("tp-home-motion-ready");
    targets.forEach((target) => observer.observe(target));
    const onMotionPreferenceChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      // No previously-hidden section may stay hidden if the person switches
      // their OS setting while the website remains open.
      targets.forEach((target) => target.classList.add("tp-home-visible"));
      root.classList.remove("tp-home-motion-ready");
      observer.disconnect();
    };
    motionPreference.addEventListener("change", onMotionPreferenceChange);
    return () => {
      motionPreference.removeEventListener("change", onMotionPreferenceChange);
      observer.disconnect();
      root.classList.remove("tp-home-motion-ready");
    };
  }, []);

  return (
    <div className="tp-home min-h-screen bg-background text-foreground">
      <a href="#noi-dung" className="tp-home-skip">Bỏ qua điều hướng</a>
      <header className="tp-home-header">
        <div className="tp-home-wrap tp-home-header-inner">
          <Link to="/" className="tp-home-logo" aria-label="TRACEPASS – Trang chủ">
            <Brandmark className="size-11" />
            <span className="tp-home-logo-type">
              <strong>TRACEPASS</strong>
              <span>To local – Go global</span>
            </span>
          </Link>
          <nav aria-label="Điều hướng trang chủ" className="tp-home-nav">
            <a href="#giai-phap">Giải pháp</a>
            <a href="#quy-trinh">Quy trình</a>
            <a href="#iso">Đối chiếu ISO</a>
            <a href="#goi-dich-vu">Gói dịch vụ</a>
          </nav>
          <div className="tp-home-actions">
            <DemoEntryLink destination="/quy-trinh" className="tp-home-signin tp-home-demo-nav">Xem quy trình</DemoEntryLink>
            <Link className="tp-home-signin" to="/dang-nhap">Đăng nhập</Link>
            <DemoEntryLink destination="/quy-trinh" className="tp-home-action tp-home-action-primary tp-home-header-cta">
              Thử TRACEPASS <ArrowUpRight size={17} aria-hidden="true" />
            </DemoEntryLink>
          </div>
        </div>
      </header>

      <main id="noi-dung">
        <section className="tp-home-hero">
          <div className="tp-home-wrap tp-home-hero-grid">
            <div className="tp-home-hero-copy">
              <p className="tp-home-section-label"><span aria-hidden="true" /> Nền tảng SaaS B2B cho ngành dệt may</p>
              <h1>
                Từ yêu cầu của buyer đến <span>hộ chiếu số sản phẩm.</span>
              </h1>
              <p className="tp-home-hero-description">
                Một luồng công việc để doanh nghiệp xử lý PO/LOT, phối hợp nhà cung cấp,
                kiểm tra bằng chứng và quản lý DPP — thay cho việc tìm hồ sơ rải rác
                trong email, Excel và bản giấy.
              </p>
              <div className="tp-home-hero-actions">
                <DemoEntryLink destination="/quy-trinh" className="tp-home-action tp-home-action-primary">
                  Trải nghiệm SaaS với dữ liệu mẫu <ArrowRight size={18} aria-hidden="true" />
                </DemoEntryLink>
                <a href="#quy-trinh" className="tp-home-action tp-home-action-secondary">
                  Xem cách hoạt động <ChevronRight size={18} aria-hidden="true" />
                </a>
              </div>
              <p className="tp-home-hero-caption">
                Dữ liệu theo từng lô hàng <span aria-hidden="true">·</span> Quyền chia sẻ rõ ràng <span aria-hidden="true">·</span> Lịch sử xác nhận
              </p>
            </div>

            <SupplyFlowHero />
          </div>
        </section>

        <section className="tp-home-benefits" aria-label="Giá trị của TRACEPASS" data-tp-reveal>
          <div className="tp-home-wrap tp-home-benefit-grid">
            <div><strong>Truy xuất theo ngữ cảnh</strong><span>Yêu cầu, PO, LOT và deadline trên cùng một hồ sơ.</span></div>
            <div><strong>Phối hợp có kiểm soát</strong><span>SME, Supplier và Buyer xem đúng dữ liệu được cấp quyền.</span></div>
            <div><strong>Chuẩn bị DPP có căn cứ</strong><span>Đối chiếu QA trước khi lựa chọn thông tin công bố.</span></div>
          </div>
        </section>

        <section className="tp-home-showcase" aria-label="Khám phá không gian làm việc TRACEPASS">
          <div className="tp-home-wrap tp-home-showcase-grid">
            <div className="tp-home-showcase-copy" data-tp-reveal>
              <p className="tp-home-section-label"><span aria-hidden="true" /> Workspace TRACEPASS</p>
              <h2>Thực hiện từng yêu cầu trong một không gian làm việc rõ ràng.</h2>
              <p>Đằng sau luồng dữ liệu là hồ sơ PO/LOT, danh sách chứng từ, kết quả QA và DPP có phiên bản. Doanh nghiệp theo dõi công việc và quyền chia sẻ thay vì tìm kiếm qua nhiều kênh rời rạc.</p>
              <DemoEntryLink destination="/quy-trinh" className="tp-home-text-link">Trải nghiệm quy trình 6 bước <ArrowUpRight size={17} aria-hidden="true" /></DemoEntryLink>
            </div>
            <div className="tp-home-product-art tp-home-product-art-inline" aria-label="Cấu trúc không gian làm việc TRACEPASS">
              <div className="tp-home-data-beam" aria-hidden="true"><span /></div>
              <div className="tp-home-desktop tp-home-desktop-static">
                <div className="tp-home-desktop-bar">
                  <span className="tp-home-desktop-brand"><Brandmark className="size-6" /> TRACEPASS</span>
                  <span className="tp-home-desktop-title">Quản lý dữ liệu chuỗi cung ứng</span>
                </div>
                <div className="tp-home-desktop-inner">
                  <div className="tp-home-desktop-sidebar" aria-hidden="true">
                    <span className="tp-home-sidebar-title">WORKSPACE</span>
                    <span className="tp-home-sidebar-item">Tổng quan</span>
                    <span className="tp-home-sidebar-item tp-home-sidebar-active">Yêu cầu truy xuất</span>
                    <span className="tp-home-sidebar-item">Nhà cung cấp</span>
                    <span className="tp-home-sidebar-item">Bằng chứng</span>
                    <span className="tp-home-sidebar-item">Quản lý DPP</span>
                  </div>
                  <div className="tp-home-desktop-content">
                    <div className="tp-home-desktop-heading">
                      <div>
                        <span className="tp-home-desktop-context">Phân hệ 01</span>
                        <strong>Yêu cầu truy xuất</strong>
                      </div>
                      <FileText size={21} strokeWidth={1.8} aria-hidden="true" />
                    </div>
                    <div className="tp-home-desktop-meta">
                      <div><span>Tham chiếu</span><strong>PO / LOT</strong></div>
                      <div><span>Người yêu cầu</span><strong>Buyer</strong></div>
                      <div><span>Đơn vị phản hồi</span><strong>SME & Supplier</strong></div>
                    </div>
                    <p className="tp-home-desktop-subtitle">Các bước xử lý hồ sơ</p>
                    <div className="tp-home-desktop-list">
                      <div><span className="tp-home-dot-number">01</span><span>Ghi nhận yêu cầu & hạn phản hồi</span><Check size={15} aria-hidden="true" /></div>
                      <div><span className="tp-home-dot-number">02</span><span>Thu thập chứng từ theo LOT</span><ChevronRight size={15} aria-hidden="true" /></div>
                      <div><span className="tp-home-dot-number">03</span><span>Đối chiếu báo cáo ISO qua QA</span><ChevronRight size={15} aria-hidden="true" /></div>
                      <div><span className="tp-home-dot-number">04</span><span>Chuẩn bị dữ liệu chia sẻ DPP</span><ChevronRight size={15} aria-hidden="true" /></div>
                    </div>
                    <div className="tp-home-desktop-footer">Dữ liệu thuộc quyền kiểm soát của từng tổ chức</div>
                  </div>
                </div>
              </div>
              <div className="tp-home-phone tp-home-phone-static">
                <div className="tp-home-phone-top">
                  <span>TRACEPASS</span>
                  <QrCode size={18} aria-hidden="true" />
                </div>
                <div className="tp-home-phone-photo"><img src={textilePhoto} alt="Sản phẩm áo thun dệt may" /></div>
                <strong>Hộ chiếu số</strong>
                <span className="tp-home-phone-caption">Dữ liệu sản phẩm được phép công bố</span>
                <div className="tp-home-phone-row">Nguồn gốc <ChevronRight size={15} aria-hidden="true" /></div>
                <div className="tp-home-phone-row">Thành phần <ChevronRight size={15} aria-hidden="true" /></div>
                <div className="tp-home-phone-row">Bằng chứng <ChevronRight size={15} aria-hidden="true" /></div>
              </div>
              <p className="tp-home-product-note">Minh họa cấu trúc giao diện · Dữ liệu nghiệp vụ được truy cập sau đăng nhập</p>
            </div>
          </div>
        </section>

        <section className="tp-home-chain tp-home-wrap" aria-labelledby="tp-chain-heading" data-tp-reveal>
          <div className="tp-home-chain-header">
            <div>
              <p className="tp-home-section-label"><span aria-hidden="true" /> Mạng lưới truy xuất</p>
              <h2 id="tp-chain-heading">Một sản phẩm. Năm mắt xích có thể truy vết.</h2>
              <p>TRACEPASS liên kết dữ liệu nguồn gốc, sản xuất, vận chuyển và DPP theo quyền chia sẻ. Sơ đồ dưới đây minh họa hành trình của một sản phẩm dệt may, không phải dữ liệu đồng bộ trực tiếp.</p>
            </div>
          </div>
          <div className="tp-home-chain-diagram"><SupplyNetwork /></div>
        </section>

        <section id="giai-phap" className="tp-home-section tp-home-wrap">
          <div className="tp-home-section-intro" data-tp-reveal>
            <p className="tp-home-section-label"><span aria-hidden="true" /> Giải pháp TRACEPASS</p>
            <h2>Hai phân hệ. Một dòng dữ liệu xuyên suốt.</h2>
            <p>Không tách việc phản hồi buyer khỏi việc xây dựng DPP. Bằng chứng đã kiểm tra có thể được sử dụng lại trong phạm vi được chủ sở hữu cho phép.</p>
          </div>
          <div className="tp-home-module-list">
            <article className="tp-home-module" data-tp-reveal>
              <div className="tp-home-module-index">01</div>
              <div className="tp-home-module-copy">
                <h3>Quản lý & phản hồi yêu cầu truy xuất</h3>
                <p>Nhận yêu cầu từ buyer theo PO/LOT, phân công supplier, quản lý hạn phản hồi và đối chiếu những tài liệu còn thiếu.</p>
                <ul>
                  <li><Check size={16} aria-hidden="true" /> Yêu cầu theo từng PO và LOT</li>
                  <li><Check size={16} aria-hidden="true" /> Chứng từ và quyền phản hồi của đối tác</li>
                  <li><Check size={16} aria-hidden="true" /> Kết quả QA và hồ sơ trả lời buyer</li>
                </ul>
                <DemoEntryLink destination="/quy-trinh" className="tp-home-text-link">Xem phân hệ trong quy trình <ArrowUpRight size={17} aria-hidden="true" /></DemoEntryLink>
              </div>
              <div className="tp-home-module-aside" aria-hidden="true">
                <span>Buyer request</span>
                <div className="tp-home-module-flow">
                  <span>PO / LOT</span><ChevronRight size={17} /><span>Supplier</span><ChevronRight size={17} /><span>QA</span>
                </div>
                <small>Quản lý chứng từ, thời hạn và người xác nhận</small>
              </div>
            </article>
            <article className="tp-home-module" data-tp-reveal>
              <div className="tp-home-module-index">02</div>
              <div className="tp-home-module-copy">
                <h3>Tạo & quản lý hộ chiếu số sản phẩm (DPP)</h3>
                <p>Tập hợp dữ liệu sản phẩm và bằng chứng đã được kiểm tra; quản lý phiên bản công bố, phạm vi chia sẻ và truy cập bằng QR.</p>
                <ul>
                  <li><Check size={16} aria-hidden="true" /> Trường dữ liệu thành phần, nguồn gốc, lô hàng</li>
                  <li><Check size={16} aria-hidden="true" /> Phiên bản DPP và quyền chia sẻ</li>
                  <li><Check size={16} aria-hidden="true" /> Liên kết QR đến dữ liệu công khai</li>
                </ul>
                <DemoEntryLink destination="/quy-trinh" className="tp-home-text-link">Xem bước tạo DPP trong quy trình <ArrowUpRight size={17} aria-hidden="true" /></DemoEntryLink>
              </div>
              <div className="tp-home-module-aside tp-home-module-dpp" aria-hidden="true">
                <span>Digital Product Passport</span>
                <div className="tp-home-dpp-symbol"><FileCheck2 size={37} strokeWidth={1.6} /><QrCode size={37} strokeWidth={1.6} /></div>
                <small>Bản công bố theo phiên bản, có thể thu hồi quyền truy cập</small>
              </div>
            </article>
          </div>
        </section>

        <section id="quy-trinh" className="tp-home-workflow">
          <div className="tp-home-wrap">
            <div className="tp-home-section-intro tp-home-section-intro-light" data-tp-reveal>
              <p className="tp-home-section-label"><span aria-hidden="true" /> Quy trình nghiệp vụ</p>
              <h2>Từ dữ liệu rời rạc đến một hồ sơ có thể truy vết.</h2>
              <p>Mỗi bước gắn với một trách nhiệm rõ ràng — thay vì phụ thuộc vào việc trao đổi chứng từ qua nhiều kênh.</p>
            </div>
            <ol className="tp-home-steps">
              {workflow.map((step) => (
                <li key={step.number} data-tp-reveal>
                  <span className="tp-home-step-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="iso" className="tp-home-section tp-home-wrap tp-home-iso">
          <div className="tp-home-iso-copy" data-tp-reveal>
            <p className="tp-home-section-label"><span aria-hidden="true" /> Ngành dệt may</p>
            <h2>Đối chiếu ISO trên báo cáo thật, không trên một nhãn “đạt chuẩn”.</h2>
            <p>
              Với ISO 105-C06:2010, TRACEPASS ghi nhận phương pháp thử độ bền màu khi giặt,
              kết quả do supplier cung cấp và ngưỡng đánh giá của buyer. QA kiểm tra báo cáo
              gốc trước khi dữ liệu được đưa vào hồ sơ chia sẻ.
            </p>
            <p className="tp-home-iso-caveat">
              ISO 105-C06 là phương pháp thử; kết quả đối chiếu theo yêu cầu buyer không đồng nghĩa
              chứng nhận ISO hay xác nhận tuân thủ pháp luật EU.
            </p>
            <DemoEntryLink destination="/quy-trinh" className="tp-home-text-link">Thử đối chiếu ISO trong quy trình <ArrowUpRight size={17} aria-hidden="true" /></DemoEntryLink>
          </div>
          <div className="tp-home-iso-panel" aria-label="Ba điều kiện để xác nhận báo cáo ISO" data-tp-reveal>
            <div className="tp-home-iso-panel-title">
              <ShieldCheck size={24} strokeWidth={1.8} aria-hidden="true" />
              <div><strong>ISO 105-C06:2010</strong><span>Độ bền màu khi giặt</span></div>
            </div>
            <div className="tp-home-iso-row"><span>01</span><div><strong>Báo cáo kiểm nghiệm</strong><p>Đúng mẫu, LOT, ngày thử và phương pháp.</p></div></div>
            <div className="tp-home-iso-row"><span>02</span><div><strong>Ngưỡng do buyer yêu cầu</strong><p>So sánh kết quả màu và dây màu theo từng chỉ tiêu.</p></div></div>
            <div className="tp-home-iso-row"><span>03</span><div><strong>Xác nhận từ QA</strong><p>Có căn cứ và lưu lịch sử trước khi chia sẻ.</p></div></div>
          </div>
        </section>

        <section id="goi-dich-vu" className="tp-home-pricing">
          <div className="tp-home-wrap">
            <div className="tp-home-section-intro">
              <p className="tp-home-section-label"><span aria-hidden="true" /> Gói dịch vụ</p>
              <h2>Mô hình thuê bao phù hợp với quy mô sử dụng.</h2>
              <p>TRACEPASS được xây dựng theo mô hình B2B SaaS định kỳ với ba gói dịch vụ.</p>
            </div>
            <div className="tp-home-plan-grid" data-tp-reveal>
              {plans.map((plan) => (
                <article className="tp-home-plan" key={plan.name}>
                  <h3>{plan.name}</h3>
                  <p>{plan.description}</p>
                  <div className="tp-home-plan-price"><strong>{plan.price}</strong><span>triệu đồng / tháng</span></div>
                  <Link to="/dang-nhap" className="tp-home-plan-link">Tạo tài khoản <ArrowRight size={17} aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
            <p className="tp-home-pricing-note">
              Giá gói theo mô hình TRACEPASS; hệ thống chưa tích hợp thanh toán trực tuyến.
              Không thu phí triển khai ban đầu, phí vượt hạn mức hoặc dịch vụ chuyên gia riêng.
            </p>
          </div>
        </section>

        <section id="workspace" className="tp-home-wrap py-16 sm:py-20 lg:py-24" aria-labelledby="tp-workspace-heading">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-[680px]">
              <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-emerald">Cổng làm việc TRACEPASS</p>
              <h2 id="tp-workspace-heading" className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">Một hệ thống. Đúng trải nghiệm cho từng tổ chức.</h2>
              <p className="mt-4 max-w-[620px] text-[15px] leading-7 text-muted-foreground">Từ quản lý đơn hàng và DPP đến cung cấp tài liệu nguồn, mỗi bên được dẫn vào đúng khu vực và chỉ thấy dữ liệu được cấp quyền.</p>
            </div>
            <DemoEntryLink destination="/hop-tac" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Xem cổng cộng tác demo <ArrowRight size={17} aria-hidden /></DemoEntryLink>
          </div>
          <div className="grid gap-5 lg:grid-cols-2" data-tp-reveal>
            <DemoEntryLink destination="/tong-quan" className="group relative flex min-h-[285px] flex-col overflow-hidden rounded-[28px] bg-[#0b3856] p-7 text-white shadow-[0_18px_55px_-40px_rgba(11,56,86,.7)] transition duration-300 hover:-translate-y-1 sm:p-9">
              <span className="absolute -right-20 -top-20 size-64 rounded-full bg-sky-300/10 blur-3xl" aria-hidden />
              <span className="relative flex size-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10"><FileText size={23} aria-hidden /></span>
              <span className="relative mt-7 text-[11px] font-bold uppercase tracking-[.18em] text-sky-200">Workspace doanh nghiệp SME</span>
              <h3 className="relative mt-2 text-[23px] font-bold tracking-tight">Điều phối yêu cầu. Quản trị DPP.</h3>
              <p className="relative mt-3 max-w-[480px] text-sm leading-7 text-sky-100/85">Tiếp nhận Buyer theo PO/LOT, phối hợp Supplier, xác nhận QA, quản lý phiên bản và quyền công bố.</p>
              <span className="relative mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold">Vào không gian doanh nghiệp <ArrowUpRight size={18} className="transition group-hover:translate-x-1" aria-hidden /></span>
            </DemoEntryLink>
            <DemoEntryLink destination="/cong-nha-cung-cap" className="group relative flex min-h-[285px] flex-col overflow-hidden rounded-[28px] border border-emerald/20 bg-[#eaf4ec] p-7 text-[#0b473a] shadow-[0_18px_55px_-40px_rgba(11,71,58,.35)] transition duration-300 hover:-translate-y-1 dark:bg-[#143d32] dark:text-white sm:p-9">
              <span className="absolute -right-20 -top-20 size-64 rounded-full bg-emerald-400/15 blur-3xl" aria-hidden />
              <span className="relative flex size-12 items-center justify-center rounded-2xl border border-emerald/20 bg-white/70 text-emerald-800 dark:bg-white/10 dark:text-white"><ShieldCheck size={23} aria-hidden /></span>
              <span className="relative mt-7 text-[11px] font-bold uppercase tracking-[.18em] text-emerald-800 dark:text-emerald-200">Workspace nhà cung cấp</span>
              <h3 className="relative mt-2 text-[23px] font-bold tracking-tight">Phản hồi chứng từ. Kiểm soát quyền chia sẻ.</h3>
              <p className="relative mt-3 max-w-[480px] text-sm leading-7 text-emerald-950/70 dark:text-emerald-100/80">Nhận yêu cầu SME, đối chiếu đúng lô, tải báo cáo kiểm nghiệm và cấp quyền truy cập tài liệu.</p>
              <span className="relative mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold">Vào không gian nhà cung cấp <ArrowUpRight size={18} className="transition group-hover:translate-x-1" aria-hidden /></span></DemoEntryLink>
          </div>
        </section>

        <section className="tp-home-end">
          <div className="tp-home-wrap tp-home-end-inner" data-tp-reveal>
            <div>
              <h2>Quản lý dữ liệu từng lô hàng ngay trong TRACEPASS.</h2>
              <p>Đăng nhập để bắt đầu tạo tổ chức, tiếp nhận yêu cầu và làm việc với đối tác có phân quyền.</p>
            </div>
            <DemoEntryLink destination="/quy-trinh" className="tp-home-action tp-home-action-primary">
              Chạy thử quy trình TRACEPASS <ArrowUpRight size={18} aria-hidden="true" />
            </DemoEntryLink>
          </div>
        </section>
      </main>
      <footer className="tp-home-footer" aria-label="Thông tin và liên kết TRACEPASS">
        <div className="tp-home-wrap">
          <div className="tp-home-footer-grid">
            <div className="tp-home-footer-intro">
              <Link to="/" className="tp-home-footer-brand" aria-label="TRACEPASS — Trang chủ">
                <Brandmark className="size-11" />
                <span><strong>TRACEPASS</strong><small>To local – Go global</small></span>
              </Link>
              <h2>Kết nối dữ liệu. Minh bạch chuỗi cung ứng.</h2>
              <p>Nền tảng SaaS B2B giúp doanh nghiệp dệt may phản hồi yêu cầu truy xuất, đối chiếu bằng chứng và quản lý hộ chiếu số sản phẩm.</p>
            </div>
            <nav aria-label="Giải pháp TRACEPASS">
              <h3>GIẢI PHÁP</h3>
              <a href="#giai-phap">Quản lý yêu cầu truy xuất</a>
              <a href="#giai-phap">Tạo và quản lý DPP</a>
              <a href="#iso">Đối chiếu ISO 105-C06</a>
              <a href="#quy-trinh">Quy trình nghiệp vụ</a>
            </nav>
            <nav aria-label="Tài nguyên TRACEPASS">
              <h3>TÀI NGUYÊN</h3>
              <a href="#tp-chain-heading">Mạng lưới 5 mắt xích</a>
              <a href="#quy-trinh">Cách TRACEPASS hoạt động</a>
              <a href="#goi-dich-vu">Gói thuê bao SaaS</a>
              <a href="#iso">Tiêu chuẩn kiểm nghiệm</a>
            </nav>
            <nav aria-label="Truy cập nền tảng">
              <h3>NỀN TẢNG</h3>
              <Link to="/dang-nhap">Đăng nhập & tài khoản</Link>
              <DemoEntryLink destination="/tong-quan">Không gian doanh nghiệp (demo)</DemoEntryLink>
              <DemoEntryLink destination="/cong-nha-cung-cap">Không gian nhà cung cấp (demo)</DemoEntryLink>
              <DemoEntryLink destination="/hop-tac">Cổng cộng tác (demo)</DemoEntryLink>
            </nav>
          </div>
          <div className="tp-home-footer-bottom">
            <span>© 2026 TRACEPASS. To local – Go global.</span>
            <span>Dữ liệu và quyền chia sẻ được xác nhận theo từng tổ chức. DPP chưa đồng nghĩa chứng nhận tuân thủ EU.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
