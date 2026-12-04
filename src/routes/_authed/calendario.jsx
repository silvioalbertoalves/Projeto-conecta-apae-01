import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarHeart } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import YearCalendar from "@/components/calendario/YearCalendar";
import EventosDoAno from "@/components/calendario/EventosDoAno";
import LoadingState from "@/components/common/LoadingState";
import { agendamentosQuery, eventosQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authed/calendario")({
  head: () => ({ meta: [{ title: "Calendário · Conecta Apae Oeiras" }] }),
  component: CalendarioPage,
});

function CalendarioPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const [ano, setAno] = useState(new Date().getFullYear());

  const { data: eventos = [], isLoading: carregandoEventos } = useQuery(eventosQuery);
  const { data: agendamentos = [], isLoading: carregandoAgenda } = useQuery(agendamentosQuery);

  const doAno = eventos.filter((item) => item.data?.startsWith(String(ano)));
  const consultas = agendamentos.filter((item) => item.data?.startsWith(String(ano)));
  const anos = [ano - 1, ano, ano + 1];

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Calendário"
          title="Calendário do ano"
          description="Feriados do Piauí e de Oeiras, datas comemorativas e da APAE, e suas consultas. Toque em um dia para ver os detalhes."
          action={
            <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
              {anos.map((valor) => (
                <button
                  key={valor}
                  type="button"
                  onClick={() => setAno(valor)}
                  className={`min-h-[36px] rounded-full px-3 text-xs font-semibold transition-colors ${
                    valor === ano
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {valor}
                </button>
              ))}
            </div>
          }
        />

        {carregandoEventos || carregandoAgenda ? (
          <LoadingState label="Carregando o calendário..." />
        ) : doAno.length === 0 && consultas.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-4 py-6 text-sm text-muted-foreground">
            <CalendarHeart className="h-4 w-4" aria-hidden="true" />
            Nenhuma data cadastrada para {ano}.
          </p>
        ) : (
          <>
            <YearCalendar ano={ano} eventos={doAno} agendamentos={consultas} />
            <EventosDoAno ano={ano} eventos={doAno} />
          </>
        )}
      </div>
    </AppShell>
  );
}