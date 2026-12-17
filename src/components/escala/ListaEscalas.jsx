import { Check, X } from "lucide-react";
import StatusPill from "@/components/common/StatusPill";
import { diaDaSemana, formatarData } from "@/lib/format";

// Linhas da escala, usadas no portal do profissional e no Painel de Gestão.
export default function ListaEscalas({ turnos, gestor, onStatus }) {
  return (
    <ul className="space-y-2">
      {turnos.map((item) => (
        <li
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 card-shadow"
        >
          <div className="min-w-0">
            {gestor && item.profissional_nome && (
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                {item.profissional_nome}
              </p>
            )}
            <div className="flex items-center gap-2">
              <p className="font-heading text-sm font-bold text-foreground">
                {formatarData(item.data)}
              </p>
              <StatusPill status={item.status} />
            </div>
            <p className="text-xs capitalize text-muted-foreground">{diaDaSemana(item.data)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {item.hora_inicio} — {item.hora_fim} · {item.tipo}
              {item.local ? ` · ${item.local}` : ""}
            </p>
          </div>
          {gestor && item.status === "previsto" && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onStatus(item.id, "cumprido", "Turno marcado como cumprido.")}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:min-h-[40px]"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Cumprido
              </button>
              <button
                type="button"
                onClick={() => onStatus(item.id, "falta", "Falta registrada.")}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-border px-3 text-xs font-semibold text-muted-foreground hover:bg-muted sm:min-h-[40px]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Falta
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}