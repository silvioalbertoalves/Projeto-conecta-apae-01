import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FilePlus2, FileText, ArrowRight, Search } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import FiltroLista from "@/components/common/FiltroLista";
import DocumentRequestDialog from "@/components/documentos/DocumentRequestDialog";
import NewDocumentDialog from "@/components/documentos/NewDocumentDialog";
import { agendamentosQuery, documentosQuery, profissionaisQuery } from "@/lib/queries";
import { formatarData } from "@/lib/format";
import { filtrarPorNomeEData } from "@/lib/filtros";
import { BOTAO_PRIMARIO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/documentos/")({
  head: () => ({ meta: [{ title: "Documentos · Conecta Apae Oeiras" }] }),
  component: DocumentosPage,
});

function DocumentosPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const [dialogo, setDialogo] = useState(null);
  const [limite, setLimite] = useState(20);
  const [nome, setNome] = useState("");
  const [data, setData] = useState("");

  const { data: documentos = [], isLoading } = useQuery(documentosQuery);
  const { data: profissionais = [] } = useQuery(profissionaisQuery);
  const { data: agendamentos = [] } = useQuery(agendamentosQuery);

  const pacientes = useMemo(() => {
    const mapa = new Map();
    agendamentos
      .filter((item) => item.profissional_id === user.id)
      .forEach((item) => {
        if (item.paciente_id && !mapa.has(item.paciente_id)) {
          mapa.set(item.paciente_id, { id: item.paciente_id, nome: item.paciente_nome });
        }
      });
    return Array.from(mapa.values());
  }, [agendamentos, user.id]);

  const visiveis = filtrarPorNomeEData(documentos, {
    nome,
    data,
    camposNome: [role === "profissional" ? "paciente_nome" : "profissional_nome"],
    camposData: ["created_date", "assinatura_data"],
  });

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Documentos"
          title={role === "profissional" ? "Solicitações de documentos" : "Meus documentos"}
          description={
            role === "profissional"
              ? "Redija, assine e libere atestados e declarações em papel timbrado."
              : "Solicite atestados e declarações e imprima os documentos assinados."
          }
          action={
            <button
              type="button"
              onClick={() => setDialogo(role === "profissional" ? "novo" : "solicitar")}
              className={BOTAO_PRIMARIO}
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              {role === "profissional" ? "Novo documento" : "Solicitar documento"}
            </button>
          }
        />

        <FiltroLista
          nome={nome}
          data={data}
          onNome={setNome}
          onData={setData}
          placeholder={
            role === "profissional" ? "Buscar por paciente" : "Buscar por profissional"
          }
        />

        {isLoading ? (
          <LoadingState label="Carregando documentos..." />
        ) : documentos.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Nenhum documento"
            description={
              role === "profissional"
                ? "As solicitações dos pacientes e os documentos que você criar aparecerão aqui."
                : "Solicite seu primeiro atestado ou declaração."
            }
          />
        ) : visiveis.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Nenhum documento encontrado"
            description="Ajuste o nome ou a data para localizar o documento."
          />
        ) : (
          <ul className="space-y-3">
            {visiveis.slice(0, limite).map((item) => (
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
                      {role === "profissional" ? item.paciente_nome : item.profissional_nome || "A definir"} ·{" "}
                      {formatarData(item.created_date?.slice(0, 10))}
                    </p>
                    {item.finalidade && (
                      <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{item.finalidade}</p>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
            {visiveis.length > limite && (
              <li>
                <button
                  type="button"
                  onClick={() => setLimite((atual) => atual + 20)}
                  className="w-full rounded-2xl border border-dashed border-border bg-card px-4 py-3 text-sm font-semibold text-primary hover:bg-muted"
                >
                  Mostrar mais documentos
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      <DocumentRequestDialog
        open={dialogo === "solicitar"}
        onOpenChange={(aberto) => setDialogo(aberto ? "solicitar" : null)}
        user={user}
        profissionais={profissionais}
      />
      <NewDocumentDialog
        open={dialogo === "novo"}
        onOpenChange={(aberto) => setDialogo(aberto ? "novo" : null)}
        user={user}
        pacientes={pacientes}
      />
    </AppShell>
  );
}