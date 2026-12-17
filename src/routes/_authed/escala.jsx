import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock, Plus, Check, X, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import StatusPill from "@/components/common/StatusPill";
import ShiftDialog from "@/components/escala/ShiftDialog";
import BuscaProfissional from "@/components/escala/BuscaProfissional";
import { escalasQuery } from "@/lib/queries";
import { formatarData, diaDaSemana, hojeISO } from "@/lib/format";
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
          <ul className="space-y-2">
            {[...visiveis].reverse().map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 card-shadow"
              >
                <div className="min-w-0">
                  {ehGestor && item.profissional_nome && (
                    <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                      {item.profissional_nome}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <p className="font-heading text-sm font-bold text-foreground">
                      {formatarData(item.data)}
                    </p>
                    <StatusPill status={item.status} />
                  </div>
                  <p className="text-xs capitalize text-muted-foreground">{diaDaSemana(item.data)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.hora_inicio} — {item.hora_fim} · {item.tipo}
                    {item.local ? ` · ${item.local}` : ""}
                  </p>
                </div>
                {ehGestor && item.status === "previsto" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => atualizarStatus(item.id, "cumprido", "Turno marcado como cumprido.")}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:min-h-[40px]"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Cumprido
                    </button>
                    <button
                      type="button"
                      onClick={() => atualizarStatus(item.id, "falta", "Falta registrada.")}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-border px-3 text-xs font-semibold text-muted-foreground hover:bg-muted sm:min-h-[40px]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Falta
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <ShiftDialog open={dialogo} onOpenChange={setDialogo} user={user} />
    </AppShell>
  );
}