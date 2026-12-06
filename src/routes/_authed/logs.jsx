import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Building2, ScrollText } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import { formatarDataHora, itens } from "@/lib/format";

const ACAO = {
  entrada: {
    rotulo: "Entrada",
    classe:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  },
  saida: {
    rotulo: "Saída",
    classe:
      "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-500/20 dark:text-slate-200 dark:ring-slate-500/30",
  },
  inatividade: {
    rotulo: "Inatividade",
    classe:
      "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  },
};

export const Route = createFileRoute("/_authed/logs")({
  head: () => ({ meta: [{ title: "Logs de acesso · Conecta Apae Oeiras" }] }),
  component: LogsPage,
});

function LogsPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["logs-acesso"],
    queryFn: async () =>
      itens(await base44.entities.LogAcesso.list({ sort: "-created_date", limit: 100 })),
    enabled: user.role === "admin",
  });

  if (user.role !== "admin") {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="Somente a direção da APAE pode consultar os logs de acesso."
        />
      </AppShell>
    );
  }

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Segurança"
          title="Logs de acesso"
          description="Entradas, saídas e sessões encerradas por inatividade. Os 100 registros mais recentes."
        />

        {isLoading ? (
          <LoadingState label="Carregando registros..." />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="Nenhum registro ainda"
            description="As entradas e saídas dos usuários aparecerão aqui."
          />
        ) : (
          <ul className="space-y-2">
            {logs.map((item) => {
              const meta = ACAO[item.acao] ?? ACAO.entrada;
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3 card-shadow"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.usuario_nome || item.usuario_email || "Usuário"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.usuario_email}
                      {item.rota ? ` · ${item.rota}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {formatarDataHora(item.quando || item.created_date)}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${meta.classe}`}
                    >
                      {meta.rotulo}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AppShell>
  );
}