import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessagesSquare, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { auditar } from "@/lib/auditoria";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import FiltroLista from "@/components/common/FiltroLista";
import PrincipaisQueixas from "./PrincipaisQueixas";
import { ouvidoriaQuery } from "@/lib/queries";
import { formatarData } from "@/lib/format";
import { filtrarPorNomeEData } from "@/lib/filtros";
import { AREA, BOTAO_PRIMARIO } from "@/lib/ui";

const TIPO_ROTULO = {
  reclamacao: "Reclamação",
  elogio: "Elogio",
  sugestao: "Sugestão",
  duvida: "Dúvida",
};

// Lista das manifestações com busca por nome e data. Conteúdo restrito à direção.
export default function ListaOuvidoria() {
  const queryClient = useQueryClient();
  const [respostas, setRespostas] = useState({});
  const [nome, setNome] = useState("");
  const [data, setData] = useState("");

  const { data: registros = [], isLoading } = useQuery(ouvidoriaQuery);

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

  const visiveis = filtrarPorNomeEData(registros, {
    nome,
    data,
    camposNome: ["autor_nome", "assunto"],
    camposData: ["created_date"],
  });

  return (
    <div className="space-y-4">
      <PrincipaisQueixas registros={registros} />

      <FiltroLista
        nome={nome}
        data={data}
        onNome={setNome}
        onData={setData}
        placeholder="Buscar por nome do manifestante"
      />

      {isLoading ? (
        <LoadingState label="Carregando manifestações..." />
      ) : registros.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="Nenhuma manifestação"
          description="As mensagens enviadas por pacientes e profissionais aparecerão aqui."
        />
      ) : visiveis.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nenhuma manifestação encontrada"
          description="Ajuste o nome ou a data para localizar a manifestação."
        />
      ) : (
        <ul className="space-y-3">
          {visiveis.map((item) => (
            <li key={item.id} className="rounded-2xl border border-border bg-card p-4 card-shadow">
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
              <p className="mt-2 font-heading text-sm font-bold text-foreground">{item.assunto}</p>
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
    </div>
  );
}