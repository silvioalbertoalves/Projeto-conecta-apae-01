import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarDays } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { auditar } from "@/lib/auditoria";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import AppointmentCard from "@/components/agenda/AppointmentCard";
import AgendaCalendario from "@/components/agenda/AgendaCalendario";
import { agendamentosQuery } from "@/lib/queries";
import { hojeISO } from "@/lib/format";

export const Route = createFileRoute("/_authed/agenda")({
  head: () => ({ meta: [{ title: "Agenda · Conecta Apae Oeiras" }] }),
  component: AgendaPage,
});

function AgendaPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const queryClient = useQueryClient();

  const { data: agendamentos = [], isLoading } = useQuery(agendamentosQuery);

  const hoje = hojeISO();
  const futuros = agendamentos.filter((item) => item.data >= hoje && item.status !== "cancelado");
  const historico = agendamentos.filter(
    (item) => item.data < hoje || ["cancelado", "recusado", "realizado"].includes(item.status)
  );

  const atualizarConsulta = useMutation({
    mutationFn: async ({ id, dados }) => {
      const atualizado = await base44.entities.Agendamento.update(id, dados);
      auditar("editar", "Agendamento", id);
      return atualizado;
    },
    onMutate: async ({ id, dados }) => {
      await queryClient.cancelQueries({ queryKey: ["agendamentos"] });
      const anterior = queryClient.getQueryData(["agendamentos"]);
      queryClient.setQueryData(["agendamentos"], (atual = []) =>
        atual.map((item) => (item.id === id ? { ...item, ...dados } : item))
      );
      return { anterior };
    },
    onError: (error, _variaveis, contexto) => {
      if (contexto?.anterior) queryClient.setQueryData(["agendamentos"], contexto.anterior);
      toast.error(error?.message ?? "Não foi possível atualizar o agendamento.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["agendamentos"] }),
  });

  const atualizar = (id, dados, mensagem) =>
    atualizarConsulta.mutate({ id, dados }, { onSuccess: () => toast.success(mensagem) });

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Agendamentos"
          title="Minha agenda"
          description={
            role === "profissional"
              ? "Consultas definidas pela Central de Regulação do Vale do Canindé para você."
              : "Consultas definidas pela Central de Regulação do Vale do Canindé (Oeiras-PI)."
          }
        />

        {role === "profissional" && !isLoading && (
          <AgendaCalendario
            agendamentos={agendamentos.filter((item) => item.profissional_id === user.id)}
          />
        )}

        <section className="space-y-3">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Próximas consultas
          </h2>
          {isLoading ? (
            <LoadingState label="Carregando sua agenda..." />
          ) : futuros.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Nenhuma consulta agendada"
              description="Assim que a Central de Regulação definir seus horários, eles aparecerão aqui."
            />
          ) : (
            futuros.map((item) => (
              <AppointmentCard
                key={item.id}
                agendamento={item}
                role={role}
                onComplete={
                  user.role === "admin"
                    ? (registro) =>
                        atualizar(
                          registro.id,
                          { status: "realizado" },
                          "Consulta marcada como realizada."
                        )
                    : undefined
                }
              />
            ))
          )}
        </section>

        {historico.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">
              Histórico
            </h2>
            {historico.map((item) => (
              <AppointmentCard key={item.id} agendamento={item} role={role} />
            ))}
          </section>
        )}
      </div>
    </AppShell>
  );
}