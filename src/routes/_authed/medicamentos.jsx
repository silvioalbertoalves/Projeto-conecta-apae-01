import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pill, Plus, Pencil, Trash2, Clock } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { excluirMedicamento } from "@/lib/server-fns";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import MedicationDialog from "@/components/medicamentos/MedicationDialog";
import { medicamentosQuery } from "@/lib/queries";
import { formatarData } from "@/lib/format";
import { BOTAO_PRIMARIO } from "@/lib/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/medicamentos")({
  head: () => ({ meta: [{ title: "Medicações · Conecta Apae Oeiras" }] }),
  component: MedicamentosPage,
});

function MedicamentosPage() {
  const { user } = Route.useRouteContext();
  const somenteLeitura = user.role !== "admin";
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const queryClient = useQueryClient();
  const [dialogo, setDialogo] = useState(false);
  const [emEdicao, setEmEdicao] = useState(null);
  const excluirNoServidor = useServerFn(excluirMedicamento);

  const { data: medicamentos = [], isLoading } = useQuery(medicamentosQuery);

  const excluirMedicacao = useMutation({
    mutationFn: async (id) => {
      // A exclusão e o registro na auditoria rodam no servidor, que confere o acesso.
      await excluirNoServidor({ data: { id } });
      return id;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["medicamentos"] });
      const anterior = queryClient.getQueryData(["medicamentos"]);
      queryClient.setQueryData(["medicamentos"], (atual = []) =>
        atual.filter((item) => item.id !== id)
      );
      return { anterior };
    },
    onError: (error, _id, contexto) => {
      if (contexto?.anterior) queryClient.setQueryData(["medicamentos"], contexto.anterior);
      toast.error(error?.message ?? "Não foi possível remover.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["medicamentos"] }),
  });

  const excluir = (id) =>
    excluirMedicacao.mutate(id, { onSuccess: () => toast.success("Medicação removida.") });

  const abrirNovo = () => {
    setEmEdicao(null);
    setDialogo(true);
  };

  const abrirEdicao = (medicamento) => {
    setEmEdicao(medicamento);
    setDialogo(true);
  };

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Medicações"
          title="Minhas medicações"
          description="Cadastre as medicações prescritas e os horários de cada dose."
          action={
            !somenteLeitura && (
              <button type="button" onClick={abrirNovo} className={BOTAO_PRIMARIO}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Cadastrar medicação
              </button>
            )
          }
        />

        {isLoading ? (
          <LoadingState label="Carregando medicações..." />
        ) : medicamentos.length === 0 ? (
          <EmptyState
            icon={Pill}
            title="Nenhuma medicação cadastrada"
            description="Adicione as medicações e os horários prescritos pelo seu profissional."
            action={
              !somenteLeitura && (
                <button type="button" onClick={abrirNovo} className={BOTAO_PRIMARIO}>
                  Cadastrar medicação
                </button>
              )
            }
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {medicamentos.map((item) => (
              <li key={item.id} className="rounded-2xl border border-border bg-card p-4 card-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading text-base font-bold text-foreground">{item.nome}</p>
                    <p className="text-sm text-muted-foreground">{item.dose}</p>
                  </div>
                  {!somenteLeitura && (
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(item)}
                      className="grid h-11 w-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground sm:h-9 sm:w-9"
                      aria-label={`Editar ${item.nome}`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button
                          type="button"
                          className="grid h-11 w-11 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:h-9 sm:w-9"
                          aria-label={`Remover ${item.nome}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remover {item.nome}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => excluir(item.id)}>Remover</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {(item.horarios ?? []).map((horario) => (
                    <span
                      key={horario}
                      className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary"
                    >
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {horario}
                    </span>
                  ))}
                </div>

                <dl className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {item.frequencia && <div>Frequência: {item.frequencia}</div>}
                  {item.prescrito_por && <div>Prescrito por: {item.prescrito_por}</div>}
                  {(item.data_inicio || item.data_fim) && (
                    <div>
                      Período: {formatarData(item.data_inicio)} a {formatarData(item.data_fim)}
                    </div>
                  )}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>

      <MedicationDialog
        open={dialogo}
        onOpenChange={setDialogo}
        user={user}
        medicamento={emEdicao}
      />
    </AppShell>
  );
}