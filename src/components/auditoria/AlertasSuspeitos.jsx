import { ShieldAlert, ShieldCheck } from "lucide-react";
import { formatarDataHora } from "@/lib/format";

const NIVEL = {
  alto: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30",
  medio:
    "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
};

export default function AlertasSuspeitos({ alertas = [] }) {
  if (alertas.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 card-shadow">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">Nenhuma atividade suspeita</p>
          <p className="text-xs text-muted-foreground">
            Acessos e atividades das últimas 24 horas estão dentro do esperado.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {alertas.map((alerta, indice) => (
        <li
          key={`${alerta.titulo}-${indice}`}
          className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 card-shadow"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-muted text-destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-foreground">{alerta.titulo}</p>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                  NIVEL[alerta.nivel] ?? NIVEL.medio
                }`}
              >
                {alerta.nivel === "alto" ? "Alto" : "Médio"}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{alerta.detalhe}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatarDataHora(alerta.quando)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}