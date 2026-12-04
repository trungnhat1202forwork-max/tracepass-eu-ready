# TRACEPASS — Vận hành, bảo mật và khôi phục (bản nghiệm thu 04/12/2026)

> Tài liệu nội bộ; không chứa mật khẩu, API key hay dữ liệu chứng từ. **Không coi đây là bằng chứng đã phục hồi thành công từ backup.**

## Kiến trúc đang dùng

- Website công khai: https://tracepass-eu-ready.pages.dev/
- Cloudflare Pages: chỉ làm cổng truy cập ngắn; kết nối Service Binding `TRACEPASS_WORKER`.
- Cloudflare Worker: SSR/API, kết nối Cloudflare Workers AI bằng binding `AI`.
- TRACEPASS Cloud: Lovable Supabase riêng, Supabase Auth, PostgreSQL RLS V2 và bucket riêng tư `tp-evidence`.
- Không kết nối nhầm cơ sở dữ liệu khảo sát TRACEPASS hay website MISA.

## 1. Vận hành HTTP và nhật ký lỗi

- GitHub Actions: `.github/workflows/tracepass-production-health.yml`, chạy mỗi 6 giờ hoặc chạy thủ công. Xác minh HTTP 200 cho trang chủ/trang đăng nhập và API `/api/tracepass-health`. Không đòi khóa bí mật, không đọc chứng từ.
- Probe JSON chỉ trả `service`, `status`, `api`, trạng thái *binding* AI; **không kiểm thử việc gọi mô hình AI, đăng nhập thật, RLS, Storage hay thanh toán**.
- Cloudflare Dashboard → Workers & Pages → Worker `tracepass-eu-ready` → **Observability → Logs / Issues**. Wrangler đã bật `observability.enabled=true`.
- Khi có lỗi: ghi HTTP status, đường dẫn, thời điểm, Worker version; **không ghi JWT, mật khẩu, nội dung PDF hoặc token chia sẻ vào log**.
- Worker Production branch: `deploy/cloudflare-free-tracepass-dec04`. Pages Production branch: `deploy/cloudflare-pages-shortlink-dec04`. Không tráo hai nhánh.
- Nếu Worker deploy lỗi, giữ nguyên bản đang phục vụ và dùng thông tin phiên bản gần nhất để đối chiếu.

## 2. Phiên đăng nhập và phân quyền

- Đăng nhập Supabase Auth, quyền tổ chức từ `tp_members` và chính sách RLS, không đọc role từ URL hoặc `user_metadata`.
- Menu tài khoản: **Đăng xuất thiết bị này** (local) hoặc **Đăng xuất tất cả thiết bị** (global, có xác nhận).
- Với logout toàn thiết bị, refresh token được thu hồi; JWT đã phát hành có thể vẫn hợp lệ cho tới khi hết hạn. Những thao tác nhạy cảm cần xác thực user và RLS phía máy chủ.
- Bài kiểm thử thật cần 4 tài khoản riêng: một SME, một Supplier, một Buyer, một người ngoài tổ chức. Với mỗi vai, xác minh xem được đúng yêu cầu/báo cáo; người ngoài không thấy PDF hoặc dữ liệu. Không gửi mật khẩu vào chat hoặc commit lên GitHub.
- Hiện **chưa có 3 tài khoản độc lập được cấp quyền và chạy E2E trên Production**, nên mục này vẫn thuộc nghiệm thu pilot, không được ghi “đã hoàn tất”.

## 3. Tải PDF riêng tư an toàn

