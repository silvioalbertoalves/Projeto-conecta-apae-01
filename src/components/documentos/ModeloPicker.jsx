import { FileText } from "lucide-react";
import { CAMPOS_AUTOMATICOS, MODELOS } from "@/lib/modelos";

export default function ModeloPicker({ tipo, onEscolher }) {
  const modelos = MODELOS.filter((modelo) => modelo.tipo === tipo);

  return (
    <div className="mt-3 rounded-xl border border-dashed border-border p-3">
      <p className="text-xs font-semibold text-foreground">Modelos prontos</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {modelos.map((modelo) => (
          <button
            key={modelo.id}
            type="button"
            onClick={() => onEscolher(modelo)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/70"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            {modelo.titulo}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {CAMPOS_AUTOMATICOS.map((campo) => campo.rotulo).join(", ")} são preenchidos
        automaticamente no papel timbrado, na hora da impressão.
      </p>
    </div>
  );
}