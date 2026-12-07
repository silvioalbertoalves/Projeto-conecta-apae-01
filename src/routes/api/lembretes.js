import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { enviarLembretesDeAmanha } from "@/lib/lembretes.server";

// Acionado pela rotina agendada (workflow "Lembretes de consultas"), que roda
// como o administrador criador do workflow. Só administradores disparam o envio.
export const Route = createFileRoute("/api/lembretes")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user.role !== "admin") {
          return Response.json(
            { error: "Sem permissão para enviar lembretes." },
            { status: 403 }
          );
        }

        const resultado = await enviarLembretesDeAmanha(
          context.getBase44().asServiceRole
        );
        return Response.json(resultado);
      },
    },
  },
});