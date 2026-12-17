import { formatarData, formatarDataLonga } from "@/lib/format";
import StatusPill from "@/components/common/StatusPill";
import { CalendarCheck2, Clock, MapPin } from "lucide-react";

export default function AppointmentCard({ agendamento, role, onComplete, onCancel }) {
  const pessoa =
    role === "profissional"
      ? { rotulo: "Paciente", nome: agendamento.paciente_nome }
      : { rotulo: "Profissional", nome: agendamento.profissional_nome };

  const podeConcluir =
    role === "profissional" && agendamento.status === "confirmado" && Boolean(onComplete);
  const podeCancelar = role === "admin" && ["solicitado", "confirmado"].includes(agendamento.status);

  return (
    <article className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-secondary px-2 py-1 text-xs font-bold text-primary">
              {formatarData(agendamento.data)}
            </span>
            <StatusPill status={agendamento.status} />
          </div>
          <p className="mt-2 font-heading text-base font-bold text-foreground">{agendamento.terapia}</p>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground/70">{pessoa.rotulo}:</span> {pessoa.nome || "—"}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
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
          </div>
          {agendamento.observacoes && (
            <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              {agendamento.observacoes}
            </p>
          )}
        </div>

        {(podeConcluir || podeCancelar) && (
          <div className="flex flex-wrap gap-2">
            {podeConcluir && (
              <button
                type="button"
                onClick={() => onComplete?.(agendamento)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                Marcar realizado
              </button>
            )}
            {podeCancelar && (
              <button
                type="button"
                onClick={() => onCancel?.(agendamento)}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-border px-3.5 text-xs font-semibold text-muted-foreground hover:bg-muted"
              >
                Cancelar
              </button>
            )}
          </div>
        )}
      </div>
      <p className="sr-only">{formatarDataLonga(agendamento.data)}</p>
    </article>
  );
}