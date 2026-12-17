import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Download, Printer, PenLine, Loader2, Wifi } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { assinarDocumento, registrarAcessoDocumento } from "@/lib/server-fns";
import { baixarElementoComoPdf } from "@/lib/pdf";
import AppShell from "@/components/layout/AppShell";
import DocumentSheet from "@/components/documentos/DocumentSheet";
import HistoricoAcesso from "@/components/documentos/HistoricoAcesso";
import ModeloPicker from "@/components/documentos/ModeloPicker";
import StatusPill from "@/components/common/StatusPill";
import { AREA, BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/documentos/$documentoId")({
  head: () => ({ meta: [{ title: "Documento · Conecta Apae Oeiras" }] }),
  component: DocumentoPage,
});

function DocumentoPage() {
  const { documentoId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const queryClient = useQueryClient();
  const [conteudo, setConteudo] = useState("");
  const [assinando, setAssinando] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const folhaRef = useRef(null);

  const { data: documento, isLoading } = useQuery({
    queryKey: ["documento", documentoId],
    queryFn: () => base44.entities.Documento.get(documentoId),
  });

  useEffect(() => {
    if (documento?.conteudo) setConteudo(documento.conteudo);
  }, [documento?.conteudo]);

  // Registra a abertura uma única vez por visita, direto no servidor.
  const auditado = useRef(false);
  useEffect(() => {
    if (!documento?.id || auditado.current) return;
    auditado.current = true;
    registrarAcessoDocumento({
      data: { documento_id: documento.id, acao: "visualizou" },
    }).catch(() => {});
  }, [documento?.id]);

  const imprimir = () => {
    if (documento?.id) {
      registrarAcessoDocumento({
        data: { documento_id: documento.id, acao: "imprimiu" },
      }).catch(() => {});
    }
    window.print();
  };

  // O profissional responsável (e a direção) exporta o documento assinado em PDF.
  const baixarPdf = async () => {
    if (!folhaRef.current) return;
    setGerandoPdf(true);
    try {
      const nome = `${documento.tipo === "atestado" ? "atestado" : "declaracao"}-${
        documento.paciente_nome || "paciente"
      }.pdf`;
      await baixarElementoComoPdf(folhaRef.current, nome);
      if (documento?.id) {
        registrarAcessoDocumento({
          data: { documento_id: documento.id, acao: "imprimiu" },
        }).catch(() => {});
      }
      toast.success("PDF gerado.");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível gerar o PDF.");
    } finally {
      setGerandoPdf(false);
    }
  };

  const assinar = async () => {
    if (conteudo.trim().length < 20) {
      toast.error("Redija o conteúdo do documento antes de assinar.");
      return;
    }
    setAssinando(true);
    try {
      await assinarDocumento({ data: { id: documentoId, conteudo } });
      await queryClient.invalidateQueries({ queryKey: ["documento", documentoId] });
      await queryClient.invalidateQueries({ queryKey: ["documentos"] });
      toast.success("Documento assinado e liberado para impressão.");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível assinar o documento.");
    } finally {
      setAssinando(false);
    }
  };

  // Mesma regra do servidor: só o profissional responsável (ou um admin) redige e assina.
  const podeEditar =
    documento &&
    documento.status !== "assinado" &&
    (documento.profissional_id === user.id || user.role === "admin");

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/documentos"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar
          </Link>
          <div className="flex items-center gap-2">
            {documento && <StatusPill status={documento.status} />}
            <button
              type="button"
              onClick={imprimir}
              disabled={documento?.status !== "assinado"}
              className={BOTAO_SECUNDARIO}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={baixarPdf}
              disabled={documento?.status !== "assinado" || gerandoPdf}
              className={BOTAO_SECUNDARIO}
            >
              {gerandoPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              Baixar PDF
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </div>
        ) : !documento ? (
          <p className="py-20 text-center text-sm text-muted-foreground">Documento não encontrado.</p>
        ) : (
          <>
            <div className="no-print rounded-2xl border border-border bg-card p-4 card-shadow">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                Impressão direta por Wi-Fi
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Este documento é emitido em papel timbrado. O profissional responsável e a direção
                podem imprimir pela rede local da clínica ou baixar o PDF assinado.
              </p>
            </div>

            {podeEditar && (
              <section className="no-print rounded-2xl border border-border bg-card p-5 card-shadow">
                <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                  <PenLine className="h-4 w-4 text-primary" aria-hidden="true" />
                  Redigir e assinar
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  A data e a hora da assinatura são registradas no momento em que você assinar.
                </p>
                <ModeloPicker
                  tipo={documento.tipo}
                  onEscolher={(modelo) => setConteudo(modelo.texto)}
                />
                <textarea
                  rows={10}
                  value={conteudo}
                  onChange={(event) => setConteudo(event.target.value)}
                  placeholder="Atesto, para os devidos fins, que..."
                  className={`${AREA} mt-3`}
                />
                <button
                  type="button"
                  onClick={assinar}
                  disabled={assinando}
                  className={`${BOTAO_PRIMARIO} mt-3 w-full sm:w-auto`}
                >
                  {assinando ? "Assinando..." : "Assinar e emitir"}
                </button>
              </section>
            )}

            <div ref={folhaRef}>
              <DocumentSheet documento={documento} />
            </div>
            {user.role === "admin" && <HistoricoAcesso documentoId={documento.id} />}
          </>
        )}
      </div>
    </AppShell>
  );
}