# TRACEPASS — SaaS Cloud release checklist (04/12/2026)

## Phạm vi

Trang chính: https://tracepass-eu-ready.pages.dev/  
Cloudflare Pages `tracepass-eu-ready` chỉ là gateway; Cloudflare Worker `tracepass-eu-ready` phục vụ SSR/API.  
Production Worker branch: `deploy/cloudflare-free-tracepass-dec04`; Pages branch: `deploy/cloudflare-pages-shortlink-dec04`.  
Ứng viên thay đổi mã nguồn trước khi quảng bá: `release/tracepass-saas-final-hardening-dec04`.

**Không** xóa bản demo, không di chuyển cơ sở dữ liệu, không đặt `service_role`/secret trong `VITE_*`, không sử dụng project khảo sát `tracepass-business-validation` hoặc MISA.

## Database đúng dự án

Lovable project: `2292569a-97a5-4139-bb71-67625e071e18`, Supabase stack enabled.  
Audit trước khi vá ngày 04/12/2026:
- `tp_orgs`, `tp_members`, `tp_requests`, `tp_documents`, `tp_buyer_inquiries`, `tp_qa_reviews`, `tp_dpp_publications`, `tp_invites`, `tp_audit` đều có RLS.
- Có `tp_cloud_ping` V1; chưa có `tp_cloud_security_version` V2 hoặc `tp_set_document_review_access`.
- Chính sách tạo chứng từ cũ sai: `r.supplier_org_id = r.supplier_org_id`, `r.lot = r.lot` (phép tự so sánh, không kiểm tra Supplier/LOT của chứng từ).
- Có một tài khoản Auth đã xác nhận email; chưa có tổ chức, thành viên, yêu cầu hoặc chứng từ thực.

Bản SQL `database/2026-12-04_tracepass_tenant_security.sql` **đã được gửi và Lovable query_database trả về `rows: []` mà không báo lỗi**. Tuy nhiên truy vấn xác minh ngay sau đó bị Lovable Free báo **database action limit reached** (truy vấn không thực thi). Không tuyên bố migration đã nghiệm thu cho đến khi query kiểm tra thực sự thành công.

### SQL xác minh chỉ đọc — thực hiện đúng database TRACEPASS

```sql
SELECT public.tp_cloud_ping() AS cloud,
       public.tp_cloud_security_version() AS tenant_security;
-- Kỳ vọng TRACEPASS_CLOUD_V1, TRACEPASS_CLOUD_V2_RLS

SELECT policyname, with_check
FROM pg_policies
WHERE schemaname='public' AND tablename='tp_documents'
  AND policyname='tp_doc_create';
-- Phải có r.supplier_org_id = public.tp_documents.supplier_org_id
-- và r.lot = public.tp_documents.lot; không có tautology.

SELECT p.proname, has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_can_call
FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname='public'
  AND p.proname IN ('tp_set_document_review_access','tp_review_iso','tp_cloud_security_version');
```

### Auth redirect URL

Trong cấu hình Auth của **đúng TRACEPASS Cloud**, cho phép:
- Site URL: `https://tracepass-eu-ready.pages.dev`
- Redirect URL: `https://tracepass-eu-ready.pages.dev/dang-nhap`
- Recovery URL: `https://tracepass-eu-ready.pages.dev/dang-nhap?mode=recover`
- Nếu cần email validation với query khác, thêm path chính xác theo tài liệu.

Tham khảo https://supabase.com/docs/guides/auth/redirect-urls . Cấu hình Auth URL không thể xác nhận/chỉnh từ GitHub.

## Chức năng bắt buộc cần nghiệm thu với người dùng thật

1. Đăng nhập bằng tài khoản đã xác nhận email; không dùng fake user hoặc role qua URL.
2. Đăng ký người mới, xác nhận email, đăng nhập; khôi phục mật khẩu qua email; không nhận mật khẩu từ người dùng trong chat.
3. Tạo một SME, một Supplier, một Buyer bằng các tài khoản riêng; owner được tạo qua trigger `tp_private.add_owner`; chỉ xem tổ chức mình đã gia nhập.
4. Mời thành viên bằng liên kết 7 ngày; email khác với email được mời phải bị từ chối; QA không tự cấp quyền.
5. Buyer tạo PO/LOT → SME tiếp nhận → giao Supplier → Supplier tải lên PDF thật, chọn chia sẻ hoặc giữ riêng → QA mở PDF, xác nhận → SME tạo DPP → Buyer mở URL công khai.
6. Supplier thu hồi đồng ý chia sẻ → SME không còn xem file; các DPP công khai liên quan phải bị thu hồi.
7. Không thuộc tổ chức không xem được API, dữ liệu, private Storage hay tài liệu.
8. Dữ liệu DEMO Vision Textile / GreenWeave không được ghi vào Cloud thật; thoát DEMO vẫn đưa về Auth.

## Những điều KHÔNG được đánh đồng với bản SaaS đã hoàn thiện

- Giao diện đã hiển thị không chứng minh tính toàn vẹn của toàn bộ luồng dữ liệu thật.
- Thời điểm ghi checklist: **chưa có E2E nhiều tài khoản trên production**.
- AI DEMO sử dụng gợi ý theo quy tắc nếu Gateway không có credits — **không gọi đó là AI tạo sinh**.
- AI Cloud có bảng quota/consent riêng `database/2026-12-04_tracepass_ai_commercial.sql`; chưa xác minh đã áp dụng, và `LOVABLE_API_KEY` của Cloudflare không được cấp. Không gọi tính năng AI Cloud là đã kích hoạt.
- Billing/thuê bao Starter / Professional / Premium chưa kết nối nhà cung cấp thanh toán hoặc gia hạn thực tế.

## Triển khai không phá bản đang chạy

1. Sửa và chạy CI trên nhánh `release/tracepass-saas-final-hardening-dec04`.
2. Chỉ cập nhật `deploy/cloudflare-free-tracepass-dec04` (Worker) khi bộ test TypeScript, workflow demo, RLS contract, Auth UI và các đường dẫn qua SSR xanh.
3. Pages gateway giữ nguyên nhánh `deploy/cloudflare-pages-shortlink-dec04`; không build Vite full trên Pages.
4. Khi Worker production mới Ready, dùng tài khoản thật thử end-to-end. Nếu chưa kiểm chứng, giữ nguyên trạng thái candidate.
5. Khi rollback, trả Worker branch về commit đã kiểm chứng; database RLS V2 không tự rollback vì bản vá đóng lỗ hổng.
