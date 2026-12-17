import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, Users } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import { agendamentosQuery } from "@/lib/queries";
import { formatarData, hojeISO, iniciais } from "@/lib/format";
import { CAMPO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/prontuarios/")({
  head: () => ({ meta: [{ title: "Prontuários · Conecta Apae Oeiras" }] }),
  component: ProntuariosPage,
});

function ProntuariosPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const [busca, setBusca] = useState("");
  const hoje = hojeISO();

  const { data: agendamentos = [], isLoading } = useQuery(agendamentosQuery);

  // A lista sai dos atendimentos do próprio profissional: cada paciente aparece uma vez.
  const pacientes = useMemo(() => {
    const mapa = new Map();
    agendamentos
      .filter((item) => item.profissional_id === user.id && item.paciente_id)
      .forEach((item) => {
        const atual = mapa.get(item.paciente_id) ?? {
          id: item.paciente_id,
          nome: item.paciente_nome || "Paciente",
          atendimentos: 0,
          ultimo: "",
          proximo: "",
        };
        atual.atendimentos += 1;
        if ((item.data ?? "") > atual.ultimo) atual.ultimo = item.data ?? "";
        if (
          item.status === "confirmado" &&
          item.data >= hoje &&
          (!atual.proximo || item.data < atual.proximo)
        ) {
          atual.proximo = item.data;
        }
        mapa.set(item.paciente_id, atual);
      });
    return Array.from(mapa.values()).sort((a, b) => (a.ultimo < b.ultimo ? 1 : -1));
  }, [agendamentos, user.id, hoje]);

  const termo = busca.trim().toLowerCase();
  const visiveis = termo
    ? pacientes.filter((item) => item.nome.toLowerCase().includes(termo))
    : pacientes;

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-5">
        <PageHeader
          eyebrow="Portal do profissional"
          title="Prontuários"
          description="Cada paciente que você atende, com o histórico de atendimentos, documentos e medicações."
        />

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar paciente pelo nome"
            aria-label="Buscar paciente pelo nome"
            className={`${CAMPO} pl-9`}
          />
        </div>

        {isLoading ? (
          <LoadingState label="Carregando seus pacientes..." />
        ) : visiveis.length === 0 ? (
          <EmptyState
            icon={Users}
            title={termo ? "Nenhum paciente encontrado" : "Nenhum paciente ainda"}
            description={
              termo
                ? "Tente outro nome ou limpe a busca."
                : "Os pacientes aparecem aqui a partir do primeiro atendimento agendado com você."
            }
          />
        ) : (
          <ul className="space-y-2">
            {visiveis.map((paciente) => (
              <li key={paciente.id}>
                <Link
                  to="/prontuarios/$pacienteId"
                  params={{ pacienteId: paciente.id }}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 card-shadow transition-colors hover:border-primary/40 hover:bg-muted"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-xs font-bold text-primary">
                    {iniciais(paciente.nome)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-foreground">
                      {paciente.nome}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {paciente.atendimentos} atendimento{paciente.atendimentos > 1 ? "s" : ""} ·
                      último em {formatarData(paciente.ultimo)}
                      {paciente.proximo ? ` · próximo em ${formatarData(paciente.proximo)}` : ""}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}