- Trước khi tải: ghi metadata vào `tp_documents` với `allow_sme_review=false`, tạo chính xác một đường dẫn `supplier_org/document_id/file_name`.
- Sau đó mới upload qua Storage RLS bucket `tp-evidence`. Nếu lỗi: hiển thị lỗi rõ ràng và có thể tải lại đúng tệp, đúng record ID trong phiên hiện tại, không tạo bản ghi trùng.
- **Chỉ sau khi Storage xác nhận tệp đã lưu**, Supplier mới có thể gọi `tp_set_document_review_access(...,true)` để cấp quyền SME/QA.
- QA phải mở và kiểm tra đúng tệp, so sánh Buyer thresholds, tự xác nhận. DPP chỉ được công bố khi có kết quả QA đạt và quyền chia sẻ.
- SQL hỗ trợ hủy metadata không có file: `database/2026-12-04_tracepass_ops_upload_safety.sql`. **Đã áp dụng và xác minh trên đúng TRACEPASS Cloud ngày 04/12/2026**: `tp_ops_security_version() = TRACEPASS_OPERATIONS_V1`, vai trò `authenticated` có quyền gọi RPC, `anon` không có quyền. Chức năng hủy chỉ áp dụng metadata thiếu tệp và chưa được QA kiểm tra; chưa có kiểm thử thực tế nhiều tài khoản. Tải lại trong cùng phiên hoạt động độc lập với migration.
- Không có cleanup tự động sau khi trình duyệt đóng đột ngột; cần kiểm tra những metadata thiếu Storage object định kỳ trước khi dùng thật.

## 4. Backup: tách PostgreSQL và bytes của Storage

**Quan trọng:** `pg_dump` sao lưu database và metadata, KHÔNG sao lưu nội dung PDF trong Storage. Phải có *hai* bản sao tách biệt. Supabase Free không bảo đảm có backup tự động; không coi mã nguồn GitHub là bản sao lưu dữ liệu. [Nguồn](https://supabase.com/docs/guides/platform/backups)

Trên **máy tính quản trị được ủy quyền**, có `pg_dump` tương thích phiên bản PostgreSQL:

```sh
# Đặt biến môi trường TRONG MÁY QUẢN TRỊ, không dùng VITE_*, không commit .env.
# TRACEPASS_DATABASE_URL phải là chuỗi kết nối của chính TRACEPASS Cloud.
pg_dump --dbname="$TRACEPASS_DATABASE_URL" \
  --format=custom --no-owner --no-acl \
  --file="tracepass-database-backup.dump"

# Sao lưu bytes của PDF, PNG, JPG riêng tư (yêu cầu quyền quản trị riêng).
# Chỉ chạy lệnh này trên máy quản trị có cài dependency của repository.
node scripts/tracepass-storage-backup.mjs --acknowledge-private-data
```

Với PowerShell Windows: sử dụng biến môi trường `$env:TRACEPASS_DATABASE_URL` cho phần kết nối; công cụ `pg_dump` và Node cần được cài trên máy.

Script Storage yêu cầu `TRACEPASS_SUPABASE_URL`, `TRACEPASS_SUPABASE_SECRET_KEY`, xác minh cả `tp_cloud_ping` và `tp_cloud_security_version` trước khi đọc. Cất file backup vào thư mục riêng với quyền truy cập hạn chế; mã nguồn và logs không được chứa key. Sau khi tạo, **mã hóa và đưa ra thiết bị/bộ lưu trữ an toàn khác**, quy định thời hạn giữ và người có quyền truy cập.

## 5. Khôi phục & kiểm tra tính toàn vẹn

- **KHÔNG chạy restore lên Production như một bài thử.** Chỉ thực hiện trên dự án staging rỗng, riêng biệt; nếu không có quyền tạo staging, chưa thể tuyên bố recovery test đạt.
- Trên staging, nhập DB dump bằng `pg_restore` theo quy trình được nhà cung cấp hỗ trợ, sau đó khôi phục từng file Storage theo manifest trong cùng phiên bản dữ liệu.
- Đối chiếu tổng số tổ chức, thành viên, yêu cầu, tài liệu, đánh giá QA, DPP, AI usage, hàng `tp_audit`; kiểm tra hash SHA-256 file theo `storage-manifest.json`.
- Kiểm tra tài khoản kiểm thử không đọc được chứng từ của nhau và DPP đã thu hồi tiếp tục không thể xem được.
- **Chưa chạy restore thử có xác nhận**. Chỉ được chuyển thành “Đạt” sau khi thực hiện đầy đủ.

## 6. Điều kiện cho người hướng dẫn/chấm thi

- Có thể gửi website và minh họa demo bằng dữ liệu mẫu PO/LOT (không đòi tài khoản).
- Phải giới thiệu là **nguyên mẫu SaaS có tích hợp AI tạo sinh, mô phỏng quy trình**; không tự nhận đã vận hành thương mại, được EU chứng nhận ESPR, hay đã nghiệm thu bảo mật với khách hàng thật.
