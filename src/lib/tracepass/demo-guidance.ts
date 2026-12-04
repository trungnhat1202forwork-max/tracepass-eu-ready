import type { AiContextPack, AiReference } from "./ai-context";

/**
 * Deterministic, clearly labelled offline assistance, NEVER a generative reply.
 * Unlike the earlier one-size-fits-all checklist, classify the actual user task
 * first and do not switch to a different dossier or invent data.
 */
const HEADER="[HƯỚNG DẪN THEO QUY TẮC — KHÔNG PHẢI AI TẠO SINH]";
const note="Thông tin chỉ dựa trên metadata DEMO, chưa đọc nội dung PDF gốc hay xác thực pháp lý.";
const safety="Không tự kết luận đạt ISO/ESPR hoặc tự công bố DPP khi chưa có xác nhận QA và quyền chia sẻ.";
export type GuidanceIntent="draft"|"missing"|"compare"|"deadline"|"next"|"dpp"|"status"|"unknown";

export function detectGuidanceIntent(question:string):GuidanceIntent{
  const q=question.toLocaleLowerCase("vi-VN").trim();
  if(/(soạn|viết|tạo).{0,35}(email|e-mail|thư|tin nhắn|phản hồi|nháp)|gửi (email|thư)|email/.test(q))
    return "draft";
  if(/thiếu|bổ sung|lỗi|chặn|chưa có|vướng|thiếu sót/.test(q))
    return "missing";
  if(/so sánh|so với|đối chiếu|đạt ngưỡng|ngưỡng buyer|kết quả (?:thử|iso)|tiêu chí|đủ điều kiện|iso.*đạt|qa.*xác nhận|xác nhận.*qa/.test(q))
    return "compare";
  if(/deadline|hạn|quá hạn|khi nào|còn bao lâu/.test(q))
    return "deadline";
  if(/tiếp theo|bước nào|cần làm gì|bây giờ|ưu tiên/.test(q))
    return "next";
  if(/dpp|espr|hộ chiếu|qr|công bố/.test(q))
    return "dpp";
  if(/tiến độ|trạng thái|đã xử lý|đang ở bước/.test(q))
    return "status";
  return "unknown";
}

export function buildDemoRuleGuidance(
  pack:AiContextPack,question:string,
):{answer:string;citations:AiReference[]}{
  const intent=detectGuidanceIntent(question);
  const d=pack.summary;
  const req=pack.references.filter(r=>r.kind==="Yêu cầu Buyer");
  const qa=pack.references.filter(r=>r.kind==="Đối chiếu QA");
  const iso=pack.references.filter(r=>r.kind==="Báo cáo ISO");
  const dpp=pack.references.filter(r=>r.kind==="DPP");
  const todo=pack.references.filter(r=>r.kind==="Hạng mục"&&/chưa|thiếu|chờ/i.test(r.status));
  const cite=(refs:AiReference[])=>[...new Map(refs.map(x=>[x.id,x])).values()].slice(0,5);
  const blockers=pack.blockers.length
    ? pack.blockers.slice(0,6).map((item,i)=>`${i+1}. ${item}`).join("\n")
    : "Chưa thấy lỗi chặn từ metadata; điều này không chứng minh tài liệu gốc đã hợp lệ.";
  const subject=`PO ${d.po||"chưa xác định"}, LOT ${d.lot||"chưa xác định"}`;
  if(!pack.references.length){
    return {answer:`${HEADER}\nKhông tìm thấy hồ sơ phù hợp với mã tham chiếu được yêu cầu. Không tự lấy hồ sơ khác để trả lời. Hãy mở đúng PO/LOT hoặc quay về danh sách yêu cầu.`,citations:[]};
  }
  let body="",citations:AiReference[]=req;
  if(intent==="draft"){
    citations=cite([...req,...qa,...todo]);
    body=`Tiêu đề: Đề nghị bổ sung chứng từ cho ${subject}\n\nKính gửi bộ phận phụ trách Supplier,\n\nĐối với ${subject} thuộc yêu cầu của ${d.buyer||"Buyer"}, doanh nghiệp đề nghị rà soát và bổ sung các nội dung sau:\n${blockers}\n\nHạn phản hồi theo hồ sơ: ${d.deadline||"chưa được cung cấp"}. Vui lòng xác nhận đúng mã LOT, phiên bản báo cáo và quyền chia sẻ trước khi gửi để SME/QA đối chiếu.\n\nTrân trọng,\nBộ phận phụ trách truy xuất TRACEPASS\n\nĐây là bản nháp để người dùng duyệt, chưa tự gửi email.`;
  }else if(intent==="missing"){
    citations=cite([...qa,...todo,...req]);
    body=`Các điểm cần bổ sung của ${subject}:\n${blockers}\n\nHành động: liên hệ đúng bên phụ trách hạng mục còn thiếu, nhận chứng từ đúng LOT rồi chuyển QA kiểm tra.`;
  }else if(intent==="compare"){
    citations=cite([...iso,...qa,...req]);
    body=`Đối chiếu theo dữ liệu ${subject}:\n- Phương pháp/báo cáo: ${d.iso||"chưa có báo cáo xác thực"}.\n- Ngưỡng Buyer: ${d.buyerCriteria||"chưa được cung cấp"}.\n- QA: ${d.qa||"chưa xác nhận"}.\n\nKết luận: dữ liệu demo chưa đủ thay thế kiểm tra bản PDF gốc. Muốn kết luận đạt/chưa đạt từng chỉ tiêu, QA phải xác nhận kết quả theo đúng LOT và phương pháp thử.`;
  }else if(intent==="deadline"){
    citations=cite(req);
    body=`Hạn phản hồi Buyer của ${subject}: ${d.deadline||"chưa được cung cấp"}. Trạng thái hiện tại: ${d.status||"chưa có"}. Không suy đoán số giờ còn lại nếu dữ liệu chưa có thời gian chuẩn xác.`;
  }else if(intent==="next"){
    citations=cite([...qa,...todo,...req]);
    const first=pack.blockers[0];
    body=`Việc cần làm tiếp theo cho ${subject}: ${first?first:"Mở hồ sơ và rà soát checklist theo yêu cầu của Buyer."}\n\nSau khi xử lý, chuyển QA kiểm tra chứng từ gốc và xác nhận quyền chia sẻ trước khi xuất phản hồi.`;
  }else if(intent==="dpp"){
    citations=cite([...dpp,...qa,...req]);
    body=`Tình trạng DPP của ${subject}: ${d.dpp||"chưa được xác định"}.\nTrước khi công bố, cần chứng từ nguồn có quyền, phiên bản dữ liệu đúng và QA xác nhận. DPP mẫu chưa phải bằng chứng tuân thủ ESPR.`;
  }else if(intent==="status"){
    citations=cite([...req,...qa]);
    body=`Tiến độ ${subject}: ${d.status||"chưa xác định"}. Hạn Buyer: ${d.deadline||"chưa có"}. QA: ${d.qa||"chưa xác nhận"}.`;
  }else{
    citations=[];
    body=`Câu hỏi này cần mô hình AI tạo sinh để hiểu đầy đủ ý định. Hiện chỉ có chế độ quy tắc, nên mình không đưa ra checklist chung dễ sai nội dung. Bạn có thể hỏi cụ thể về hồ sơ thiếu gì, ngưỡng ISO, hạn Buyer, DPP hoặc yêu cầu soạn email cho ${subject}.`;
  }
  return {answer:[HEADER,"",body,"",safety,note].join("\n"),citations};
}
