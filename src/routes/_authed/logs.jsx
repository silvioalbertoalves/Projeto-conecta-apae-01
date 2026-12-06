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
  login: {
    rotulo: "Login",
    classe:
      "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  },
  logout: {
    rotulo: "Logout",
    classe:
      "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-500/20 dark:text-slate-200 dark:ring-slate-500/30",
  },
  inatividade: {
    rotulo: "Inatividade",
    classe:
      "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  },
  visualizar: {
    rotulo: "Visualização",
    classe:
      "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
  },
  criar: {
    rotulo: "Criação",
    classe:
      "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30",
  },
  editar: {
    rotulo: "Edição",
    classe:
      "bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:ring-purple-500/30",
  },
  excluir: {
    rotulo: "Exclusão",
    classe:
      "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30",
  },
};

export const Route = createFileRoute("/_authed/logs")({
  head: () => ({ meta: [{ title: "Auditoria · Conecta Apae Oeiras" }] }),
  component: LogsPage,
});

function LogsPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () =>
      itens(await base44.entities.AuditLogs.list({ sort: "-created_date", limit: 100 })),
    enabled: user.role === "admin",
  });

  if (user.role !== "admin") {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="Somente a direção da APAE pode consultar a trilha de auditoria."
        />
      </AppShell>
    );
  }

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Segurança"
          title="Trilha de auditoria"
          description="Login, logout, visualização, criação, edição e exclusão de dados. Os 100 registros mais recentes."
        />

        {isLoading ? (
          <LoadingState label="Carregando registros..." />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="Nenhum registro ainda"
            description="As ações sobre os dados dos pacientes aparecerão aqui."
          />
        ) : (
          <ul className="space-y-2">
            {logs.map((item) => {
              const meta = ACAO[item.acao] ?? ACAO.visualizar;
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
                      {item.entidade ? ` · ${item.entidade}` : ""}
                      {item.registro_id ? ` #${String(item.registro_id).slice(0, 8)}` : ""}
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