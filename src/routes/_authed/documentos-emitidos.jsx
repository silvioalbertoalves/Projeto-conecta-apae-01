import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Building2, Download, FileCheck2, Loader2 } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import { documentosQuery } from "@/lib/queries";
import { formatarData } from "@/lib/format";
import { exportarDocumentosPdf } from "@/lib/pdfRelatorios";
import { BOTAO_PRIMARIO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/documentos-emitidos")({
  head: () => ({ meta: [{ title: "Documentos emitidos · Conecta Apae Oeiras" }] }),
  component: DocumentosEmitidosPage,
});

function Resumo({ rotulo, valor }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{rotulo}</p>
      <p className="mt-1 font-display text-2xl font-extrabold text-foreground">{valor}</p>
    </div>
  );
}

function DocumentosEmitidosPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const ehGestor = user.role === "admin";
  const [exportando, setExportando] = useState(false);

  const { data: documentos = [], isLoading } = useQuery({
    ...documentosQuery,
    enabled: ehGestor,
  });

  if (!ehGestor) {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="A conferência dos documentos emitidos é exclusiva da direção da APAE."
        />
      </AppShell>
    );
  }

  const assinados = documentos.filter((item) => item.status === "assinado").length;
  const aguardando = documentos.length - assinados;

  const exportar = async () => {
    if (!documentos.length) {
      toast.error("Nenhum documento para exportar.");
      return;
    }
    setExportando(true);
    try {
      exportarDocumentosPdf(documentos);
      toast.success(`${documentos.length} documento(s) exportado(s) em PDF.`);
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível gerar o PDF.");
    } finally {
      setExportando(false);
    }
  };

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Gestão"
          title="Documentos emitidos"
          description="Todos os atestados e declarações gerados pelos profissionais, para conferência rápida."
          action={
            <button
              type="button"
              onClick={exportar}
              disabled={exportando || isLoading || documentos.length === 0}
              className={BOTAO_PRIMARIO}
            >
              {exportando ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              Exportar todos em PDF
            </button>
          }
        />

        <div className="grid grid-cols-3 gap-3">
          <Resumo rotulo="Emitidos" valor={documentos.length} />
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
        ) : (
          <ul className="space-y-3">
            {documentos.map((item) => (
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
    </AppShell>
  );
}