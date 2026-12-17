import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarClock, Loader2, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { gerarRelatorioAgora } from "@/lib/server-fns";
import { formatarData, itens } from "@/lib/format";
import { BOTAO_SECUNDARIO } from "@/lib/ui";
import LoadingState from "@/components/common/LoadingState";
import EmptyState from "@/components/common/EmptyState";

export default function RelatoriosAutomaticos() {
  const queryClient = useQueryClient();
  const gerar = useServerFn(gerarRelatorioAgora);

  const { data: relatorios = [], isLoading } = useQuery({
    queryKey: ["relatorios-diarios"],
    queryFn: async () =>
      itens(await base44.entities.RelatorioDiario.list({ sort: "-data", limit: 7 })),
  });

  const mutation = useMutation({
    mutationFn: () => gerar(),
    onSuccess: () => {
      toast.success("Relatório de hoje atualizado.");
      queryClient.invalidateQueries({ queryKey: ["relatorios-diarios"] });
    },
    onError: (error) =>
      toast.error(error?.message ?? "Não foi possível gerar o relatório."),
  });

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground">Relatórios automáticos</h2>
          <p className="text-sm text-muted-foreground">
            Fechamento diário gerado pelo sistema e resumo semanal enviado por e-mail à direção.
          </p>
        </div>
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className={BOTAO_SECUNDARIO}
        >
          {mutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          )}
          Gerar de hoje
        </button>
      </div>

      {isLoading ? (
        <LoadingState label="Carregando relatórios..." />
      ) : relatorios.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Nenhum fechamento ainda"
          description="O relatório de cada dia é gerado automaticamente ao fim do dia."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {relatorios.map((item) => (
            <li key={item.id} className="rounded-2xl border border-border bg-card p-4 card-shadow">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-heading text-sm font-bold text-foreground">
                  {formatarData(item.data)}
                </p>
                <p className="text-xs font-semibold text-primary">
                  {item.realizados ?? 0}/{item.agendamentos ?? 0} atendidos
                </p>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.resumo}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}