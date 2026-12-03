# KỊCH BẢN TRÌNH DIỄN TRACEPASS – BGK

> Tình huống minh họa hoàn toàn giả định, không phải dữ liệu vận hành thật, không phải chứng nhận tuân thủ EU.

## Mở buổi demo
- Từ trang chủ, chọn **Trải nghiệm minh họa** ở nút chính / thanh điều hướng; không cần đăng nhập.
- Bối cảnh: Buyer **Nordic Apparel AB** yêu cầu SME **Vision Textile JSC** làm rõ nguồn dữ liệu cho **PO-45812**, **LOT-2611-A**, sản phẩm **Cotton Basic T-shirt**. Nhà cung cấp **GreenWeave Mill** đang nắm bằng chứng.
- Khẳng định với BGK: TRACEPASS giải quyết bài toán xử lý yêu cầu truy xuất theo đơn hàng và chuẩn bị dữ liệu DPP; hệ thống có phân quyền khi vận hành thật.

## Luồng trình diễn 2–3 phút
1. **Buyer** — chọn tab Khách hàng Buyer, chỉ PO/LOT và những thông tin buyer cần. Đây là một yêu cầu sẵn có, không phải bản ghi gửi thật qua máy chủ.
2. **Supplier** — đổi góc nhìn sang Nhà cung cấp; bấm **Mô phỏng gửi hồ sơ cho SME**. Chỉ mô phỏng thông tin, không tạo PDF thật hoặc xác thực kiểm nghiệm. Thông điệp: dữ liệu quay về đúng lô, đúng tổ chức, đúng yêu cầu.
3. **SME / QA** — hệ thống chỉ cho nút **Mô phỏng QA đối chiếu** khi đã qua bước supplier. Thông điệp: AI không phê duyệt QA thay con người.
4. **Trợ lý soạn thảo** — bấm **Tạo bản nháp minh họa**, chỉ đoạn text có nguồn PO/LOT, kết quả chưa xác nhận và mục còn thiếu. **Không nói đây là mô hình AI tạo sinh thật**: phiên bản hiện tại mới minh họa logic soạn nháp có quy tắc.
5. **DPP / QR** — bấm **Tạo DPP & QR minh họa**, mở trang DPP. Thông điệp: chỉ đưa dữ liệu sản phẩm được cho phép chia sẻ; QR demo là snapshot nhúng URL, chưa có chữ ký server hay đăng ký EU Registry.
- Nhấn **Đặt lại** để quay về tình huống ban đầu trước lượt tiếp theo.

## Vai trò AI tạo sinh đề xuất trong workspace doanh nghiệp SME
- Tóm tắt yêu cầu Buyer và trường PO/LOT, hạn phản hồi, tiêu chí đánh giá.
- Soạn thảo thư phản hồi Buyer từ dữ liệu đã được cấp quyền, trích tên tài liệu và trạng thái đối chiếu.
- Gợi ý trường DPP còn thiếu / mô tả dữ liệu nguồn ở dạng bản nháp có dẫn chứng.
- Đánh dấu thông tin nào thiếu bằng chứng và yêu cầu con người xác nhận.
- AI **không** tự chấm đạt pháp lý EU, không tự sinh số liệu kiểm nghiệm, không tự xác nhận QA, không tự công bố DPP hoặc gửi thư.
- Muốn gọi mô hình thật cần triển khai backend API kín có khóa máy chủ, xác thực tài khoản/tổ chức, kiểm soát phân quyền dữ liệu đầu vào, lưu lịch sử, giới hạn tần suất và thử nghiệm với đầu vào chuẩn trước khi công bố.

## Trường hợp BGK hỏi vì sao chưa có doanh nghiệp thật
Các bản ghi minh họa được cô lập khỏi Cloud. Trong workspace thật, đăng nhập Supabase và RLS đảm bảo mỗi tổ chức chỉ truy cập dữ liệu theo quyền. Đây là bản dựng kiểm chứng logic và trải nghiệm, chưa đại diện cho số doanh nghiệp đang sử dụng hoặc hiệu quả thực tế.

## Chú ý trước khi lên sân khấu
- Mở trước bằng Chromium ở màn hình 1280px hoặc lớn hơn.
- Kiểm tra toàn bộ nút của luồng và QR trên bản preview đã deploy; không dùng đường dẫn PR GitHub để trình diễn thay website.
- Không giới thiệu dịch vụ AI tạo sinh như tính năng live khi chưa có backend.
- Không đưa email, PDF doanh nghiệp thật, mã bí mật hoặc dữ liệu khách hàng vào bản minh họa.
