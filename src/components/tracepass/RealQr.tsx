import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";

export function RealQr({ value, className }: { value: string; className?: string }) {
  const [svg, setSvg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toString(value, { type: "svg", errorCorrectionLevel: "M", margin: 1, color: { dark: "#0b2a5b", light: "#ffffff" } })
      .then((s) => alive && (setSvg(s), setErr(null)))
      .catch((e: unknown) => alive && setErr(e instanceof Error ? e.message : "Không tạo được QR"));
    return () => {
      alive = false;
    };
  }, [value]);
  if (err) return <p role="alert" className="text-[13px] text-destructive">Không tạo được QR: {err}</p>;
  if (!svg) return <div className={cn("animate-pulse rounded-lg bg-muted", className)} aria-label="Đang tạo QR" />;
  return (
    <div
      role="img"
      aria-label={`Mã QR dẫn tới ${value}`}
      className={cn("overflow-hidden rounded-lg bg-card [&>svg]:size-full", className)}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export async function downloadQrPng(value: string, filename: string) {
  const url = await QRCode.toDataURL(value, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}
