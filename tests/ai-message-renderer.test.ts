import {expect,test} from "bun:test";
import {parseAiMessageMarkdown} from "../src/components/tracepass/AiMessageContent";

const realExample=`Đối với PO-45812, LOT-2611-A, các việc cần làm tiếp theo:

| Chứng từ còn thiếu | Người phụ trách | Mức độ ưu tiên | Mã nguồn |
|---|---|---|---|
| Phiếu xuất kho vải theo LOT | Kho | Cao | [CT-TR-0001-c2] |
| Khai báo nguồn sợi | Mua hàng | Trung bình | [CT-TR-0001-c3] |

**Hành động:** Liên hệ Kho trước khi QA đối chiếu.`;

test("AI response renders business priority matrix as a table, never raw pipes",()=>{
  const blocks=parseAiMessageMarkdown(realExample);
  const table=blocks.find(b=>b.kind==="table");
  expect(table?.kind).toBe("table");
  if(table?.kind!=="table")throw new Error("Expected table");
  expect(table.headers).toEqual(["Chứng từ còn thiếu","Người phụ trách","Mức độ ưu tiên","Mã nguồn"]);
  expect(table.rows).toHaveLength(2);
  expect(table.rows[0]).toEqual(["Phiếu xuất kho vải theo LOT","Kho","Cao","[CT-TR-0001-c2]"]);
  expect(blocks.at(-1)).toMatchObject({kind:"paragraph",text:"**Hành động:** Liên hệ Kho trước khi QA đối chiếu."});
});

test("AI response renders markdown bullet lists and headings separately",()=>{
  const blocks=parseAiMessageMarkdown("### Căn cứ\\n\\n- Ngưỡng Buyer chưa có\\n- Chứng từ chưa được QA duyệt\\n\\n**Kết luận:** Chưa đủ.");
  expect(blocks.map(b=>b.kind)).toEqual(["heading","list","paragraph"]);
  const list=blocks[1];
  expect(list?.kind).toBe("list");
  if(list?.kind==="list")expect(list.items).toHaveLength(2);
});

test("AI content treats HTML as untrusted text, never a parsed HTML block",()=>{
  const blocks=parseAiMessageMarkdown("<script>alert('x')</script>\\n\\n| A | B |\\n|---|---|\\n| <img src=x onerror=alert(1)> | plain |");
  expect(blocks[0]).toEqual({kind:"paragraph",text:"<script>alert('x')</script>"});
  expect(blocks[1]?.kind).toBe("table");
});
