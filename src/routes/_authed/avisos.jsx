import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Megaphone, Plus, AlertTriangle, Building2, Info } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import AvisoDialog from "@/components/avisos/AvisoDialog";
import { avisosQuery } from "@/lib/queries";
import { formatarData } from "@/lib/format";
import { BOTAO_PRIMARIO } from "@/lib/ui";

const TIPO = {
  ausencia_profissional: { rotulo: "Ausência de profissional", icone: AlertTriangle, cor: "text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/15" },
  problema_empresa: { rotulo: "Problema na empresa", icone: Building2, cor: "text-destructive bg-destructive/10" },
  geral: { rotulo: "Aviso geral", icone: Info, cor: "text-primary bg-secondary" },
};

export const Route = createFileRoute("/_authed/avisos")({
  head: () => ({ meta: [{ title: "Avisos · Conecta Apae Oeiras" }] }),
  component: AvisosPage,
});

function AvisosPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const queryClient = useQueryClient();
  const [dialogo, setDialogo] = useState(false);
  const [limite, setLimite] = useState(20);

  const { data: avisos = [], isLoading } = useQuery(avisosQuery);

  const encerrarAviso = useMutation({
    mutationFn: (id) => base44.entities.Aviso.update(id, { ativo: false }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["avisos"] });
      const anterior = queryClient.getQueryData(["avisos"]);
      queryClient.setQueryData(["avisos"], (atual = []) =>
        atual.map((item) => (item.id === id ? { ...item, ativo: false } : item))
      );
      return { anterior };
    },
    onError: (error, _id, contexto) => {
      if (contexto?.anterior) queryClient.setQueryData(["avisos"], contexto.anterior);
      toast.error(error?.message ?? "Não foi possível encerrar o aviso.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["avisos"] }),
  });

  const encerrar = (id) =>
    encerrarAviso.mutate(id, { onSuccess: () => toast.success("Aviso encerrado.") });

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Comunicação"
          title={role === "profissional" ? "Avisos internos" : "Avisos da unidade"}
          description={
            role === "profissional"
              ? "Comunique ausências e problemas que afetam o funcionamento da clínica."
              : "Informações sobre ausências de profissionais e o funcionamento da unidade."
          }
          action={
            (role === "profissional" || user.role === "admin") && (
              <button type="button" onClick={() => setDialogo(true)} className={BOTAO_PRIMARIO}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Publicar aviso
              </button>
            )
          }
        />

        {isLoading ? (
          <LoadingState label="Carregando avisos..." />
        ) : avisos.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="Nenhum aviso"
            description="Os avisos publicados pela clínica aparecerão aqui."
          />
        ) : (
          <ul className="space-y-3">
            {avisos.slice(0, limite).map((item) => {
              const meta = TIPO[item.tipo] ?? TIPO.geral;
              const Icone = meta.icone;
              const inativo = item.ativo === false;
              return (
                <li
                  key={item.id}
                  className={`rounded-2xl border border-border bg-card p-4 card-shadow ${inativo ? "opacity-60" : ""}`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.cor}`}>
                      <Icone className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading text-sm font-bold text-foreground">{item.titulo}</p>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                          {meta.rotulo}
                        </span>
                        {inativo && (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                            Encerrado
                          </span>
                        )}
                      </div>
                      <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{item.mensagem}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatarData(item.data_inicio)}
                        {item.data_fim ? ` até ${formatarData(item.data_fim)}` : ""}
                        {item.criado_por_nome ? ` · ${item.criado_por_nome}` : ""}
                      </p>
                    </div>
                    {!inativo && (item.created_by_id === user.id || user.role === "admin") && (
                      <button
                        type="button"
                        onClick={() => encerrar(item.id)}
                        className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted"
                      >
                        Encerrar
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
            {avisos.length > limite && (
              <li>
                <button
                  type="button"
                  onClick={() => setLimite((atual) => atual + 20)}
                  className="w-full rounded-2xl border border-dashed border-border bg-card px-4 py-3 text-sm font-semibold text-primary hover:bg-muted"
                >
                  Mostrar mais avisos
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      <AvisoDialog open={dialogo} onOpenChange={setDialogo} user={user} />
    </AppShell>
  );
}