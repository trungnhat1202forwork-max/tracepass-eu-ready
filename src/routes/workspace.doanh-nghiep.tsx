import { createFileRoute } from "@tanstack/react-router";
import { CloudPortal } from "./hop-tac";

export const Route = createFileRoute("/workspace/doanh-nghiep")({
  head: () => ({ meta: [{ title: "Workspace Doanh nghiệp | TRACEPASS" }] }),
  component: () => <CloudPortal preferredKind="sme" />,
});
