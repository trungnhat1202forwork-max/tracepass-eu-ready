import { demoEnabledInBrowser } from "./demo-mode";
import { mutate, newId, type StandardKind } from "./workspace";

export const ISO_STANDARD_CATALOG = [
  { code:"ISO 105-C06:2010", title:"Độ bền màu khi giặt", category:"Phương pháp thử" as StandardKind, url:"https://www.iso.org/standard/51276.html", support:"Đối chiếu hai chỉ tiêu với ngưỡng Buyer" },
  { code:"ISO 105-X12:2016", title:"Độ bền màu khi ma sát", category:"Phương pháp thử" as StandardKind, url:"https://www.iso.org/standard/65207.html", support:"Lưu báo cáo; QA đối chiếu thủ công" },
  { code:"ISO 105-E04:2013", title:"Độ bền màu với mồ hôi", category:"Phương pháp thử" as StandardKind, url:"https://www.iso.org/standard/57973.html", support:"Lưu báo cáo; QA đối chiếu thủ công" },
  { code:"ISO 9001:2026", title:"Hệ thống quản lý chất lượng", category:"Hệ thống quản lý" as StandardKind, url:"https://www.iso.org/standard/9001", support:"Kiểm tra phạm vi/đơn vị cấp/hạn chứng nhận" },
  { code:"ISO 14001:2026", title:"Hệ thống quản lý môi trường", category:"Hệ thống quản lý" as StandardKind, url:"https://www.iso.org/standard/14001", support:"Kiểm tra phạm vi/đơn vị cấp/hạn chứng nhận" },
] as const;

export function addSupplementaryIsoToDemo(standardCode:string) {
  if (!demoEnabledInBrowser()) throw new Error("Chỉ cho phép thêm hồ sơ mẫu trong chế độ demo.");
  const std=ISO_STANDARD_CATALOG.find(x=>x.code===standardCode);
  if(!std || std.code==="ISO 105-C06:2010")throw new Error("ISO 105-C06 đã có trong quy trình.");
  mutate(ws=>{
    const product=ws.products.find(p=>p.id==="ts-cot-001");
    if(!product)throw new Error("Không tìm thấy sản phẩm demo.");
    if(ws.evidence.some(e=>e.productId===product.id && e.standard===std.code))
      throw new Error("Đã có hồ sơ tham chiếu cho "+std.code);
    return {
      ...ws,
      evidence:[...ws.evidence,{
        id:newId("ev-iso"),productId:product.id,sku:product.sku,lot:"LOT-2611-A",
        standard:std.code,standardKind:std.category,
        sampleCode:"",method:"",lab:"",reportId:"",reportVersion:"",
        testDate:"",result:"",conditions:"",buyerCriteria:"",
        attachmentName:"",attachmentSaved:false,attachmentVerified:false,
        confirmedBy:"",confirmedAt:"",
        ownerOrg:"GreenWeave Mill",shareScope:"noi-bo",ownerGrant:false,
        allowedLots:["LOT-2611-A"],demo:true,
      }],
    };
  });
}
