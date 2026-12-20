import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Loader2, MessagesSquare } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { exportarQueixasProfissionais } from "@/lib/relatorios-fns";
import { baixarPdf } from "@/lib/pdf-baixar";
import { TIPO_ROTULO } from "@/lib/rotulos";
import { BOTAO_SECUNDARIO } from "@/lib/ui";

/**
 * Relatório das queixas enviadas pelos profissionais, agrupadas por assunto.
 * Visível apenas para a direção (a página já restringe o acesso).
 */
export default function PrincipaisQueixas({ registros }) {
  const [exportando, setExportando] = useState(false);
  const gerarPdf = useServerFn(exportarQueixasProfissionais);

  const queixas = useMemo(
    () => registros.filter((item) => item.autor_perfil === "profissional"),
    [registros]
  );

  const principais = useMemo(() => {
    const mapa = new Map();
    queixas.forEach((item) => {
      const chave = (item.assunto || "Sem assunto").trim();
      const atual = mapa.get(chave) ?? { assunto: chave, tipo: item.tipo, total: 0 };
      atual.total += 1;
      mapa.set(chave, atual);
    });
    return Array.from(mapa.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [queixas]);

  const exportar = async () => {
    if (!queixas.length) {
      toast.error("Nenhuma queixa de profissional para exportar.");
      return;
    }
    setExportando(true);
    try {
      // O PDF é montado no servidor, direto dos registros guardados.
      const resultado = await gerarPdf();
      if (resultado?.vazio) {
        toast.error("Nenhuma queixa de profissional para exportar.");
        return;
      }
      baixarPdf(resultado.nome, resultado.base64);
      toast.success("Relatório de queixas exportado em PDF.");
    } catch {
      toast.error("Não foi possível gerar o PDF.");
    } finally {
      setExportando(false);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-primary">
            <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Restrito à direção
          </p>
          <h2 className="mt-1 font-heading text-lg font-bold text-foreground">
            Principais queixas dos profissionais
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {queixas.length === 0
              ? "Nenhuma queixa registrada pelos profissionais até o momento."
              : `${queixas.length} queixa(s) recebida(s) dos profissionais.`}
          </p>
        </div>
        <button
          type="button"
          onClick={exportar}
          disabled={exportando || queixas.length === 0}
          className={BOTAO_SECUNDARIO}
        >
          {exportando ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          Exportar em PDF
        </button>
      </div>

      {principais.length > 0 && (
        <ul className="mt-4 space-y-2">
          {principais.map((item) => (
            <li
              key={item.assunto}
              className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{item.assunto}</p>
                <p className="text-xs text-muted-foreground">
                  {TIPO_ROTULO[item.tipo] ?? item.tipo}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
                {item.total}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}