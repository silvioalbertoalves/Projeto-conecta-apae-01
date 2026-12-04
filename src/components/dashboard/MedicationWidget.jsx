import { Pill, Clock } from "lucide-react";

export default function MedicationWidget({ medications = [], compact = false }) {
  const next = medications[0];

  if (compact) {
    return (
      <div className="rounded-2xl border border-border bg-card p-4 card-shadow">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          <Pill className="h-3.5 w-3.5" aria-hidden="true" />
          Próxima dose
        </p>
        <p className="mt-2 font-heading text-base font-bold text-foreground">
          {next ? next.name : "Nenhuma medicação"}
        </p>
        <p className="text-xs text-muted-foreground">
          {next ? `${next.dose} · ${next.nextAt}` : "Cadastre suas medicações"}
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
      <header className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-base font-bold text-foreground">Minhas medicações</h2>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-primary">
          {medications.length} em uso
        </span>
      </header>

      <ul className="mt-4 space-y-2">
        {medications.map((med) => (
          <li
            key={med.name}
            className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background px-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{med.name}</p>
              <p className="truncate text-xs text-muted-foreground">{med.dose}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold text-primary ring-1 ring-border">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {med.times.join(" · ")}
            </div>
          </li>
        ))}
      </ul>
      {medications.length === 0 && (
        <p className="mt-4 rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
          Nenhuma medicação cadastrada.
        </p>
      )}
    </section>
  );
}