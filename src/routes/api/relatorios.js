import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireUserRoute } from "@/lib/auth-middleware";
import { gerarRelatorioDoDia, resumoSemanal } from "@/lib/relatorios.server";
import { registrarLog } from "@/lib/logs.server";

// Corpo aceito: só a escolha entre o fechamento diário e o resumo semanal.
const Corpo = z.object({ acao: z.enum(["diario", "semanal"]).optional() });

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

        const corpo = Corpo.safeParse(await request.json().catch(() => ({})));
        if (!corpo.success) {
          return Response.json({ error: "Requisição inválida." }, { status: 400 });
        }

        const servico = context.getBase44().asServiceRole;

        try {
          if (corpo.data.acao === "semanal") {
            const relatorio = await gerarRelatorioDoDia(servico);
            const resumo = await resumoSemanal(servico);
            return Response.json({ ok: true, acao: "semanal", relatorio, resumo });
          }

          const relatorio = await gerarRelatorioDoDia(servico);
          return Response.json({ ok: true, acao: "diario", relatorio });
        } catch (erro) {
          // O detalhe técnico fica no log; quem chamou recebe uma mensagem genérica.
          registrarLog("relatorio_falha", { mensagem: erro?.message });
          return Response.json(
            { error: "Não foi possível gerar o relatório." },
            { status: 500 }
          );
        }
      },
    },
  },
});