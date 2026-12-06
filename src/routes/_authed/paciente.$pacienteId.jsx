import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2, CalendarDays, FileText, Pill } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import { formatarData, itens } from "@/lib/format";

export const Route = createFileRoute("/_authed/paciente/$pacienteId")({
  head: () => ({ meta: [{ title: "Histórico do paciente · Conecta Apae Oeiras" }] }),
  component: PacientePage,
});

function Linha({ children }) {
  return <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">{children}</li>;
}

function PacientePage() {
  const { pacienteId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const ehGestor = user.role === "admin";

  const { data, isLoading } = useQuery({
    queryKey: ["paciente", pacienteId],
    queryFn: async () => {
      const [paciente, agendamentos, medicamentos, documentos] = await Promise.all([
        base44.entities.User.get(pacienteId),
        base44.entities.Agendamento.filter(
          { paciente_id: pacienteId },
          { sort: "-data", limit: 100 }
        ),
        base44.entities.Medicamento.filter(
          { paciente_id: pacienteId },
          { sort: "nome", limit: 100 }
        ),
        base44.entities.Documento.filter(
          { paciente_id: pacienteId },
          { sort: "-created_date", limit: 100 }
        ),
      ]);
      return {
        paciente,
        agendamentos: itens(agendamentos),
        medicamentos: itens(medicamentos),
        documentos: itens(documentos),
      };
    },
    enabled: ehGestor,
  });

  if (!ehGestor) {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="O histórico de pacientes é exclusivo da direção e dos gestores da APAE."
        />
      </AppShell>
    );
  }

  const paciente = data?.paciente;

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <Link
          to="/gestao"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Voltar ao painel de gestão
        </Link>

        {isLoading ? (
          <LoadingState label="Carregando o histórico..." />
        ) : (
          <>
            <PageHeader
              eyebrow="Paciente"
              title={paciente?.full_name || "Paciente"}
              description={paciente?.email}
            />

            <section className="grid gap-2 rounded-2xl border border-border bg-card p-4 text-sm card-shadow sm:grid-cols-2">
              <p className="text-muted-foreground">
                CPF: <span className="font-medium text-foreground">{paciente?.cpf || "—"}</span>
              </p>
              <p className="text-muted-foreground">
                Nascimento:{" "}
                <span className="font-medium text-foreground">
                  {formatarData(paciente?.data_nascimento)}
                </span>
              </p>
              <p className="text-muted-foreground">
                Telefone:{" "}
                <span className="font-medium text-foreground">{paciente?.telefone || "—"}</span>
              </p>
              <p className="text-muted-foreground">
                Emergência:{" "}
                <span className="font-medium text-foreground">
                  {paciente?.contato_emergencia || "—"}
                </span>
              </p>
              {paciente?.observacoes_saude && (
                <p className="text-muted-foreground sm:col-span-2">
                  Observações de saúde:{" "}
                  <span className="font-medium text-foreground">
                    {paciente.observacoes_saude}
                  </span>
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-4 card-shadow">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                Atendimentos ({data?.agendamentos.length ?? 0})
              </h2>
              {data?.agendamentos.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">Nenhum atendimento registrado.</p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {data.agendamentos.map((item) => (
                    <Linha key={item.id}>
                      <span className="font-medium text-foreground">
                        {formatarData(item.data)} · {item.hora_inicio} · {item.terapia}
                      </span>
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        {item.profissional_nome}
                        <StatusPill status={item.status} />
                      </span>
                    </Linha>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-4 card-shadow">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                <Pill className="h-4 w-4 text-primary" aria-hidden="true" />
                Medicações ({data?.medicamentos.length ?? 0})
              </h2>
              {data?.medicamentos.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">Nenhuma medicação cadastrada.</p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {data.medicamentos.map((item) => (
                    <Linha key={item.id}>
                      <span className="font-medium text-foreground">
                        {item.nome} · {item.dose}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.frequencia || (item.horarios ?? []).join(", ")}
                      </span>
                    </Linha>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-4 card-shadow">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                Documentos ({data?.documentos.length ?? 0})
              </h2>
              {data?.documentos.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">Nenhum documento emitido.</p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {data.documentos.map((item) => (
                    <Linha key={item.id}>
                      <Link
                        to="/documentos/$documentoId"
                        params={{ documentoId: item.id }}
                        className="font-medium text-foreground hover:text-primary"
                      >
                        {item.tipo === "atestado" ? "Atestado" : "Declaração"} ·{" "}
                        {formatarData(item.created_date)}
                      </Link>
                      <StatusPill status={item.status} />
                    </Linha>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}