# TRACEPASS – Cổng nghiệm thu SaaS thương mại

**Ngày đánh giá:** 04/12/2026. **Mục tiêu:** đạt ít nhất 8/10 theo tiêu chí kiểm chứng, không dùng điểm tự đánh giá để tuyên bố đã có khách hàng thật.

## Tình trạng triển khai

- App hiện hữu có DEMO SaaS hoạt động, Buyer–SME–Supplier, PO/LOT, ISO 105-C06, QA, DPP và hỏi–đáp tạo sinh.
- Cloud thật là dự án Lovable/Supabase riêng (không phải `tracepass-business-validation` hoặc `misa-solution-hub`).
- 04/12/2026: đọc chỉ metadata Cloud và 0 tổ chức / 0 yêu cầu / 0 chứng từ thật. Chưa kiểm thử phân quyền trên hai tổ chức có tài khoản hoạt động.
- Phát hiện chính sách `tp_doc_create` cũ có điều kiện `r.supplier_org_id=r.supplier_org_id` và `r.lot=r.lot` (tautology). Khắc phục bằng file `database/2026-12-04_tracepass_tenant_security.sql`.
- **CHƯA ÁP DỤNG MIGRATION**: công cụ Lovable Cloud báo hết hạn mức database actions; không có quyền áp dụng vào database qua Supabase kết nối (kết nối Supabase bên ngoài chỉ hiển thị hai dự án KHÁC). Không được dùng dự án khảo sát làm backend TRACEPASS app.
- Mọi chức năng Cloud cần marker `tp_cloud_security_version() = 'TRACEPASS_CLOUD_V2_RLS'`. Nếu thiếu marker, login/Cloud AI phải **chặn** và hướng người dùng tới demo, không bỏ qua.
- Migration AI `database/2026-12-04_tracepass_ai_commercial.sql` thêm consent, quota tháng theo tổ chức, lưu bản nháp để QA duyệt, theo vai trò.

## Hai migration cần áp dụng theo đúng thứ tự

1. `database/2026-12-04_tracepass_tenant_security.sql`
   - vá RLS chứng từ đúng Supplier/LOT/request;
   - QA chỉ tự so ngưỡng ISO 105-C06, không áp sai cho ISO 9001/14001;
   - phát hành marker Cloud security V2.
2. `database/2026-12-04_tracepass_ai_commercial.sql`
   - `tp_ai_settings`: sự đồng ý sử dụng AI và riêng sự đồng ý gửi text PDF;
   - `tp_ai_usage` và RPC `tp_ai_reserve`: atomic monthly tenant limit;
   - `tp_ai_drafts`, `tp_ai_review_draft`: tạo bản nháp, QA duyệt/từ chối, RLS;
   - trigger/audit trên `tp_audit` có sự kiện consent và QA.

Không tạo migration trên dự án MISA hoặc dự án khảo sát. Chỉ chạy trên Cloud project liên kết trực tiếp với TRACEPASS. Sao lưu schema trước khi áp dụng. Không bật bản thương mại nếu không có quyền truy cập database chính xác.

## Vận hành AI Cloud

1. Người dùng đăng nhập bằng Auth, thuộc tổ chức SME đã được cấp quyền và chọn yêu cầu có PO/LOT.
2. Server gọi `auth.getUser(jwt)` **mỗi request** và dùng Supabase client mới gắn JWT; truy vấn data qua RLS. Không nhận JSON context từ trình duyệt trong nhánh Cloud.
3. Chủ tổ chức/admin tự bật AI. AI mặc định TẮT; không thu thập nội dung PDF khi chưa có cờ opt-in riêng.
4. Chỉ tài liệu PDF được Supplier cấp quyền, khớp yêu cầu và người dùng chủ động chọn mới được đọc; giới hạn 4 MB và tối đa 12 trang; không OCR ảnh; không lưu toàn văn PDF vào database AI.
5. AI đưa gợi ý/cảnh báo, nguồn ID và liên kết tới hồ sơ; không xác nhận ISO, QA hoặc tự gửi Buyer.
6. Người dùng lưu nháp `proposed`; QA/owner/admin xét duyệt qua RPC; chỉ thay đổi trạng thái nháp, **không tự gửi email/đăng DPP**.
7. Plan `trial` mặc định 25 câu/tháng; Starter 100, Professional 500, Premium 1.500 là **hạn mức thử nghiệm để cấu hình sản phẩm, chưa phải cam kết thương mại**. Gói có phí chỉ có hiệu lực nếu người quản trị cập nhật status active sau hợp đồng. **Chưa tích hợp cổng thanh toán**.
8. Khi ngưng opt-in, các lần gửi AI mới bị chặn. Đang xử lý bảo lưu lịch sử audit cần quy định thời hạn xóa theo hợp đồng.

## Bảng nghiệm thu 8/10

