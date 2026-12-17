import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, FileWarning, Megaphone } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { auditar } from "@/lib/auditoria";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import ResumoGestao from "@/components/gestao/ResumoGestao";
import AtestadoPendente from "@/components/gestao/AtestadoPendente";
import AvisoAtivo from "@/components/gestao/AvisoAtivo";
import BuscaPacientes from "@/components/gestao/BuscaPacientes";
import GraficosAtendimentos from "@/components/gestao/GraficosAtendimentos";
import RelatorioMensalPdf from "@/components/gestao/RelatorioMensalPdf";
import RelatoriosAutomaticos from "@/components/gestao/RelatoriosAutomaticos";
import DocumentosEmitidos from "@/components/gestao/DocumentosEmitidos";
import AcessoPerfis from "@/components/gestao/AcessoPerfis";
import ListaOuvidoria from "@/components/ouvidoria/ListaOuvidoria";
import EscalasDaRede from "@/components/escala/EscalasDaRede";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { itens } from "@/lib/format";

export const Route = createFileRoute("/_authed/gestao")({
  head: () => ({ meta: [{ title: "Painel de gestão · Conecta Apae Oeiras" }] }),
  component: GestaoPage,
});

function GestaoPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const ehGestor = user.role === "admin";
  const queryClient = useQueryClient();

  const { data: atestados = [], isLoading: carregandoAtestados } = useQuery({
    queryKey: ["gestao", "atestados"],
    queryFn: async () =>
      itens(
        await base44.entities.JustificativaFalta.filter(
          { status: "pendente" },
          { sort: "data_falta", limit: 100 }
        )
      ),
    enabled: ehGestor,
  });

  const { data: avisos = [], isLoading: carregandoAvisos } = useQuery({
    queryKey: ["gestao", "avisos"],
    queryFn: async () =>
      itens(
        await base44.entities.Aviso.filter(
          { ativo: { $ne: false } },
          { sort: "-created_date", limit: 100 }
        )
      ),
    enabled: ehGestor,
  });

  const invalidar = () => {
    queryClient.invalidateQueries({ queryKey: ["gestao"] });
    queryClient.invalidateQueries({ queryKey: ["justificativas"] });
    queryClient.invalidateQueries({ queryKey: ["avisos"] });
  };

  const decidir = useMutation({
    mutationFn: async ({ id, status, parecer }) => {
      const atualizada = await base44.entities.JustificativaFalta.update(id, {
        status,
        parecer: parecer?.trim() || "",
      });
      auditar("editar", "JustificativaFalta", id);
      return atualizada;
    },
    onSuccess: (_resultado, variaveis) =>
      toast.success(
        variaveis.status === "aprovada" ? "Atestado aprovado." : "Atestado recusado."
      ),
    onError: (error) => toast.error(error?.message ?? "Não foi possível registrar a decisão."),
    onSettled: invalidar,
  });

  const encerrar = useMutation({
    mutationFn: (id) => base44.entities.Aviso.update(id, { ativo: false }),
    onSuccess: () => toast.success("Aviso encerrado."),
    onError: (error) => toast.error(error?.message ?? "Não foi possível encerrar o aviso."),
    onSettled: invalidar,
  });

  const abrirAtestado = async (uri) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri });
      window.open(signed_url, "_blank", "noopener");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível abrir o atestado.");
    }
  };

  if (!ehGestor) {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="Este painel é exclusivo da direção e dos gestores da APAE."
        />
      </AppShell>
    );
  }

  const atestadoEmDecisao = decidir.isPending ? decidir.variables?.id : "";

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Gestão"
          title="Painel de gestão"
          description="Atestados aguardando análise e avisos ativos de toda a rede APAE em um só lugar."
        />

        <Tabs defaultValue="visao">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="visao">Visão geral</TabsTrigger>
            <TabsTrigger value="documentos">Documentos</TabsTrigger>
            <TabsTrigger value="ouvidoria">Ouvidoria</TabsTrigger>
            <TabsTrigger value="escalas">Escalas</TabsTrigger>
          </TabsList>

          <TabsContent value="visao" className="mt-6 space-y-8">
        <AcessoPerfis role={role} />

        <BuscaPacientes />

        <ResumoGestao atestados={atestados.length} avisos={avisos.length} />

        <GraficosAtendimentos ativo={ehGestor} />

        <RelatoriosAutomaticos />

        <section className="space-y-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">Relatório mensal em PDF</h2>
            <p className="text-sm text-muted-foreground">
              Escolha o mês e exporte o resumo de atendimentos realizados e de faltas por
              profissional.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 card-shadow">
            <RelatorioMensalPdf />
          </div>
        </section>

        <section id="atestados" className="scroll-mt-24 space-y-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">Atestados pendentes</h2>
            <p className="text-sm text-muted-foreground">
              Justificativas de falta com atestado aguardando parecer da gestão.
            </p>
          </div>

          {carregandoAtestados ? (
            <LoadingState label="Carregando atestados..." />
          ) : atestados.length === 0 ? (
            <EmptyState
              icon={FileWarning}
              title="Nenhum atestado pendente"
              description="Todas as justificativas enviadas pelos profissionais já foram analisadas."
            />
          ) : (
            <ul className="space-y-3">
              {atestados.map((item) => (
                <AtestadoPendente
                  key={item.id}
                  item={item}
                  decidindo={atestadoEmDecisao === item.id}
                  onAbrirAtestado={abrirAtestado}
                  onDecidir={(registro, status, parecer) =>
                    decidir.mutate({ id: registro.id, status, parecer })
                  }
                />
              ))}
            </ul>
          )}
        </section>

        <section id="avisos" className="scroll-mt-24 space-y-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">Avisos ativos</h2>
            <p className="text-sm text-muted-foreground">
              Comunicados em vigor para pacientes e profissionais da rede.
            </p>
          </div>

          {carregandoAvisos ? (
            <LoadingState label="Carregando avisos..." />
          ) : avisos.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="Nenhum aviso ativo"
              description="Não há comunicados em vigor neste momento."
            />
          ) : (
            <ul className="space-y-3">
              {avisos.map((item) => (
                <AvisoAtivo
                  key={item.id}
                  item={item}
                  encerrando={encerrar.isPending && encerrar.variables === item.id}
                  onEncerrar={(id) => encerrar.mutate(id)}
                />
              ))}
            </ul>
          )}
        </section>
          </TabsContent>

          <TabsContent value="documentos" className="mt-6">
            <DocumentosEmitidos />
          </TabsContent>

          <TabsContent value="ouvidoria" className="mt-6">
            <ListaOuvidoria />
          </TabsContent>

          <TabsContent value="escalas" className="mt-6">
            <EscalasDaRede />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}