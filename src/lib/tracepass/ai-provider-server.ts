/**
 * TRACEPASS generative AI provider for Cloudflare Worker SSR only.
 * Do not import from browser components or expose model credentials to VITE_*.
 *
 * Cloudflare Workers AI is bound by wrangler.jsonc as env.AI; it needs no API
 * token and can use Cloudflare's daily free inference allowance.
 * An existing Lovable AI Gateway key is an optional secondary provider.
 */
export const CLOUDFLARE_DEMO_MODEL = "@cf/aisingapore/gemma-sea-lion-v4-27b-it";
export const LOVABLE_DEMO_MODEL = "google/gemini-3.7-flash";
const LOVABLE_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

export type AiChatMessage = {role:"system"|"assistant"|"user";content:string};
type WorkerAi = {run:(model:string, input:{
  messages:AiChatMessage[];stream?:boolean;max_tokens?:number;temperature?:number;
})=>Promise<unknown>};
export type DemoProvider =
  | {kind:"workers-ai";model:string;binding:WorkerAi}
  | {kind:"lovable-ai";model:string;key:string};

async function cloudflareBinding():Promise<WorkerAi|null>{
  try {
    // Construct the built-in module specifier at runtime: the existing Vite
    // dev server must not attempt to pre-bundle a Cloudflare-only built-in.
    // Workerd's module registry resolves it natively in production.
    const moduleId=["cloudflare","workers"].join(":");
    const runtime=await import(/* @vite-ignore */ moduleId) as {
      env?:Record<string,unknown>;
    };
    const candidate=(runtime.env as unknown as {AI?:WorkerAi})?.AI;
    return candidate && typeof candidate.run==="function" ? candidate : null;
  }catch{
    return null;
  }
}

export async function chooseDemoAiProvider():Promise<DemoProvider|null>{
  const binding=await cloudflareBinding();
  if(binding)return {kind:"workers-ai",model:CLOUDFLARE_DEMO_MODEL,binding};
  const key=process.env["LOVABLE_API_KEY"]?.trim();
  if(key)return {kind:"lovable-ai",model:LOVABLE_DEMO_MODEL,key};
  return null;
}

export function extractGenerativeText(payload:unknown):string {
  if(!payload||typeof payload!=="object")return "";
  const value=payload as Record<string,unknown>;
  if(typeof value["response"]==="string")return value["response"].trim();
  const choices=value["choices"];
  if(Array.isArray(choices)){
    const first=choices[0] as {message?:{content?:string|null};finish_reason?:string}|undefined;
    if(first?.finish_reason==="length")return "";
    if(typeof first?.message?.content==="string")return first.message.content.trim();
  }
  return "";
}

export async function callDemoGenerativeAi(
  provider:DemoProvider,messages:AiChatMessage[],
):Promise<string>{
  if(provider.kind==="workers-ai"){
    try{
      const output=await provider.binding.run(provider.model,{
        messages,stream:false,max_tokens:1300,temperature:0.15,
      });
      const answer=extractGenerativeText(output);
      if(!answer)throw new Error("empty-model-output");
      return answer;
    }catch(error){
      const message=error instanceof Error?error.message.toLowerCase():"";
      if(/429|quota|neuron|rate|3036|capacity|exceeded/.test(message)){
        throw new GenerativeProviderError(429,"Workers AI đã đạt hạn mức miễn phí/ngày hoặc tạm quá tải. Vui lòng thử lại sau.");
      }
      throw new GenerativeProviderError(502,"Workers AI chưa trả lời thành công. Hãy thử lại; không tự thay bằng câu trả lời mẫu.");
    }
  }
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),25000);
  try{
    const response=await fetch(LOVABLE_URL,{
      method:"POST",signal:controller.signal,
      headers:{
        Authorization:"Bearer "+provider.key,
        "Lovable-API-Key":provider.key,
        "X-Lovable-AIG-SDK":"tanstack-ai",
        "Content-Type":"application/json",
      },
      body:JSON.stringify({
        model:provider.model,
        messages,max_tokens:1600,temperature:0.18,stream:false,
      }),
    });
    if(response.status===402||response.status===429){
      throw new GenerativeProviderError(429,"AI Gateway đã hết hạn mức hoặc credits.");
    }
    if(!response.ok)throw new GenerativeProviderError(502,"AI Gateway không phản hồi thành công.");
    const result:unknown=await response.json();
    const answer=extractGenerativeText(result);
    if(!answer)throw new GenerativeProviderError(502,"Mô hình chưa tạo được câu trả lời hoàn chỉnh.");
    return answer;
  }catch(error){
    if(error instanceof GenerativeProviderError)throw error;
    throw new GenerativeProviderError(502,"Không kết nối được mô hình tạo sinh. Vui lòng thử lại.");
  }finally{clearTimeout(timer);}
}

export class GenerativeProviderError extends Error {
  constructor(public readonly status:number,message:string){super(message);}
}
