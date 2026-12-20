import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Download, FileCheck2, Loader2, Search } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import FiltroLista from "@/components/common/FiltroLista";
import { documentosQuery } from "@/lib/queries";
import { formatarData } from "@/lib/format";
import { filtrarPorNomeEData } from "@/lib/filtros";
import { useServerFn } from "@tanstack/react-start";
import { exportarDocumentosEmitidos } from "@/lib/relatorios-fns";
import { baixarPdf } from "@/lib/pdf-baixar";
import { BOTAO_PRIMARIO } from "@/lib/ui";

function Resumo({ rotulo, valor }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{rotulo}</p>
      <p className="mt-1 font-display text-2xl font-extrabold text-foreground">{valor}</p>
    </div>
  );
}

// Lista completa dos atestados e declarações emitidos, com filtros e exportação em PDF.
// Usada na aba do Painel de Gestão e na página Documentos emitidos.
export default function DocumentosEmitidos() {
  const [exportando, setExportando] = useState(false);
  const [nome, setNome] = useState("");
  const [data, setData] = useState("");

  const { data: documentos = [], isLoading } = useQuery(documentosQuery);

  const visiveis = filtrarPorNomeEData(documentos, {
    nome,
    data,
    camposNome: ["paciente_nome", "profissional_nome"],
    camposData: ["assinatura_data", "created_date"],
  });

  const assinados = visiveis.filter((item) => item.status === "assinado").length;
  const aguardando = visiveis.length - assinados;

  const gerarPdf = useServerFn(exportarDocumentosEmitidos);

  const exportar = async () => {
    if (!visiveis.length) {
      toast.error("Nenhum documento para exportar.");
      return;
    }
    setExportando(true);
    try {
      // O PDF é montado no servidor com os mesmos filtros da tela.
      const resultado = await gerarPdf({ data: { nome, data } });
      if (resultado?.vazio) {
        toast.error("Nenhum documento para exportar.");
        return;
      }
      baixarPdf(resultado.nome, resultado.base64);
      toast.success(`${resultado.total} documento(s) exportado(s) em PDF.`);
    } catch {
      toast.error("Não foi possível gerar o PDF.");
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-bold text-foreground">Documentos emitidos</h2>
          <p className="text-sm text-muted-foreground">
            Todos os atestados e declarações gerados pelos profissionais, para conferência.
          </p>
        </div>
        <button
          type="button"
          onClick={exportar}
          disabled={exportando || isLoading || visiveis.length === 0}
          className={BOTAO_PRIMARIO}
        >
          {exportando ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          Exportar em PDF
        </button>
      </div>

      <FiltroLista
        nome={nome}
        data={data}
        onNome={setNome}
        onData={setData}
        placeholder="Buscar por paciente ou profissional"
      />

      <div className="grid grid-cols-3 gap-3">
        <Resumo rotulo="Emitidos" valor={visiveis.length} />
        <Resumo rotulo="Assinados" valor={assinados} />
        <Resumo rotulo="Aguardando" valor={aguardando} />
      </div>

      {isLoading ? (
        <LoadingState label="Carregando documentos..." />
      ) : documentos.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="Nenhum documento emitido"
          description="Quando um profissional criar um atestado ou declaração, ele aparecerá aqui."
        />
      ) : visiveis.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nenhum documento encontrado"
          description="Ajuste o nome do paciente ou a data para localizar o documento."
        />
      ) : (
        <ul className="space-y-3">
          {visiveis.map((item) => (
            <li key={item.id}>
              <Link
                to="/documentos/$documentoId"
                params={{ documentoId: item.id }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 card-shadow transition-colors hover:bg-muted/40"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-heading text-sm font-bold text-foreground">
                      {item.tipo === "atestado" ? "Atestado" : "Declaração"}
                    </p>
                    <StatusPill status={item.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {item.paciente_nome || "Paciente"} · {item.profissional_nome || "Profissional"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Emitido em {formatarData((item.assinatura_data || item.created_date)?.slice(0, 10))}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}