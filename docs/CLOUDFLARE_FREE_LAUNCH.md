# TRACEPASS — Triển khai miễn phí lên Cloudflare Workers (bản demo, 04/12/2026)

> **Mục tiêu:** chạy bản TRACEPASS hiện tại trên một địa chỉ `*.workers.dev` miễn phí, KHÔNG mua Lovable credits, KHÔNG thay đổi trang chủ gốc, KHÔNG đụng database doanh nghiệp thật, KHÔNG thay đổi DNS/domain `lovable.app`.
>
> **Nhánh để kết nối:** `deploy/cloudflare-free-tracepass-dec04` (sao chép từ PR #25). Đây là bản ứng viên **chưa hoàn tất kiểm thử tích hợp**. Không chọn `main` làm nhánh triển khai ban đầu.

## Tại sao chọn Workers thay vì Pages tĩnh?

TRACEPASS là ứng dụng **TanStack Start SSR** có API routes (ví dụ `/api/tracepass-ai`, `/api/tracepass-ai-live`). Chỉ đăng thư mục tĩnh lên Pages sẽ không bảo đảm API, server-side routing và SSR hoạt động. Hướng dẫn chính thức của Cloudflare hỗ trợ TanStack Start qua **Workers + Static Assets**.

Docs: https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/

## Cách kết nối (không cần thẻ tín dụng để chọn gói Workers Free)

1. Tạo/đăng nhập tài khoản tại https://dash.cloudflare.com/ và **giữ gói Workers Free**.
2. Vào **Workers & Pages → Create application → Import Git repository** (tên nút có thể thay đổi).
3. Kết nối GitHub bằng OAuth do Cloudflare mở. Chỉ cấp quyền tới repo `trungnhat1202forwork-max/tracepass-eu-ready` nếu Cloudflare hỗ trợ giới hạn repo.
4. Ở cấu hình Workers Builds, chỉ định Git branch: **`deploy/cloudflare-free-tracepass-dec04`**.
5. Với repo chưa có `wrangler.jsonc`, Cloudflare Wrangler mới có khả năng tự nhận diện TanStack Start và tạo một PR cấu hình adapter / preview; **xem diff trước khi hợp nhất**. Dự án sử dụng Vite config wrapper của Lovable và có quy tắc riêng cho sandbox; không tự copy đè cấu hình Cloudflare vào nhánh `main`.
6. Chạy bản preview trên `*.workers.dev`. Chưa gắn domain chính thức.

Docs autoconfig: https://developers.cloudflare.com/workers/framework-guides/automatic-configuration/
Docs Git Builds: https://developers.cloudflare.com/workers/ci-cd/builds/

## Environment khi chỉ trình diễn DEMO

- **Không cấu hình** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` cho tới khi được xác minh chính xác endpoint **TRACEPASS** và áp dụng bản vá RLS V2. Việc để trống sẽ giữ Cloud ở trạng thái offline minh bạch, demo browser-local vẫn truy cập được.
- **Không cung cấp** `LOVABLE_API_KEY` nếu không có quyền dùng Gateway; demo đã có fallback được dán nhãn `HƯỚNG DẪN THEO QUY TẮC — KHÔNG PHẢI AI TẠO SINH`.
- **Tuyệt đối không** để service-role key hoặc secrets trong `VITE_*`, GitHub commit, URL công khai hay trò chuyện.
- Khi cần Auth, phải cấu hình Supabase Auth URL allow-list cho domain Workers sau khi đã xác minh chính xác dự án Cloud. Không sử dụng Supabase khảo sát hoặc MISA làm backend.

## Checklist nghiệm thu bản Preview trước khi cập nhật địa chỉ trình diễn

- [ ] Trang chủ hiển thị logo gốc, footer, CTA và **đồ họa 5 mắt xích có chuyển động**; desktop/mobile không tràn.
- [ ] `/quy-trinh?demo=1` khởi tạo 6 bước, dữ liệu demo xuất hiện.
- [ ] `/tong-quan?demo=1` hiện SME; có dữ liệu sản phẩm, Buyer PO/LOT, hai phân hệ truy xuất và DPP.
- [ ] `/cong-nha-cung-cap?demo=1` là Supplier riêng biệt, đúng yêu cầu và chứng từ của Supplier.
- [ ] `/cong-khach-hang?demo=1` là Buyer, không dùng nhầm layout SME.
- [ ] `/hop-tac?demo=1` chạy cổng cộng tác không cần đăng nhập.
- [ ] `/tro-ly-ai?demo=1` nhận câu hỏi; khi không có AI key, trả checklist theo quy tắc có ghi rõ giới hạn, **không giả mạo AI sinh nội dung**.
- [ ] PDF demo/upload trên IndexedDB hoạt động; QA, DPP, QR liên kết với PO/LOT.
- [ ] Refresh/đổi workspace không khiến dữ liệu mẫu biến mất bất ngờ; có nút reset dữ liệu riêng.
- [ ] API routes trả lỗi đúng khi không có Cloud Auth; không tiết lộ dữ liệu thật.
- [ ] Cloudflare build + preview và TanStack router/TypeScript/E2E kiểm tra đạt trước khi đưa link cho ban giám khảo.

## Giới hạn gói Workers Free

Cloudflare hiện nêu **100.000 requests/ngày**, **10 ms CPU mỗi HTTP request** và **128 MB RAM**. SSR hoặc phân tích PDF nặng có thể chạm giới hạn CPU và bị error 1102 — không thể cam kết chạy toàn bộ tính năng Cloud thật miễn phí mà không kiểm thử thực tế. Đặc biệt đừng chạy phân tích PDF trên Worker Free nếu vượt mức CPU.

Nguồn: https://developers.cloudflare.com/workers/platform/limits/

## Quy tắc an toàn

- Không chỉnh dữ liệu Cloud/Supabase bằng cách chuyển hosting.
- Không áp hai migrations của PR #25 nếu chưa sao lưu đúng database TRACEPASS; xem `docs/TRACEPASS_COMMERCIAL_SAAS_RELEASE_GATE.md`.
- Giữ website Lovable gốc hoạt động độc lập trong thời gian thử bản Cloudflare.
- Chỉ công bố link Workers sau khi build, kiểm thử và nghiệm thu UI đạt.
- Chỉ khi Cloudflare và Cloud RLS có dữ liệu kiểm chứng mới chuyển thành bản production SaaS.
