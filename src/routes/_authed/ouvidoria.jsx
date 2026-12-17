import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessagesSquare, Plus, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { auditar } from "@/lib/auditoria";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import OuvidoriaDialog from "@/components/ouvidoria/OuvidoriaDialog";
import PrincipaisQueixas from "@/components/ouvidoria/PrincipaisQueixas";
import { ouvidoriaQuery } from "@/lib/queries";
import { formatarData } from "@/lib/format";
import { AREA, BOTAO_PRIMARIO } from "@/lib/ui";

const TIPO_ROTULO = {
  reclamacao: "Reclamação",
  elogio: "Elogio",
  sugestao: "Sugestão",
  duvida: "Dúvida",
};

export const Route = createFileRoute("/_authed/ouvidoria")({
  head: () => ({ meta: [{ title: "Ouvidoria · Conecta Apae Oeiras" }] }),
  component: OuvidoriaPage,
});

function OuvidoriaPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const queryClient = useQueryClient();
  const [dialogo, setDialogo] = useState(false);
  const [respostas, setRespostas] = useState({});

  const isAdmin = user.role === "admin";
  const ehProfissional = role === "profissional";

  // O conteúdo das manifestações é lido somente pela direção.
  const { data: registros = [], isLoading } = useQuery({
    ...ouvidoriaQuery,
    enabled: isAdmin,
  });

  const enviarResposta = useMutation({
    mutationFn: async ({ id, texto }) => {
      const atualizada = await base44.entities.Ouvidoria.update(id, {
        resposta: texto,
        status: "respondido",
      });
      auditar("editar", "Ouvidoria", id);
      return atualizada;
    },
    onMutate: async ({ id, texto }) => {
      await queryClient.cancelQueries({ queryKey: ["ouvidoria"] });
      const anterior = queryClient.getQueryData(["ouvidoria"]);
      queryClient.setQueryData(["ouvidoria"], (atual = []) =>
        atual.map((item) =>
          item.id === id ? { ...item, resposta: texto, status: "respondido" } : item
        )
      );
      return { anterior };
    },
    onError: (error, _variaveis, contexto) => {
      if (contexto?.anterior) queryClient.setQueryData(["ouvidoria"], contexto.anterior);
      toast.error(error?.message ?? "Não foi possível responder.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["ouvidoria"] }),
  });

  const responder = (id) => {
    const texto = (respostas[id] ?? "").trim();
    if (!texto) {
      toast.error("Escreva a resposta.");
      return;
    }
    enviarResposta.mutate(
      { id, texto },
      { onSuccess: () => toast.success("Resposta registrada.") }
    );
  };

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Ouvidoria"
          title={isAdmin ? "Ouvidoria da direção" : "Canal de ouvidoria"}
          description={
            isAdmin
              ? "Manifestações recebidas e as principais queixas dos profissionais."
              : "Registre insatisfações, elogios e sugestões. O conteúdo vai somente à direção da APAE."
          }
          action={
            <button type="button" onClick={() => setDialogo(true)} className={BOTAO_PRIMARIO}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {ehProfissional ? "Nova queixa" : "Nova manifestação"}
            </button>
          }
        />

        {isAdmin ? (
          <>
            <PrincipaisQueixas registros={registros} />

            {isLoading ? (
              <LoadingState label="Carregando manifestações..." />
            ) : registros.length === 0 ? (
              <EmptyState
                icon={MessagesSquare}
                title="Nenhuma manifestação"
                description="As mensagens enviadas por pacientes e profissionais aparecerão aqui."
              />
            ) : (
              <ul className="space-y-3">
                {registros.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-border bg-card p-4 card-shadow"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                          {TIPO_ROTULO[item.tipo] ?? item.tipo}
                        </span>
                        {item.autor_perfil === "profissional" && (
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                            Profissional
                          </span>
                        )}
                        <StatusPill status={item.status} />
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatarData(item.created_date?.slice(0, 10))}
                      </span>
                    </div>
                    <p className="mt-2 font-heading text-sm font-bold text-foreground">
                      {item.assunto}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                      {item.mensagem}
                    </p>
                    {item.autor_nome && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Enviado por {item.autor_nome}
                        {item.autor_email ? ` · ${item.autor_email}` : ""}
                      </p>
                    )}
                    {item.resposta && (
                      <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                        <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                          Resposta da direção
                        </p>
                        <p className="mt-1 whitespace-pre-line text-sm text-emerald-900 dark:text-emerald-100">
                          {item.resposta}
                        </p>
                      </div>
                    )}
                    {item.status !== "respondido" && (
                      <div className="mt-3">
                        <textarea
                          rows={2}
                          value={respostas[item.id] ?? ""}
                          onChange={(event) =>
                            setRespostas((atual) => ({ ...atual, [item.id]: event.target.value }))
                          }
                          placeholder="Escreva a resposta ao manifestante"
                          className={AREA}
                        />
                        <button
                          type="button"
                          onClick={() => responder(item.id)}
                          className={`${BOTAO_PRIMARIO} mt-2`}
                        >
                          Responder
                        </button>
                      </div>
                    )}
                    {item.email_enviado === false && (
                      <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                        Encaminhamento por e-mail pendente de confirmação.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-primary">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Conteúdo restrito
            </p>
            <p className="mt-2 text-sm text-foreground">
              {ehProfissional
                ? "Sua queixa é lida apenas pela direção da APAE. O conteúdo não fica visível no portal."
                : "Sua manifestação é lida apenas pela direção da APAE. O conteúdo não fica visível no portal."}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Destino: silvioalbertoalves@gmail.com (supervisor geral).
            </p>
          </section>
        )}
      </div>

      <OuvidoriaDialog open={dialogo} onOpenChange={setDialogo} user={user} />
    </AppShell>
  );
}