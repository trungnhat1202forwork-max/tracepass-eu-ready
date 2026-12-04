import type { AiContextPack, AiReference } from "./ai-context";

/**
 * Local-only, deterministic failover for jury DEMO when a generative gateway is
 * unavailable. This is explicitly NOT an LLM answer and never calls a server.
 * Never declare evidence authentic, QA completed or EU compliance from metadata.
 */
export function buildDemoRuleGuidance(
  pack: AiContextPack,
  question: string,
): { answer: string; citations: AiReference[] } {
  const q = question.toLocaleLowerCase("vi-VN");
  const dpp = /dpp|hộ chiếu|espr|công bố|qr/.test(q) || pack.focus === "dpp";
  const iso = /iso|qa|kiểm nghiệm|ngưỡng|chứng từ|bằng chứng/.test(q) || pack.focus === "iso";
  const area = dpp ? "DPP" : iso ? "ISO và chứng từ" : "yêu cầu truy xuất";
  const candidates = pack.references.filter(ref =>
    dpp ? ref.kind === "DPP" || ref.kind === "Đối chiếu QA" :
      iso ? ref.kind === "Báo cáo ISO" || ref.kind === "Đối chiếu QA" || ref.kind === "Hạng mục" :
        ref.kind === "Yêu cầu Buyer" || ref.kind === "Hạng mục" || ref.kind === "Đối chiếu QA",
  );
  const citations = (candidates.length ? candidates : pack.references).slice(0, 5);
  const blockers = pack.blockers.length
    ? pack.blockers.slice(0, 5).map((x, i) => `${i + 1}. ${x}`).join("\n")
    : "Chưa phát hiện lỗi chặn từ metadata demo. Điều này không có nghĩa chứng từ đã được xác thực.";
  const detail = dpp
    ? `Tình trạng DPP mẫu: ${pack.summary.dpp}. Chỉ lập phiên bản/công bố sau khi kiểm tra quyền chia sẻ, nguồn dữ liệu và quyết định QA.`
    : iso
      ? `Báo cáo ISO mẫu: ${pack.summary.iso}. Ngưỡng Buyer: ${pack.summary.buyerCriteria}. Trạng thái QA: ${pack.summary.qa}. Cần đọc tài liệu gốc và đối chiếu đúng phương pháp, đúng LOT.`
      : `Checklist mẫu: ${pack.summary.checklist.slice(0, 6).join("; ") || "Chưa có hạng mục"}. Trạng thái QA: ${pack.summary.qa}. Ưu tiên kiểm tra hạn phản hồi và các mục chưa có bằng chứng.`;
  const answer = [
    "[HƯỚNG DẪN THEO QUY TẮC — KHÔNG PHẢI AI TẠO SINH]",
    "",
    `Đang xem: ${area} của ${pack.summary.buyer || "Buyer chưa xác định"}; PO ${pack.summary.po || "chưa có"}, LOT ${pack.summary.lot || "chưa có"}.`,
    `Hạn phản hồi: ${pack.summary.deadline || "chưa có"}; trạng thái: ${pack.summary.status || "chưa xác định"}.`,
    "",
    "Điểm cần xác minh theo dữ liệu demo:",
    blockers,
    "",
    detail,
    "",
    `Hướng xử lý: mở hồ sơ gốc, xác nhận đúng PO/LOT, yêu cầu Supplier bổ sung bằng chứng còn thiếu, sau đó chuyển QA rà soát. Không tự kết luận đạt ISO/ESPR hoặc tự công bố DPP.`,
    "",
    "Đây là gợi ý dự phòng từ metadata mẫu trong trình duyệt khi AI Gateway chưa sẵn sàng, không phải kết quả phân tích tài liệu bằng mô hình tạo sinh.",
  ].join("\n");
  return { answer, citations };
}
