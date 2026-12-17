import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock, Plus, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import ShiftDialog from "@/components/escala/ShiftDialog";
import BuscaProfissional from "@/components/escala/BuscaProfissional";
import ListaEscalas from "@/components/escala/ListaEscalas";
import { escalasQuery } from "@/lib/queries";
import { hojeISO } from "@/lib/format";
import { BOTAO_PRIMARIO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/escala")({
  head: () => ({ meta: [{ title: "Escalas · Conecta Apae Oeiras" }] }),
  component: EscalaPage,
});

function horasDoTurno(turno) {
  const [hi, mi] = String(turno.hora_inicio ?? "0:0").split(":").map(Number);
  const [hf, mf] = String(turno.hora_fim ?? "0:0").split(":").map(Number);
  return Math.max(0, (hf * 60 + mf - (hi * 60 + mi)) / 60);
}

function EscalaPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const queryClient = useQueryClient();
  const [dialogo, setDialogo] = useState(false);
  const [busca, setBusca] = useState("");
  const ehGestor = user.role === "admin";

  const { data: escalas = [], isLoading } = useQuery(escalasQuery);

  // A gestão enxerga os turnos de todos os profissionais: a busca localiza um cronograma.
  const termo = busca.trim().toLowerCase();
  const visiveis = termo
    ? escalas.filter((item) =>
        String(item.profissional_nome ?? "").toLowerCase().includes(termo)
      )
    : escalas;
  const hoje = hojeISO();
  const mesAtual = hoje.slice(0, 7);

  const doMes = escalas.filter((item) => item.data.startsWith(mesAtual));
  const horasCumpridas = doMes
    .filter((item) => item.status === "cumprido")
    .reduce((total, item) => total + horasDoTurno(item), 0);
  const horasPrevistas = doMes.reduce((total, item) => total + horasDoTurno(item), 0);
  const faltas = escalas.filter((item) => item.status === "falta").length;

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

  if (role !== "profissional") {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Clock}
          title="Área do profissional"
          description="As escalas e horas trabalhadas ficam disponíveis no perfil profissional."
        />
      </AppShell>
    );
  }

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Escalas"
          title="Escalas e horas trabalhadas"
          description={
            ehGestor
              ? "Acompanhe os turnos da rede e localize o cronograma de qualquer profissional pela busca."
              : "Acompanhe seus turnos e as horas do mês."
          }
          action={
            ehGestor && (
              <button type="button" onClick={() => setDialogo(true)} className={BOTAO_PRIMARIO}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Adicionar turno
              </button>
            )
          }
        />

        {ehGestor && (
          <BuscaProfissional valor={busca} onChange={setBusca} total={visiveis.length} />
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { rotulo: "Horas cumpridas no mês", valor: `${horasCumpridas.toFixed(1)}h` },
            { rotulo: "Horas previstas", valor: `${horasPrevistas.toFixed(1)}h` },
            { rotulo: "Turnos no mês", valor: doMes.length },
            { rotulo: "Faltas registradas", valor: faltas },
          ].map((item) => (
            <div key={item.rotulo} className="rounded-2xl border border-border bg-card p-4 card-shadow">
              <p className="font-display text-2xl font-extrabold text-foreground">{item.valor}</p>
              <p className="text-xs text-muted-foreground">{item.rotulo}</p>
            </div>
          ))}
        </div>

        {isLoading ? (
          <LoadingState label="Carregando escalas..." />
        ) : escalas.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="Nenhum turno registrado"
            description="Adicione seus dias e horários de trabalho."
          />
        ) : visiveis.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Nenhum profissional encontrado"
            description="Confira a grafia do nome ou limpe a busca para ver todos os turnos."
          />
        ) : (
          <ListaEscalas
            turnos={[...visiveis].reverse()}
            gestor={ehGestor}
            onStatus={atualizarStatus}
          />
        )}
      </div>

      <ShiftDialog open={dialogo} onOpenChange={setDialogo} user={user} />
    </AppShell>
  );
}