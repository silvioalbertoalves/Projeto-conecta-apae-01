import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, Loader2, UserCheck, UserX } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import { formatarDataHora } from "@/lib/format";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/aprovacoes")({
  head: () => ({ meta: [{ title: "Aprovações · Conecta Apae Oeiras" }] }),
  component: AprovacoesPage,
});

function AprovacoesPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const queryClient = useQueryClient();
  const [decidindo, setDecidindo] = useState("");

  const { data: pendentes = [], isLoading } = useQuery({
    queryKey: ["profissionais", "pendentes"],
    queryFn: async () => {
      const resposta = await base44.entities.Profissional.filter(
        { status: "pendente" },
        { sort: "created_date", limit: 100 }
      );
      return Array.isArray(resposta) ? resposta : resposta?.items ?? [];
    },
    enabled: user.role === "admin",
  });

  const decidir = async (registro, status) => {
    setDecidindo(registro.id);
    try {
      await base44.entities.Profissional.update(registro.id, {
        status,
        aprovado_em: new Date().toISOString(),
        aprovado_por: user.full_name || user.email,
      });
      await queryClient.invalidateQueries({ queryKey: ["profissionais"] });
      await queryClient.invalidateQueries({ queryKey: ["profissionais", "pendentes"] });
      toast.success(
        status === "aprovado"
          ? `${registro.nome} aprovado. Já pode entrar como profissional.`
          : `${registro.nome} não aprovado.`
      );
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível registrar a decisão.");
    } finally {
      setDecidindo("");
    }
  };

  if (user.role !== "admin") {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="Somente a direção da APAE pode aprovar cadastros de profissionais."
        />
      </AppShell>
    );
  }

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Cadastros"
          title="Aprovação de profissionais"
          description="Confira especialidade e registro antes de liberar o acesso como profissional."
        />

        {isLoading ? (
          <LoadingState label="Carregando cadastros..." />
        ) : pendentes.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="Nenhum cadastro pendente"
            description="Quando um profissional se cadastrar, o pedido aparece aqui para sua aprovação."
          />
        ) : (
          <ul className="space-y-3">
            {pendentes.map((item) => (
              <li
                key={item.id}
                className="rounded-2xl border border-border bg-card p-4 card-shadow"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading text-base font-bold text-foreground">{item.nome}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.especialidade || "Especialidade não informada"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Registro: {item.registro || "—"}
                      {item.email ? ` · ${item.email}` : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                      Pedido em {formatarDataHora(item.created_date)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => decidir(item, "aprovado")}
                      disabled={decidindo === item.id}
                      className={BOTAO_PRIMARIO}
                    >
                      {decidindo === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                      )}
                      Aprovar
                    </button>
                    <button
                      type="button"
                      onClick={() => decidir(item, "recusado")}
                      disabled={decidindo === item.id}
                      className={BOTAO_SECUNDARIO}
                    >
                      <UserX className="h-4 w-4" aria-hidden="true" />
                      Recusar
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}