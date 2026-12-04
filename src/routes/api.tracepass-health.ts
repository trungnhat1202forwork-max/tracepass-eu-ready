/** Public liveness probe: no user data or secrets. */
import { createFileRoute } from "@tanstack/react-router";
import { chooseDemoAiProvider } from "@/lib/tracepass/ai-provider-server";

export const Route=createFileRoute("/api/tracepass-health")({
  server:{
    handlers:{
      GET:async()=>{
        const provider=await chooseDemoAiProvider().catch(()=>null);
        return Response.json({
          service:"tracepass",
          status:"ok",
          api:"reachable",
          ai_binding:provider?"configured":"unavailable",
          // This does NOT claim tenant authorization, PDF, billing, or actual
          // successful model completion. Check those through separate tests.
          tenant_e2e:"not_checked",
        },{
          status:200,
          headers:{
            "Cache-Control":"no-store",
            "X-Content-Type-Options":"nosniff",
          },
        });
      },
    },
  },
});
