import {
  ClipboardCheck,
  FileCheck2,
  FileSearch,
  PackageCheck,
  QrCode,
  Send,
} from "lucide-react";
import { Brandmark } from "@/components/tracepass/Brandmark";

/**
 * TRACEPASS's own visual language, with the GreenBeauty Compass reference's
 * calm floating cards, dotted paths and clustered hub animation.
 * Purely editorial illustration: no live-data or EU-certification claims.
 */
const nodes = [
  {
    id: "request",
    icon: FileSearch,
    eyebrow: "Yêu cầu truy xuất",
    name: "Buyer · PO / LOT",
    description: "Hạn phản hồi và tiêu chí hồ sơ",
    foot: "Tiếp nhận yêu cầu",
    href: "#quy-trinh",
  },
  {
    id: "supplier",
    icon: Send,
    eyebrow: "Cộng tác nhà cung cấp",
    name: "Supplier · chứng từ",
    description: "Tài liệu nguồn đúng lô và phiên bản",
    foot: "Tập hợp bằng chứng",
    href: "#giai-phap",
  },
  {
    id: "qa",
    icon: ClipboardCheck,
    eyebrow: "Đối chiếu chất lượng",
    name: "QA · ISO 105-C06",
    description: "Kiểm tra kết quả theo ngưỡng buyer",
    foot: "Xác nhận thủ công",
    href: "#iso",
  },
  {
    id: "dpp",
    icon: QrCode,
    eyebrow: "Hộ chiếu số sản phẩm",
    name: "DPP · QR",
    description: "Phiên bản và phạm vi công bố",
    foot: "Chia sẻ có quyền",
    href: "#giai-phap",
  },
] as const;

export function SupplyFlowHero() {
  return (
    <div className="tp-home-network" aria-label="Sơ đồ minh họa TRACEPASS kết nối Buyer, Supplier, QA và DPP">
      <div className="tp-home-network-grid" aria-hidden="true" />
      <div className="tp-home-network-orbit tp-home-network-orbit-one" aria-hidden="true" />
      <div className="tp-home-network-orbit tp-home-network-orbit-two" aria-hidden="true" />
      <svg
        className="tp-home-network-lines"
        viewBox="0 0 640 460"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="tracepass-flow-line" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A3E3BD" stopOpacity=".75" />
            <stop offset="48%" stopColor="#A6EEE7" stopOpacity=".85" />
            <stop offset="100%" stopColor="#A4DAB5" stopOpacity=".7" />
          </linearGradient>
        </defs>
        <path className="tp-home-network-path-base" d="M155 125 C180 166 235 168 320 225" />
        <path className="tp-home-network-path-base" d="M485 125 C468 161 405 171 320 225" />
        <path className="tp-home-network-path-base" d="M155 340 C201 308 232 279 320 225" />
        <path className="tp-home-network-path-base" d="M485 340 C453 297 404 276 320 225" />
        <path className="tp-home-network-path-motion" d="M155 125 C180 166 235 168 320 225" />
        <path className="tp-home-network-path-motion tp-home-network-path-delay-1" d="M485 125 C468 161 405 171 320 225" />
        <path className="tp-home-network-path-motion tp-home-network-path-delay-2" d="M155 340 C201 308 232 279 320 225" />
        <path className="tp-home-network-path-motion tp-home-network-path-delay-3" d="M485 340 C453 297 404 276 320 225" />
        <circle className="tp-home-network-signal" cx="155" cy="125" r="4" />
        <circle className="tp-home-network-signal tp-home-network-signal-alt" cx="485" cy="125" r="4" />
        <circle className="tp-home-network-signal tp-home-network-signal-alt" cx="155" cy="340" r="4" />
        <circle className="tp-home-network-signal" cx="485" cy="340" r="4" />
      </svg>
      <div className="tp-home-network-layout">
        {nodes.slice(0, 2).map((node, index) => (
          <FlowNode key={node.id} node={node} index={index} />
        ))}
        <div className="tp-home-network-center">
          <Brandmark className="size-10" />
          <div>
            <strong>TRACEPASS</strong>
            <span>Dữ liệu có bằng chứng & quyền chia sẻ</span>
          </div>
          <PackageCheck size={22} className="tp-home-network-center-check" aria-hidden="true" />
        </div>
        {nodes.slice(2).map((node, index) => (
          <FlowNode key={node.id} node={node} index={index + 2} />
        ))}
      </div>
      <p className="tp-home-network-caption">
        <FileCheck2 size={14} aria-hidden="true" />
        Quy trình nghiệp vụ minh họa · Không phải dữ liệu đồng bộ trực tiếp
      </p>
    </div>
  );
}

function FlowNode({ node, index }: { node: typeof nodes[number]; index: number }) {
  const Icon = node.icon;
  return (
    <a href={node.href} className={"tp-home-network-card tp-home-network-card-" + index}>
      <div className="tp-home-network-card-top">
        <span className="tp-home-network-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span>
        <span className="tp-home-network-card-point" aria-hidden="true" />
      </div>
      <span className="tp-home-network-eyebrow">{node.eyebrow}</span>
      <strong>{node.name}</strong>
      <p>{node.description}</p>
      <div className="tp-home-network-card-foot">
        <span>{node.foot}</span>
        <span aria-hidden="true">↗</span>
      </div>
    </a>
  );
}
