import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { gerarRelatorioDoDia, resumoSemanal } from "@/lib/relatorios.server";

// Acionado pelas rotinas agendadas ("Relatórios diários da direção" e "Resumo
// semanal da direção"), que rodam como o administrador criador do workflow.
export const Route = createFileRoute("/api/relatorios")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ request, context }) => {
        if (context.user.role !== "admin") {
          return Response.json(
            { error: "Sem permissão para gerar relatórios." },
            { status: 403 }
          );
        }

        const servico = context.getBase44().asServiceRole;
        const corpo = await request.json().catch(() => ({}));

        if (corpo?.acao === "semanal") {
          const relatorio = await gerarRelatorioDoDia(servico);
          const resumo = await resumoSemanal(servico);
          return Response.json({ ok: true, acao: "semanal", relatorio, resumo });
        }

        const relatorio = await gerarRelatorioDoDia(servico);
        return Response.json({ ok: true, acao: "diario", relatorio });
      },
    },
  },
});