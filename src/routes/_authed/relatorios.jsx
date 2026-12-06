import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, ChevronLeft, ChevronRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import { formatarData, semanaISO } from "@/lib/format";
import { BOTAO_SUTIL } from "@/lib/ui";

const MODOS = [
  { valor: "semana", rotulo: "Semana" },
  { valor: "mes", rotulo: "Mês" },
];

const iso = (data) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(
    data.getDate()
  ).padStart(2, "0")}`;

function periodoAtual(modo, offset) {
  if (modo === "semana") return semanaISO(offset);
  const hoje = new Date();
  const primeiro = new Date(hoje.getFullYear(), hoje.getMonth() + offset, 1);
  const ultimo = new Date(hoje.getFullYear(), hoje.getMonth() + offset + 1, 0);
  return { inicio: iso(primeiro), fim: iso(ultimo) };
}

export const Route = createFileRoute("/_authed/relatorios")({
  head: () => ({ meta: [{ title: "Relatórios · Conecta Apae Oeiras" }] }),
  component: RelatoriosPage,
});

function RelatoriosPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const ehGestor = user.role === "admin";
  const [modo, setModo] = useState("semana");
  const [offset, setOffset] = useState(0);

  const periodo = periodoAtual(modo, offset);

  const { data, isLoading } = useQuery({
    queryKey: ["relatorios", modo, periodo.inicio, periodo.fim],
    queryFn: async () => {
      const [todos, realizados] = await Promise.all([
        base44.entities.Agendamento.aggregate({
          query: {
            data: { $gte: periodo.inicio, $lte: periodo.fim },
            status: { $in: ["solicitado", "confirmado", "realizado"] },
          },
          groupBy: "profissional_nome",
        }),
        base44.entities.Agendamento.aggregate({
          query: { data: { $gte: periodo.inicio, $lte: periodo.fim }, status: "realizado" },
          groupBy: "profissional_nome",
        }),
      ]);
      return { todos: todos?.rows ?? [], realizados: realizados?.rows ?? [] };
    },
    enabled: ehGestor,
  });

  if (!ehGestor) {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={BarChart3}
          title="Acesso restrito"
          description="Os relatórios são exclusivos da direção e dos gestores da APAE."
        />
      </AppShell>
    );
  }

  const mapa = new Map();
  (data?.todos ?? []).forEach((linha) => {
    const nome = linha.profissional_nome ?? "Sem profissional";
    mapa.set(nome, { nome, total: linha.count ?? 0, realizados: 0 });
  });
  (data?.realizados ?? []).forEach((linha) => {
    const nome = linha.profissional_nome ?? "Sem profissional";
    const atual = mapa.get(nome) ?? { nome, total: 0, realizados: 0 };
    mapa.set(nome, { ...atual, realizados: linha.count ?? 0 });
  });
  const linhas = [...mapa.values()].sort((a, b) => b.total - a.total);
  const total = linhas.reduce((soma, linha) => soma + linha.total, 0);
  const totalRealizados = linhas.reduce((soma, linha) => soma + linha.realizados, 0);

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Gestão"
          title="Relatórios de atendimento"
          description="Volume de atendimentos por profissional, para o controle administrativo da rede."
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setOffset((valor) => valor - 1)}
              className={BOTAO_SUTIL}
              aria-label="Período anterior"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="px-1 text-sm font-semibold text-foreground">
              {formatarData(periodo.inicio)} a {formatarData(periodo.fim)}
            </p>
            <button
              type="button"
              onClick={() => setOffset((valor) => valor + 1)}
              className={BOTAO_SUTIL}
              aria-label="Próximo período"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex gap-1 rounded-xl bg-muted p-1">
            {MODOS.map((opcao) => (
              <button
                key={opcao.valor}
                type="button"
                onClick={() => {
                  setModo(opcao.valor);
                  setOffset(0);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  modo === opcao.valor
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opcao.rotulo}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <LoadingState label="Calculando o volume de atendimentos..." />
        ) : linhas.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="Nenhum atendimento no período"
            description="Troque a semana ou o mês para consultar outro intervalo."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card card-shadow">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Profissional</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Atendimentos</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Realizados</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {linhas.map((linha) => (
                  <tr key={linha.nome}>
                    <td className="px-4 py-2.5 text-foreground">{linha.nome}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-foreground">
                      {linha.total}
                    </td>
                    <td className="px-4 py-2.5 text-right text-muted-foreground">
                      {linha.realizados}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-muted/40 font-semibold text-foreground">
                <tr>
                  <td className="px-4 py-2.5">Total</td>
                  <td className="px-4 py-2.5 text-right">{total}</td>
                  <td className="px-4 py-2.5 text-right">{totalRealizados}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}