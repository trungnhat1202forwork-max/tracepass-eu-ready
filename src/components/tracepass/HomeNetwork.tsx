import { useState } from "react";
import {
  ArrowUpRight,
  ClipboardList,
  FileCheck2,
  FlaskConical,
  Share2,
} from "lucide-react";
import { Brandmark } from "@/components/tracepass/Brandmark";

const nodes = [
  {
    key: "buyer",
    title: "Yêu cầu từ Buyer",
    detail: "PO, LOT & hạn phản hồi",
    eyebrow: "01 · TIẾP NHẬN",
    href: "#quy-trinh",
    icon: ClipboardList,
  },
  {
    key: "supplier",
    title: "Bằng chứng Supplier",
    detail: "Chứng từ đúng lô hàng",
    eyebrow: "02 · CỘNG TÁC",
    href: "#giai-phap",
    icon: Share2,
  },
  {
    key: "qa",
    title: "Đối chiếu QA",
    detail: "ISO 105-C06 & ngưỡng buyer",
    eyebrow: "03 · KIỂM TRA",
    href: "#iso",
    icon: FlaskConical,
  },
  {
    key: "dpp",
    title: "DPP & QR",
    detail: "Công bố đúng quyền",
    eyebrow: "04 · CHIA SẺ",
    href: "#giai-phap",
    icon: FileCheck2,
  },
] as const;

/**
 * A semantic interaction map, inspired by the motion language of the
 * user-provided reference without reusing the reference's assets/code/brand.
 * Every card is a working navigation link. Animated lines denote conceptual
 * workflow, never fictitious realtime data synchronization.
 */
export function HomeNetwork() {
  const [hovered, setHovered] = useState<number | null>(null);
  const routes = [
    "M 126 112 C 166 144, 189 201, 284 243",
    "M 474 112 C 434 144, 411 201, 316 243",
    "M 126 408 C 166 376, 189 310, 284 274",
    "M 474 408 C 434 376, 411 310, 316 274",
  ];

  return (
    <div className="tp-home-network" aria-label="Hệ sinh thái kết nối dữ liệu Buyer, Supplier, QA và DPP">
      <div className="tp-home-network-rings" aria-hidden="true" />
      <svg className="tp-home-network-lines" viewBox="0 0 600 520" preserveAspectRatio="none" aria-hidden="true">
        {routes.map((route, i) => (
          <g key={route}>
            <path className="tp-home-network-line-base" d={route} />
            <path className={"tp-home-network-line-flow" + (hovered === i ? " is-focused" : "")}
              d={route} style={{ animationDelay: (i * -.52) + "s" }} />
          </g>
        ))}
        {[[169,151],[432,154],[182,355],[429,358]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="9" className="tp-home-network-pulse-halo"
              style={{ animationDelay: (i * -.8) + "s" }} />
            <circle cx={x} cy={y} r="3.5" className="tp-home-network-pulse-dot" />
          </g>
        ))}
      </svg>

      <div className="tp-home-network-hub">
        <Brandmark className="tp-home-network-hub-mark" />
        <div>
          <strong>TRACEPASS</strong>
          <span>Trung tâm dữ liệu & quyền truy xuất</span>
        </div>
      </div>

      {nodes.map((node, i) => {
        const Icon = node.icon;
        return (
          <a className={"tp-home-network-card tp-home-network-card-" + node.key}
            href={node.href} key={node.key}
            onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(i)} onBlur={() => setHovered(null)}
            style={{ animationDelay: (i * -.45) + "s" }}>
            <span className="tp-home-network-card-top">
              <span className="tp-home-network-card-icon"><Icon size={21} strokeWidth={1.8} aria-hidden="true" /></span>
              <ArrowUpRight size={17} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <small>{node.eyebrow}</small>
            <strong>{node.title}</strong>
            <span className="tp-home-network-card-detail">{node.detail}</span>
          </a>
        );
      })}

      <p className="tp-home-network-footnote">
        <span aria-hidden="true" /> Một luồng nghiệp vụ · Mỗi bên kiểm soát dữ liệu của mình
      </p>
    </div>
  );
}
