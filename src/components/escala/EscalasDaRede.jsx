import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import FiltroLista from "@/components/common/FiltroLista";
import ListaEscalas from "./ListaEscalas";
import { escalasQuery } from "@/lib/queries";
import { filtrarPorNomeEData } from "@/lib/filtros";

// Escalas de toda a rede, com busca por profissional e data, para a conferência diária.
export default function EscalasDaRede() {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState("");
  const [data, setData] = useState("");

  const { data: escalas = [], isLoading } = useQuery(escalasQuery);

  const mudarStatus = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Escala.update(id, { status }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ["escalas"] });
      const anterior = queryClient.getQueryData(["escalas"]);
      queryClient.setQueryData(["escalas"], (atual = []) =>
        atual.map((item) => (item.id === id ? { ...item, status } : item))
      );
      return { anterior };
    },
    onError: (error, _dados, contexto) => {
      if (contexto?.anterior) queryClient.setQueryData(["escalas"], contexto.anterior);
      toast.error(error?.message ?? "Não foi possível atualizar o turno.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["escalas"] }),
  });

  const atualizarStatus = (id, status, mensagem) =>
    mudarStatus.mutate({ id, status }, { onSuccess: () => toast.success(mensagem) });

  const visiveis = filtrarPorNomeEData(escalas, {
    nome,
    data,
    camposNome: ["profissional_nome"],
    camposData: ["data"],
  });

  return (
    <div className="space-y-4">
      <FiltroLista
        nome={nome}
        data={data}
        onNome={setNome}
        onData={setData}
        placeholder="Buscar por profissional"
      />

      {isLoading ? (
        <LoadingState label="Carregando escalas..." />
      ) : escalas.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="Nenhum turno registrado"
          description="Os turnos cadastrados pelos profissionais aparecerão aqui."
        />
      ) : visiveis.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nenhum turno encontrado"
          description="Ajuste o nome do profissional ou a data para localizar o turno."
        />
      ) : (
        <ListaEscalas
          turnos={[...visiveis].reverse()}
          gestor
          onStatus={atualizarStatus}
        />
      )}
    </div>
  );
}