import { CalendarDays, Clock, MapPin, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { formatarDataCurta, diaDaSemana } from "@/lib/format";
import StatusPill from "@/components/common/StatusPill";

export default function NextAppointmentCard({ agendamento }) {
  if (!agendamento) {
    return (
      <div className="rounded-2xl border border-dashed border-primary-foreground/25 bg-primary-foreground/5 p-5 text-sm text-primary-foreground/80">
        Nenhuma consulta agendada pela Central de Regulação.
      </div>
    );
  }

  const { dia, mes } = formatarDataCurta(agendamento.data);

  return (
    <div className="rounded-2xl bg-card p-5 card-shadow">
      <div className="flex items-start gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
          <span className="font-display text-2xl font-extrabold leading-none">{dia}</span>
          <span className="mt-0.5 text-xs font-bold uppercase tracking-widest">{mes}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Próxima consulta
            </p>
            <StatusPill status={agendamento.status} />
          </div>
          <p className="mt-1 truncate font-heading text-lg font-bold text-foreground">
            {agendamento.terapia}
          </p>
          <p className="truncate text-sm text-muted-foreground">{agendamento.profissional_nome}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {agendamento.hora_inicio}
              {agendamento.hora_fim ? ` — ${agendamento.hora_fim}` : ""}
            </span>
            {agendamento.local && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {agendamento.local}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {diaDaSemana(agendamento.data)}
            </span>
          </div>
        </div>
      </div>
      <Link
        to="/agenda"
        className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Ver minha agenda
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}