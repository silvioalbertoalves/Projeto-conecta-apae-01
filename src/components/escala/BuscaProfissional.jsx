import { Search, X } from "lucide-react";
import { CAMPO } from "@/lib/ui";

export default function BuscaProfissional({ valor, onChange, total }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3 card-shadow">
      <label htmlFor="busca-profissional" className="sr-only">
        Buscar profissional
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="busca-profissional"
          type="search"
          value={valor}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Buscar profissional pelo nome"
          className={`${CAMPO} pl-9 ${valor ? "pr-11" : ""}`}
        />
        {valor && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Limpar busca"
            className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {total} {total === 1 ? "turno encontrado" : "turnos encontrados"}
      </p>
    </div>
  );
}