import { useState } from "react";
import { Check, Loader2, Paperclip, X } from "lucide-react";
import { formatarData, formatarDataHora } from "@/lib/format";
import { AREA, BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/lib/ui";

export default function AtestadoPendente({ item, decidindo, onDecidir, onAbrirAtestado }) {
  const [parecer, setParecer] = useState("");

  return (
    <li className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-heading text-sm font-bold text-foreground">
            {item.profissional_nome || "Profissional"}
          </p>
          <p className="text-xs text-muted-foreground">
            Falta de {formatarData(item.data_falta)} · justificativa {item.tipo}
            {item.prazo_limite ? ` · prazo ${formatarData(item.prazo_limite)}` : ""}
          </p>
        </div>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
          Enviada em {formatarDataHora(item.created_date)}
        </span>
      </div>

      <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{item.motivo}</p>

      <div className="mt-3 space-y-2">
        {item.atestado_file_uri ? (
          <button
            type="button"
            onClick={() => onAbrirAtestado(item.atestado_file_uri)}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
            {item.atestado_nome || "Ver atestado"}
          </button>
        ) : (
          <p className="text-xs text-muted-foreground">Sem atestado anexado.</p>
        )}

        <textarea
          value={parecer}
          onChange={(event) => setParecer(event.target.value)}
          rows={2}
          placeholder="Parecer da gestão (opcional)"
          className={AREA}
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onDecidir(item, "aprovada", parecer)}
            disabled={decidindo}
            className={BOTAO_PRIMARIO}
          >
            {decidindo ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4" aria-hidden="true" />
            )}
            Aprovar
          </button>
          <button
            type="button"
            onClick={() => onDecidir(item, "recusada", parecer)}
            disabled={decidindo}
            className={BOTAO_SECUNDARIO}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Recusar
          </button>
        </div>
      </div>
    </li>
  );
}