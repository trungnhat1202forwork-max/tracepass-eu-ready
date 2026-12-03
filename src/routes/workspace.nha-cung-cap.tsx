import { createFileRoute } from "@tanstack/react-router";
import { CloudPortal } from "./hop-tac";

export const Route = createFileRoute("/workspace/nha-cung-cap")({
  head: () => ({ meta: [{ title: "Workspace Nhà cung cấp | TRACEPASS" }] }),
  component: () => <CloudPortal preferredKind="supplier" />,
});
