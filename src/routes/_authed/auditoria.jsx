import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Building2, RefreshCw } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import ResumoAuditoria from "@/components/auditoria/ResumoAuditoria";
import AlertasSuspeitos from "@/components/auditoria/AlertasSuspeitos";
import ListaEventos from "@/components/auditoria/ListaEventos";
import { analisarAuditoria } from "@/lib/auditoria-fns";
import { BOTAO_SECUNDARIO } from "@/lib/ui";
import { formatarDataHora } from "@/lib/format";

export const Route = createFileRoute("/_authed/auditoria")({
  head: () => ({ meta: [{ title: "Auditoria · Conecta Apae Oeiras" }] }),
  component: AuditoriaPage,
});

function AuditoriaPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const analisar = useServerFn(analisarAuditoria);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["auditoria-painel"],
    queryFn: () => analisar(),
    enabled: user.role === "admin",
  });

  if (user.role !== "admin") {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="Somente a direção da APAE acompanha os acessos e as atividades do sistema."
        />
      </AppShell>
    );
  }

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Segurança"
          title="Painel de auditoria"
          description="Acessos, atividades e sinais de uso suspeito das últimas 24 horas."
          action={
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className={BOTAO_SECUNDARIO}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
              Atualizar
            </button>
          }
        />

        {isLoading ? (
          <LoadingState label="Carregando auditoria..." />
        ) : (
          <>
            <ResumoAuditoria totais={data?.totais} />

            <section className="space-y-3">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">
                Atividade suspeita
              </h2>
              <AlertasSuspeitos alertas={data?.alertas ?? []} />
            </section>

            {data?.porUsuario?.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">
                  Contas mais ativas
                </h2>
                <ul className="space-y-2">
                  {data.porUsuario.map((conta) => (
                    <li
                      key={conta.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3 card-shadow"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{conta.nome}</p>
                        <p className="truncate text-xs text-muted-foreground">{conta.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-foreground">{conta.total} evento(s)</p>
                        <p className="text-xs text-muted-foreground">
                          último: {formatarDataHora(conta.ultimo)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="space-y-3">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">
                Registros recentes
              </h2>
              <ListaEventos acessos={data?.acessos ?? []} atividades={data?.atividades ?? []} />
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}