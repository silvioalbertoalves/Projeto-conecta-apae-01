import { AlertTriangle, Building2, Info } from "lucide-react";
import { formatarData } from "@/lib/format";
import { BOTAO_SUTIL } from "@/lib/ui";

const TIPO = {
  ausencia_profissional: {
    rotulo: "Ausência de profissional",
    icone: AlertTriangle,
    cor: "text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/15",
  },
  problema_empresa: { rotulo: "Problema na empresa", icone: Building2, cor: "text-destructive bg-destructive/10" },
  geral: { rotulo: "Aviso geral", icone: Info, cor: "text-primary bg-secondary" },
};

export default function AvisoAtivo({ item, encerrando, onEncerrar }) {
  const meta = TIPO[item.tipo] ?? TIPO.geral;
  const Icone = meta.icone;

  return (
    <li className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.cor}`}>
          <Icone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading text-sm font-bold text-foreground">{item.titulo}</p>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
              {meta.rotulo}
            </span>
          </div>
          <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{item.mensagem}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {formatarData(item.data_inicio)}
            {item.data_fim ? ` até ${formatarData(item.data_fim)}` : ""}
            {item.profissional_nome ? ` · ${item.profissional_nome}` : ""}
            {item.criado_por_nome ? ` · publicado por ${item.criado_por_nome}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEncerrar(item.id)}
          disabled={encerrando}
          className={`${BOTAO_SUTIL} shrink-0`}
        >
          {encerrando ? "Encerrando..." : "Encerrar"}
        </button>
      </div>
    </li>
  );
}