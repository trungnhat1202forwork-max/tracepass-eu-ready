# TRACEPASS — chuyển từ MVP trình duyệt sang backend đa tổ chức

Ngày rà soát: 03/12/2026. **Chưa triển khai lên Supabase/Lovable production.**

## Tình trạng xác minh

- Lovable project TRACEPASS Ready dùng GitHub trungnhat1202forwork-max/tracepass-eu-ready.
- Lovable Cloud Database: **chưa bật**.
- Supabase API code có fallback xrdqezvcgarzafxosksr.supabase.co; tài khoản connector hiện không có project ID này, nên **chưa thể kiểm tra RLS hoặc coi là backend TRACEPASS được quản trị**.
- Hai project được liệt kê trong connector: tracepass-business-validation (dữ liệu khảo sát) và misa-solution-hub. Không tự ý dùng cho app.
- Phân hệ mới lưu metadata trong localStorage và PDF/ảnh trong IndexedDB. Role switch chỉ là trình diễn UI; chưa có RLS và tài khoản QA/Supplier/Buyer thật.
- QR demo nhúng snapshot được chọn vào URL. Chưa có xác thực máy chủ, chữ ký, hoặc khả năng thu hồi liên kết.

## Kiến trúc mục tiêu

| Nghiệp vụ | Bảng hoặc tài nguyên đề xuất | Quyền |
|---|---|---|
| Tổ chức & người dùng | tp_organizations, tp_memberships | Supabase Auth + membership thực, không dùng user_metadata |
| Sản phẩm | tp_products | Owner org, QA và người được cấp quyền |
| Buyer PO/LOT/deadline | tp_requests, tp_request_checklist | SME sở hữu; buyer chỉ phần được grant |
| Báo cáo ISO, hóa chất, chứng nhận | tp_documents + private Storage | Đính kèm sản phẩm/LOT/report version/hash |
| Đối chiếu QA | tp_qa_reviews | Role QA thật, ghi timestamp và người duyệt |
| Tái sử dụng dữ liệu | tp_access_grants | Product/LOT/recipient/expiry/revocation |
| DPP công bố | tp_dpp_versions | Snapshot bất biến, token ngắn do backend cấp |
| Nhật ký | tp_audit_events | Server append-only, frontend không tự bịa log |

## Phân quyền và an toàn

1. Kết nối **đúng backend TRACEPASS riêng biệt**, không trộn dữ liệu khảo sát hay MISA.
2. Thiết lập Supabase Auth + lời mời thành viên theo org (SME, supplier, buyer, QA). Không tin vai trò do người dùng tự chọn trong browser hoặc raw_user_meta_data.
3. RLS trên mọi bảng thuộc public; Storage private. Buyer không xem báo cáo supplier khi chưa được cấp phép rõ ràng.
4. Chỉ QA đã xác thực mới được duyệt hồ sơ; role trong membership phải được kiểm tra ở máy chủ. Cột approved_by/at, published_by/at, org owner không sửa trực tiếp từ client.
5. Tệp trong private bucket, đường dẫn org-id/document-id/file-name; giới hạn 15 MB, giới hạn MIME, đối chiếu LOT/phiên bản.
6. Tái sử dụng 3 cấp: nội bộ, giữa các yêu cầu cùng org, giữa các org có explicit grant và có thể thu hồi. Lưu audit sự kiện.
7. QR production phải dùng URL ngắn đến bản snapshot được công bố, không chứa mã mẫu nội bộ hay file PDF trong link.
8. Cần test RLS âm tính với ít nhất ba tài khoản ở ba tổ chức khác nhau trước khi go-live.

## Từng bước triển khai

- **Gate A:** Xác định project Supabase riêng (hoặc bật Lovable Cloud bằng chủ sở hữu), cấu hình môi trường, khóa và chính sách lưu trữ; cần xét chi phí.
- **Gate B:** Review schema đề xuất, tạo migration qua CLI chính thức, áp dụng trên môi trường test; chạy Security Advisor.
- **Gate C:** Thêm data adapter & auth vào app, không xóa localStorage ngay; migrate dữ liệu có kiểm soát.
- **Gate D:** Test phân quyền SME/Supplier/Buyer, đồng bộ giữa hai máy, phản hồi PO/LOT, DPP, QR token thật.
- **Gate E:** Duyệt UI/UX rồi mới Publish production.

## Kiểm thử chấp nhận hiện tại

- Browser E2E: tạo yêu cầu PO/LOT mới → tạo hồ sơ ISO → tải PDF → đối chiếu buyer → QA → chứng từ checklist → xuất CSV → DPP versioned → tải PNG QR → giải mã QR → trình duyệt khác mở snapshot đã cho phép.
- Negative cases: thiếu tài liệu không được chốt QA, ISO dưới ngưỡng buyer không được tái sử dụng, DPP bản nháp không thay snapshot đã công bố.
- Cần xác nhận bản Preview Lovable khi đồng bộ commit mới. CI chạy trên môi trường Vite/Node tương tự, **không thay thế kiểm thử máy thật**.

**Chưa có**: xác thực và RLS thực tế; storage multi-device; e-sign; chứng nhận ISO hoặc EU Registry. Không được ghi những tính năng đó là đã hoàn thành.

Nguồn: https://supabase.com/docs/guides/database/postgres/row-level-security
https://supabase.com/docs/guides/storage/security/access-control