| Tiêu chí | Trọng số | Điều kiện nghiệm thu bắt buộc |
|---|---:|---|
| Tenant isolation và RLS | 2.0 | **2 tổ chức SME + 2 Supplier**; 0 đọc/ghi chéo, đúng LOT; phải có kiểm thử thật |
| Auth và quyền vai trò | 1.5 | Email/magic link hoạt động; QA/admin/member phân biệt; khóa sau bị thu hồi quyền |
| PDF + nguồn kiểm chứng | 1.5 | PDF text 4MB/12 trang, citations đúng trang; nhầm LOT bị báo; file ảnh scan không bị bịa kết quả |
| Quy trình QA/Buyer/DPP | 1.5 | SME tạo nháp, QA duyệt, không thể bỏ qua phê duyệt; export/DPP chỉ theo nghiệp vụ |
| Hạn mức + chi phí AI | 1.0 | test đồng thời >quota, phân biệt plan; vận hành có cảnh báo gần hết hạn mức |
| Audit và giám sát | 1.0 | sự kiện auth, AI consent, quota, QA, DPP, thông báo lỗi và thống kê |
| Vận hành pháp lý/khôi phục | 1.0 | Backup/restore thử nghiệm, DPA, phân quyền xóa dữ liệu, incident response |
| Pilot với SME | 0.5 | ít nhất 5 SME dùng thử, đo thời gian phản hồi, giờ công, tỉ lệ thiếu/sai lần đầu |

**Không công bố điểm 8/10 trước khi:** 1) migrations áp dụng; 2) auth & multi-tenant E2E xanh; 3) email provider hoạt động; 4) backup, DPA và billing được xác nhận. Điểm code review không thay thế doanh thu/pilot.

## Giới hạn chính xác

- ISO 105-C06:2010 là phương pháp thử; mô hình không cấp chứng nhận ISO.
- EU ESPR/DPP dệt may: chưa thể công bố hệ thống đã tuân thủ hoặc được đăng ký EU.
- Trích xuất lớp văn bản PDF không tương đương OCR, kiểm tra chữ ký, kiểm tra chứng nhận thật hoặc đọc chính xác bảng.
- Kết quả AI cần QA duyệt; không tự kết luận hồ sơ tuân thủ.
- Trong demo, metadata do trình duyệt cung cấp là giả lập; trong Cloud cần xác minh trên server.
- Mọi số liệu ROI/hiệu suất pilot (thời gian phản hồi, giảm giờ công, giảm thiếu chứng từ) chưa được đo thực tế.

## Bản vá dứt điểm UI/nguồn chứng từ (04/12/2026)

- Trạng thái AI Cloud được tách theo `orgId/requestId/userId`. Đổi tổ chức hoặc đăng xuất sẽ huỷ giao diện và nội dung AI cũ; lỗi tải dữ liệu cũng xoá ngữ cảnh cũ.
- Menu Cloud thống nhất giữa SME, Supplier, Buyer và AI Cloud. Truy cập Cloud từ chế độ DEMO tự xóa cờ demo, không mở nhầm workspace cục bộ.
- Trợ lý AI xuất hiện trực tiếp trong chi tiết PO/LOT; tệp nguồn được mở bằng `POST /api/tracepass-ai-document` với Bearer JWT, RLS và kiểm tra Supplier/LOT; không trả signed URL công khai.
- Với trích dẫn PDF, AI mở chính xác trang bằng fragment `#page=N` trong bản xem riêng tư. Chỉ đọc PDF dưới 4MB; không xác thực chữ ký hoặc kiểm định phòng thử.
- Nguồn metadata khác dẫn về đúng hồ sơ Cloud kèm anchor; QA xem toàn bộ nội dung và các mã nguồn, không chỉ bản rút gọn.
- Người tạo không được tự **duyệt** bản nháp AI; bản nháp không có nguồn hoặc dựa trên chứng từ Supplier thu hồi không được duyệt. Bảng AI giới hạn 25 nguồn trên một bản nháp.
- Đã kiểm thử build, TypeScript, Bun và Playwright trên sandbox; tuy vậy **chưa có kiểm thử đa tổ chức thật do Cloud database chưa được migration**.

## Nghiệm thu kỹ thuật

- `bun install --frozen-lockfile`, `bun run build`, `bunx tsc --noEmit`, unit test & Playwright.
- Không lộ service role key hoặc prompt chứa dữ liệu doanh nghiệp qua logs.
- Thử endpoint `/api/tracepass-ai-live` thiếu Bearer/Org => 401/400; token bị thu hồi => 401; cross-org => 403; dữ liệu chưa đồng ý => 403.
- Sau khi áp dụng SQL, bắt buộc kiểm tra `SELECT public.tp_cloud_security_version()`, `pg_policies` và thử upload từ Supplier sai LOT trước khi publish website.
- Giữ site demo trên nhánh chính và đối chiếu UI/UX trước khi merge; không thay Supabase schema trước khi kiểm chứng backup.
