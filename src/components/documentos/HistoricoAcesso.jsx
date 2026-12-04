import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { formatarDataHora } from "@/lib/format";

const ROTULOS = {
  visualizou: "Abriu o documento",
  assinou: "Assinou",
  imprimiu: "Imprimiu",
};

export default function HistoricoAcesso({ documentoId }) {
  const { data: eventos = [], isLoading } = useQuery({
    queryKey: ["auditoria", documentoId],
    queryFn: async () => {
      const resposta = await base44.entities.Auditoria.filter(
        { documento_id: documentoId },
        { sort: "-created_date", limit: 20 }
      );
      return Array.isArray(resposta) ? resposta : resposta?.items ?? [];
    },
  });

  return (
    <section className="no-print rounded-2xl border border-border bg-card p-5 card-shadow">
      <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
        <History className="h-4 w-4 text-primary" aria-hidden="true" />
        Trilha de auditoria
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Registro de quem abriu, assinou e imprimiu este documento.
      </p>

      {isLoading ? (
        <p className="mt-3 text-xs text-muted-foreground">Carregando registros...</p>
      ) : eventos.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">Nenhum registro ainda.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {eventos.map((evento) => (
            <li key={evento.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
              <span className="text-sm text-foreground">
                <span className="font-semibold">{ROTULOS[evento.acao] ?? evento.acao}</span>
                {" · "}
                {evento.usuario_nome || evento.usuario_email || "Usuário"}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {formatarDataHora(evento.quando || evento.created_date)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}