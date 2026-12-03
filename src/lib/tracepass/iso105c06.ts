/**
 * TRACEPASS · ISO 105-C06:2010 — kiểm tra ngưỡng BUYER, không chứng nhận ISO/EU.
 * Không diễn giải kết quả khi không đọc được hai chỉ tiêu có nhãn rõ ràng.
 * Không thay thế kiểm tra báo cáo gốc, mã mẫu, phiên bản, điều kiện thử hoặc xác nhận của QA.
 */
export type IsoAssessment = {
  status: "thiếu dữ liệu" | "cần xem lại" | "đạt tiêu chí buyer" | "không đạt tiêu chí buyer";
  reasons: string[];
  metrics: { label: string; actual: number; minimum: number; meets: boolean }[];
};

export function parseIsoGrade(text: string): number | null {
  const input = text.trim().replace(",", ".");
  const single = input.match(/^([1-5])(?:\.(5))?$/);
  if (single) {
    const n = Number(single[1]) + (single[2] ? 0.5 : 0);
    return n <= 5 ? n : null;
  }
  const range = input.match(/^([1-5])\s*[-–]\s*([1-5])$/);
  if (range) {
    const a = Number(range[1]);
    const b = Number(range[2]);
    return b === a + 1 ? (a + b) / 2 : null;
  }
  return null;
}

const descriptors = [
  { label: "Thay đổi màu", keywords: /(?:thay đổi màu|colour change|color change)/i },
  { label: "Dây màu", keywords: /(?:dây màu(?: cotton)?|staining(?: cotton)?)/i },
] as const;

function findGrade(text: string, keywords: RegExp, criteria: boolean): number | null {
  const parts = text.split(/[;·\n]+/).map((p) => p.trim());
  const fragment = parts.find((p) => keywords.test(p));
  if (!fragment) return null;
  const marker = criteria
    ? fragment.match(/(?:>=|≥)\s*([1-5](?:[.,]5|\s*[-–]\s*[1-5])?)/)
    : fragment.match(/[:=]\s*([1-5](?:[.,]5|\s*[-–]\s*[1-5])?)/);
  return marker?.[1] ? parseIsoGrade(marker[1]) : null;
}

export function assessIso105C06(result: string, buyerCriteria: string): IsoAssessment {
  if (!result.trim() || !buyerCriteria.trim()) {
    return { status: "thiếu dữ liệu", reasons: ["Cần nhập kết quả thử và ngưỡng chấp nhận của buyer."], metrics: [] };
  }
  const metrics: IsoAssessment["metrics"] = [];
  const missing: string[] = [];
  for (const d of descriptors) {
    const actual = findGrade(result, d.keywords, false);
    const minimum = findGrade(buyerCriteria, d.keywords, true);
    if (actual === null || minimum === null) {
      missing.push("Không đọc được kết quả hoặc ngưỡng buyer cho chỉ tiêu " + d.label.toLowerCase() + ".");
      continue;
    }
    metrics.push({ label: d.label, actual, minimum, meets: actual >= minimum });
  }
  if (missing.length) return { status: "cần xem lại", reasons: missing, metrics };
  const failed = metrics.filter((m) => !m.meets);
  if (failed.length)
    return { status: "không đạt tiêu chí buyer", reasons: failed.map((m) => m.label + ": " + m.actual + " thấp hơn ngưỡng buyer " + m.minimum + "."), metrics };
  return {
    status: "đạt tiêu chí buyer",
    reasons: ["Hai chỉ tiêu đã đối chiếu với ngưỡng do buyer cung cấp. QA vẫn phải xác minh tính xác thực và phạm vi báo cáo."],
    metrics,
  };
}
