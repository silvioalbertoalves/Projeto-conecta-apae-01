import { BookOpenCheck, Info } from "lucide-react";

const FONTE = {
  "CID-10": "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
  "CID-11":
    "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30",
  MIF: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  "DSM-5-TR":
    "bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:ring-purple-500/30",
};

export default function ResultadoCid({ resultado }) {
  const resultados = resultado?.resultados ?? [];

  if (resultados.length === 0) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-dashed border-border bg-card p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-foreground">Nenhum resultado encontrado</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Tente o nome do diagnóstico, um código parcial ou outro termo clínico.
            {resultado?.aviso ? ` ${resultado.aviso}` : ""}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {resultados.length} resultado(s) para “{resultado.termo}”
      </p>

      <ul className="space-y-2.5">
        {resultados.map((item, indice) => (
          <li
            key={`${item.fonte}-${item.codigo ?? indice}`}
            className="rounded-2xl border border-border bg-card p-4 card-shadow"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ring-1 ${
                  FONTE[item.fonte] ?? FONTE["CID-10"]
                }`}
              >
                {item.fonte}
              </span>
              {item.codigo && (
                <span className="rounded-lg bg-muted px-2 py-1 font-mono text-xs font-bold text-foreground">
                  {item.codigo}
                </span>
              )}
              {item.confianca === "aproximada" && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                  aproximada
                </span>
              )}
            </div>

            <p className="mt-2 font-heading text-sm font-bold text-foreground">{item.titulo}</p>
            {item.grupo && (
              <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {item.grupo}
              </p>
            )}
            <p className="mt-1.5 text-sm text-foreground/90">{item.descricao}</p>
            {item.notas && (
              <p className="mt-2 rounded-xl bg-muted/70 px-3 py-2 text-xs text-muted-foreground">
                {item.notas}
              </p>
            )}
          </li>
        ))}
      </ul>

      <div className="flex items-start gap-2 rounded-2xl border border-border bg-card p-3">
        <BookOpenCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-xs text-muted-foreground">
          Apoio à consulta: confira sempre na fonte oficial antes de registrar o diagnóstico no
          prontuário. O DSM-5-TR é protegido por direitos autorais, por isso trazemos apenas a
          referência e um resumo.
        </p>
      </div>
    </div>
  );
}