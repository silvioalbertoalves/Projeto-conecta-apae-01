import { Search, X } from "lucide-react";
import { CAMPO } from "@/lib/ui";

// Barra de filtros usada nas listas de documentos, ouvidoria e escalas.
export default function FiltroLista({
  nome,
  data,
  onNome,
  onData,
  placeholder = "Buscar por nome",
  rotuloData = "Filtrar por data",
}) {
  const ativo = Boolean(nome || data);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          value={nome}
          onChange={(event) => onNome(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className={`${CAMPO} pl-9`}
        />
      </div>
      <input
        type="date"
        value={data}
        onChange={(event) => onData(event.target.value)}
        aria-label={rotuloData}
        className={`${CAMPO} sm:w-44`}
      />
      {ativo && (
        <button
          type="button"
          onClick={() => {
            onNome("");
            onData("");
          }}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Limpar
        </button>
      )}
    </div>
  );
}