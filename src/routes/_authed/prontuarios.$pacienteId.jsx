import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, FileText, Pill, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import { formatarData, itens } from "@/lib/format";

export const Route = createFileRoute("/_authed/prontuarios/$pacienteId")({
  head: () => ({ meta: [{ title: "Prontuário · Conecta Apae Oeiras" }] }),
  component: ProntuarioPage,
});

function Linha({ children }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">{children}</li>
  );
}

function ProntuarioPage() {
  const { pacienteId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";

  // As consultas trazem apenas os registros que o profissional já pode ver.
  const { data, isLoading } = useQuery({
    queryKey: ["prontuario", pacienteId],
    queryFn: async () => {
      const [agendamentos, documentos, medicamentos] = await Promise.all([
        base44.entities.Agendamento.filter(
          { paciente_id: pacienteId },
          { sort: "-data", limit: 100 }
        ),
        base44.entities.Documento.filter(
          { paciente_id: pacienteId },
          { sort: "-created_date", limit: 100 }
        ),
        base44.entities.Medicamento.filter({ paciente_id: pacienteId }, { sort: "nome", limit: 100 }),
      ]);
      const lista = itens(agendamentos);
      return {
        nome: lista[0]?.paciente_nome ?? "",
        agendamentos: lista,
        documentos: itens(documentos),
        medicamentos: itens(medicamentos),
      };
    },
  });

  const vazio =
    !isLoading &&
    data?.agendamentos.length === 0 &&
    data?.documentos.length === 0 &&
    data?.medicamentos.length === 0;

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-5">
        <Link
          to="/prontuarios"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Voltar aos prontuários
        </Link>

        {isLoading ? (
          <LoadingState label="Abrindo o prontuário..." />
        ) : vazio ? (
          <EmptyState
            icon={Users}
            title="Nenhum registro deste paciente"
            description="Os atendimentos aparecem aqui depois do primeiro agendamento feito com você."
          />
        ) : (
          <>
            <PageHeader eyebrow="Prontuário" title={data?.nome || "Paciente"} />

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
                        {formatarData(item.data)} · {item.hora_inicio} · {item.terapia || "Atendimento"}
                      </span>
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        {item.local}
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
                Medicações prescritas por você ({data?.medicamentos.length ?? 0})
              </h2>
              {data?.medicamentos.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">Nenhuma medicação prescrita.</p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {data.medicamentos.map((item) => (
                    <Linha key={item.id}>
                      <span className="font-medium text-foreground">
                        {item.nome} · {item.dose}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.frequencia || (item.horarios ?? []).join(", ")}
                        {item.ativo === false ? " · encerrada" : ""}
                      </span>
                    </Linha>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-4 card-shadow">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                Documentos que você emitiu ({data?.documentos.length ?? 0})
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