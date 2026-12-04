# TRACEPASS — WEBSITE MINH HỌA CHO GIẢNG VIÊN (04/12/2026)

**Link truy cập:** https://tracepass-eu-ready.pages.dev/

**Giới thiệu:** TRACEPASS là nguyên mẫu nền tảng B2B SaaS phục vụ doanh nghiệp dệt may Việt Nam xử lý yêu cầu truy xuất của Buyer, phối hợp Supplier và tổ chức bằng chứng để hướng tới hộ chiếu số sản phẩm (DPP) theo định hướng minh bạch và thương mại điện tử bền vững. Thông điệp: **To local – Go global**.

## Hai phân hệ nghiệp vụ cốt lõi

1. **Quản lý và phản hồi yêu cầu truy xuất:** Buyer/PO/LOT/deadline → SME tiếp nhận → Supplier cung cấp chứng từ → QA đối chiếu kết quả thử nghiệm ISO 105-C06 với ngưỡng cụ thể của Buyer → chuẩn bị phản hồi.
2. **Tạo và quản lý DPP:** tái sử dụng thông tin/bằng chứng đã được cho phép, kiểm tra điều kiện công bố và tạo phiên bản DPP/QR có thể thu hồi.

**Hạ tầng dùng chung:** ba workspace SME, Supplier, Buyer; phân quyền theo tổ chức, mã LOT và quyền cung cấp/chia sẻ bằng chứng. AI tạo sinh hỗ trợ đặt câu hỏi về hồ sơ đã chọn, soạn email phản hồi và giải thích công việc tiếp theo; AI **không tự duyệt QA, gửi cho Buyer hoặc chứng nhận tuân thủ EU**.

## Gợi ý cách trải nghiệm cho giảng viên (không cần đăng ký)

1. Mở **Trang chủ** để xem sơ đồ các mắt xích phối hợp Buyer–Supplier–QA–DPP.
2. Chọn **Trải nghiệm SaaS với dữ liệu mẫu** hoặc **Xem quy trình**.
3. Theo dõi **quy trình chính 6 bước** từ yêu cầu Buyer tới hồ sơ DPP.
4. Xem lần lượt **Doanh nghiệp SME**, **Nhà cung cấp Supplier**, **Khách hàng Buyer** để thấy quyền và nhiệm vụ khác nhau.
5. Vào hai phân hệ ngang cấp: **01 · Yêu cầu truy xuất** và **02 · Hộ chiếu DPP**.
6. Vào **Trợ lý AI doanh nghiệp** và hỏi: “Soạn email cho Supplier yêu cầu bổ sung báo cáo ISO đúng LOT trước hạn Buyer.” Hoặc: “PO-45812, LOT-2611-A cần làm gì tiếp theo và chứng từ nào đang thiếu?”.
7. Xem nguồn trích dẫn; dữ liệu hiện trên màn hình demo **là dữ liệu mô phỏng**, không phải dữ liệu doanh nghiệp/pilot thật.

## Phạm vi triển khai và giới hạn cần nêu minh bạch

- Ứng dụng đang được triển khai bằng Cloudflare Workers + Pages, có giao diện trình duyệt, demo 6 bước và tích hợp Cloudflare Workers AI.
- TRACEPASS Cloud có đăng nhập Supabase Auth và phân quyền RLS V2; cơ sở dữ liệu có cấu trúc phục vụ SME/Supplier/Buyer, PDF riêng tư và DPP có phiên bản.
- **Chưa có bằng chứng thử nghiệm đầu cuối với ba doanh nghiệp độc lập trên Production; chưa có khách hàng trả phí thật; chưa nghiệm thu phục hồi backup.** Các kết quả demo không được xem là hiệu quả pilot đã chứng minh.
- DPP hiện là **nguyên mẫu định hướng ESPR**; không phải chứng chỉ, đăng ký hoặc cam kết đáp ứng đầy đủ yêu cầu pháp luật EU.
- ISO 105-C06 là phương pháp thử, không phải “chứng chỉ ISO”; đánh giá phải dựa trên tiêu chí Buyer và người kiểm tra.
- Ba gói dự kiến theo mô hình kinh doanh nhóm: Starter 1,45 triệu đồng/tháng; Professional 2,99 triệu/tháng; Premium 4,59 triệu/tháng. **Website chưa tích hợp thanh toán thuê bao thật.**

**Mục đích gửi giảng viên:** minh họa tính khả thi kiến trúc sản phẩm, giá trị sử dụng dự kiến và quy trình phối hợp có phân quyền; KHÔNG trình bày đây là nền tảng thương mại đã hoàn tất mọi kiểm định.
