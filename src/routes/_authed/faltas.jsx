import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, Plus, Paperclip } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import AbsenceDialog from "@/components/faltas/AbsenceDialog";
import { justificativasQuery } from "@/lib/queries";
import { formatarData } from "@/lib/format";
import { BOTAO_PRIMARIO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/faltas")({
  head: () => ({ meta: [{ title: "Justificar faltas · Conecta Apae Oeiras" }] }),
  component: FaltasPage,
});

function FaltasPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const [dialogo, setDialogo] = useState(false);

  const { data: justificativas = [], isLoading } = useQuery(justificativasQuery);

  const abrirAtestado = async (uri) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri });
      window.open(signed_url, "_blank", "noopener");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível abrir o atestado.");
    }
  };

  if (role !== "profissional") {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={AlertTriangle}
          title="Área do profissional"
          description="A justificativa de faltas fica disponível no perfil profissional."
        />
      </AppShell>
    );
  }

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Frequência"
          title="Justificar faltas"
          description="Faltas antecipadas ou posteriores devem ser justificadas em até 5 dias, com atestado auditável."
          action={
            user.role === "admin" && (
              <button type="button" onClick={() => setDialogo(true)} className={BOTAO_PRIMARIO}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nova justificativa
              </button>
            )
          }
        />

        {isLoading ? (
          <LoadingState label="Carregando justificativas..." />
        ) : justificativas.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="Nenhuma justificativa"
            description="Envie uma justificativa com o atestado para a auditoria interna."
          />
        ) : (
          <ul className="space-y-3">
            {justificativas.map((item) => (
              <li key={item.id} className="rounded-2xl border border-border bg-card p-4 card-shadow">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="font-heading text-sm font-bold text-foreground">
                      Falta de {formatarData(item.data_falta)}
                    </p>
                    <StatusPill status={item.status} />
                  </div>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold capitalize text-muted-foreground">
                    {item.tipo}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{item.motivo}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  {item.prazo_limite && <span>Prazo: {formatarData(item.prazo_limite)}</span>}
                  {item.atestado_file_uri && (
                    <button
                      type="button"
                      onClick={() => abrirAtestado(item.atestado_file_uri)}
                      className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                    >
                      <Paperclip className="h-3 w-3" aria-hidden="true" />
                      Ver atestado
                    </button>
                  )}
                </div>
                {item.parecer && (
                  <p className="mt-2 rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                    Parecer: {item.parecer}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <AbsenceDialog open={dialogo} onOpenChange={setDialogo} user={user} />
    </AppShell>
  );
}