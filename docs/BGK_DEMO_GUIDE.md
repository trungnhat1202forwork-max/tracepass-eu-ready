# KỊCH BẢN BGK – TRACEPASS SAAS CÓ QUY TRÌNH VÀ ISO

**Thời điểm:** Bản nâng cấp tháng 12/2026. **Phạm vi:** Tình huống minh họa độc lập với Supabase Cloud.

## 1. Định vị chuẩn
TRACEPASS là nền tảng B2B SaaS dành cho doanh nghiệp dệt may Việt Nam hướng đến thị trường EU, có **hai phân hệ ngang cấp**:
1. Quản lý và phản hồi yêu cầu truy xuất theo Buyer/PO/LOT/deadline;
2. Tạo và quản lý Hộ chiếu số sản phẩm DPP theo ESPR theo giai đoạn.

**Lớp vận hành chung:** cổng Buyer–SME–Supplier; kho dữ liệu; quyền chia sẻ theo tổ chức và LOT; tái sử dụng thông tin có kiểm soát; phiên bản và dấu vết. Sơ đồ 5 mắt xích trên trang chủ **giữ nguyên**.

## 2. Kịch bản thao tác trên website gốc

Từ **https://tracepass-eu-ready.lovable.app** bấm **Trải nghiệm SaaS với dữ liệu mẫu** hoặc **Thử TRACEPASS**; hệ thống mở **/quy-trinh** và bật kho demo chỉ lưu trên trình duyệt. Bấm **Khôi phục dữ liệu demo** trước buổi thuyết trình nếu có thao tác cũ.

| Bước | Nhân sự trong kịch bản | Thao tác | Kết quả cần nhìn thấy |
|---|---|---|---|
| 1. Tiếp nhận yêu cầu | Buyer → SME | Nordic Apparel AB yêu cầu truy xuất PO-45812, LOT-2611-A; đặt hạn 24/48 giờ theo Buyer | Hạn tính theo yêu cầu, không đánh đồng với giờ công |
| 2. SME phân công | SME + Kho + QA | Xem RACI; tạo & đính kèm **phiếu xuất kho mẫu có watermark** | Một mục dữ liệu nguồn đã có tệp trên trình duyệt |
| 3. Supplier gửi hồ sơ | GreenWeave | Nhập LOT, tiêu chí Buyer; cấp quyền chia sẻ theo LOT; nộp ISO 105-C06 và nguồn sợi | Tệp PNG demo có watermark được lưu cục bộ, chờ QA |
| 4. QA kiểm tra ISO | SME / QA | Đối chiếu **thay đổi màu 4, dây màu cotton 4–5** với ngưỡng Buyer do chính người dùng nhập | Hiển thị đạt/chưa đạt tiêu chí Buyer; **sai LOT phải bị chặn** |
| 5. Phản hồi Buyer | SME → Buyer | QA xác nhận dữ liệu *giả lập*, xuất phản hồi mẫu | Tệp TXT có dấu demo; chưa gửi email thật |
| 6. DPP | SME | Kiểm tra quyền tái sử dụng, tạo DPP nguyên mẫu, mở QR | DPP có cấu trúc sản phẩm, quyền, snapshot, phiên bản và mã QR |

Chuyển qua **/tong-quan** để xem dashboard SME; **/cong-nha-cung-cap** để xem nhiệm vụ Supplier; **/cong-khach-hang** để xem Buyer chỉ thấy thông tin được công bố. Các giao diện dùng **cùng kho demo**.

## 3. Hai minh chứng nên trình bày để phản biện

**Thử sai LOT:** Ở bước 3 nhập `LOT-TEST-WRONG` rồi nộp. Ở bước 4, nút QA phải bị chặn và chỉ ra lỗi mã LOT. Sửa lại `LOT-2611-A` trước khi tiếp tục.

**Thử ngưỡng Buyer quá cao:** Ở bước 3 thay `Thay đổi màu >= 4` thành `Thay đổi màu >= 5`. Kết quả mẫu 4 sẽ không đạt tiêu chí Buyer, không cho phép QA xác nhận. Đây là bằng chứng tính năng kiểm tra dữ liệu, không phải chứng nhận phòng thử nghiệm.

## 4. ISO trong TRACEPASS

- **ISO 105-C06:2010:** phương pháp thử độ bền màu khi giặt. Nguyên mẫu hỗ trợ parse và so sánh hai chỉ tiêu **với ngưỡng Buyer**. QA vẫn phải xem báo cáo gốc, phương pháp, LOT, mã mẫu, phòng thử, phiên bản và xác nhận.
- **ISO 105-X12:2016:** phương pháp thử độ bền màu khi ma sát.
- **ISO 105-E04:2013:** phương pháp thử độ bền màu với mồ hôi.
- **ISO 9001:2026:** tiêu chuẩn hệ thống quản lý chất lượng.
- **ISO 14001:2026:** tiêu chuẩn hệ thống quản lý môi trường.

Ba tiêu chuẩn còn lại mới có khả năng tạo hồ sơ tham chiếu, chưa tự đánh giá. Không gọi việc nhập tên ISO là “chứng nhận ISO”. Nguồn: ISO chính thức.

## 5. Cơ chế tái sử dụng có quyền

**Cấp 1:** trong cùng doanh nghiệp, từ yêu cầu truy xuất sang DPP. **Cấp 2:** giữa các yêu cầu, chỉ khi phạm vi/LOT/phiên bản phù hợp. **Cấp 3:** giữa các doanh nghiệp, có quyền từ Supplier và giới hạn truy cập. Hiệu ứng mạng lưới là **tiềm năng có điều kiện**, chưa phải thành tựu đo được.

## 6. Giới hạn khoa học & pháp lý bắt buộc

- Tất cả tổ chức, mã số, ảnh báo cáo, trạng thái QA trong demo đều **giả định**, không phải hồ sơ công ty thật.
- Tệp watermark trong IndexedDB không được coi là kết quả phòng thử, không công bố thành “đã kiểm định”.
- ISO 105 là **phương pháp thử**, không phải bảo đảm tuân thủ ESPR/DPP.
- Theo trang thông tin Ủy ban châu Âu, văn bản chuyên ngành DPP dệt may hiện **dự kiến Q4/2027**. Vì vậy DPP hiện tại là nguyên mẫu, không có xác nhận đăng ký EU Registry.
- **Trợ lý AI** trong SME vẫn mới soạn nháp bằng quy tắc; chưa tích hợp LLM thật và không tự quyết định QA.
- KPI 5–7 doanh nghiệp pilot: thời gian phản hồi, giờ công, tỷ lệ đúng hạn, tỷ lệ hoàn chỉnh lần đầu, số lượt yêu cầu bổ sung, tỷ lệ dữ liệu có thể dùng lại. Chỉ trình bày là **sẽ đo**.

## 7. Nguồn nội dung và nguyên tắc sản phẩm

Kiến trúc và nghiệp vụ được phát triển từ thảo luận nhóm TRACEPASS, bài phân tích quy trình thực tế Hachiba/Dệt May 29/3 của Phạm Thị Yến Nhi (2025), và các nguồn ISO/Ủy ban châu Âu. Không dùng thông tin nội bộ khóa luận trong dữ liệu demo thật hoặc công bố rộng nếu chưa có sự cho phép.

Website chính thức cần được thử sau merge và Publish. GitHub CI xanh **không tự chứng minh** phân quyền Supabase thật hoạt động với nhiều tổ chức.
