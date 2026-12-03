import { createFileRoute } from "@tanstack/react-router";
import { CloudPortal } from "./hop-tac";

export const Route = createFileRoute("/workspace/khach-hang")({
  head: () => ({ meta: [{ title: "Workspace Khách hàng | TRACEPASS" }] }),
  component: () => <CloudPortal preferredKind="buyer" />,
});
