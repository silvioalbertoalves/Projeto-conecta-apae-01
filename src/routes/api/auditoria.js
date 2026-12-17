import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { executarAuditoria } from "@/lib/auditoria-diaria.server";

// Acionada pela rotina agendada ("Auditoria diária de segurança"), que roda
// como o administrador criador do workflow. Somente a direção recebe o resultado.
export const Route = createFileRoute("/api/auditoria")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user.role !== "admin") {
          return Response.json({ error: "Sem permissão para rodar a auditoria." }, { status: 403 });
        }

        const resultado = await executarAuditoria(context.getBase44().asServiceRole);
        return Response.json(resultado);
      },
    },
  },
});