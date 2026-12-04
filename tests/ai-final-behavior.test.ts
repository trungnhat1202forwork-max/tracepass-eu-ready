import {test,expect} from "bun:test";
import {seedWorkspace} from "../src/lib/tracepass/workspace";
import {buildAiContextPack} from "../src/lib/tracepass/ai-context";
import {buildDemoRuleGuidance,detectGuidanceIntent} from "../src/lib/tracepass/demo-guidance";
import {
  callDemoGenerativeAi,extractGenerativeText,GenerativeProviderError,
} from "../src/lib/tracepass/ai-provider-server";
import {demoAnswerContract} from "../src/routes/api.tracepass-ai";

test("Question intent overrides topic: composing a supplier email must yield an email, not a generic ISO checklist",()=>{
  const pack=buildAiContextPack(seedWorkspace(),"iso","ev-c06-001");
  const question="Soạn email đề nghị Supplier bổ sung chứng từ ISO đúng LOT trước deadline Buyer";
  expect(detectGuidanceIntent(question)).toBe("draft");
  const output=buildDemoRuleGuidance(pack,question);
  expect(output.answer).toContain("Tiêu đề:");
  expect(output.answer).toContain("Kính gửi");
  expect(output.answer).toContain("KHÔNG PHẢI AI TẠO SINH");
  expect(demoAnswerContract(question)).toContain("SOẠN VĂN BẢN");
});

test("Unknown questions do not receive a canned irrelevant compliance checklist",()=>{
  const pack=buildAiContextPack(seedWorkspace(),"iso","ev-c06-001");
  const result=buildDemoRuleGuidance(pack,"Bạn giải thích mô hình ngôn ngữ lớn hoạt động như thế nào?");
  expect(detectGuidanceIntent("Bạn giải thích mô hình ngôn ngữ lớn hoạt động như thế nào?")).toBe("unknown");
  expect(result.answer).toContain("Câu hỏi này cần mô hình AI tạo sinh");
  expect(result.answer).not.toContain("Hướng xử lý: mở hồ sơ gốc");
  expect(result.citations).toHaveLength(0);
});

test("Explicit unknown PO/LOT, ISO or DPP refs never substitute the first demo dossier",()=>{
  const ws=seedWorkspace();
  for(const [focus,ref] of [["request","made-up-request"],["iso","made-up-evidence"],["dpp","made-up-product"],["workflow","made-up-request"]] as const){
    const pack=buildAiContextPack(ws,focus,ref);
    expect(pack.references).toHaveLength(0);
    expect(pack.summary.po).toBe("");
    expect(buildDemoRuleGuidance(pack,"Bước tiếp theo là gì?").answer).toContain("Không tìm thấy hồ sơ");
  }
});

test("Cloudflare Workers AI text extraction accepts common completions and rejects missing text",()=>{
  expect(extractGenerativeText({response:"  Hướng dẫn đúng câu hỏi  "})).toBe("Hướng dẫn đúng câu hỏi");
  expect(extractGenerativeText({choices:[{message:{content:"Email đã được soạn."}}]})).toBe("Email đã được soạn.");
  expect(extractGenerativeText({choices:[{finish_reason:"length",message:{content:"incomplete"}}]})).toBe("");
  expect(extractGenerativeText({foo:"unsafe"})).toBe("");
});

test("Cloudflare Workers AI provider invokes the actual model rather than local canned text",async()=>{
  const calls:unknown[]=[];
  const answer=await callDemoGenerativeAi({
    kind:"workers-ai",
    model:"@cf/aisingapore/gemma-sea-lion-v4-27b-it",
    binding:{run:async(model,args)=>{
      calls.push({model,args});
      return {response:"Tiêu đề: Đề nghị Supplier bổ sung chứng từ đúng LOT."};
    }},
  },[
    {role:"system",content:"Chỉ trả lời theo PO-45812"},
    {role:"user",content:"Soạn email cho Supplier"},
  ]);
  expect(answer).toContain("Tiêu đề:");
  expect(calls).toHaveLength(1);
});

test("Quota limits return a visible error; do not fabricate a response",async()=>{
  try{
    await callDemoGenerativeAi({
      kind:"workers-ai",model:"@cf/aisingapore/gemma-sea-lion-v4-27b-it",
      binding:{run:async()=>{throw new Error("3036: 10,000 neurons daily free quota exceeded");}},
    },[{role:"user",content:"Soạn phản hồi"}]);
    throw new Error("The provider should have rejected this");
  }catch(error){
    expect(error).toBeInstanceOf(GenerativeProviderError);
    expect((error as GenerativeProviderError).status).toBe(429);
  }
});
