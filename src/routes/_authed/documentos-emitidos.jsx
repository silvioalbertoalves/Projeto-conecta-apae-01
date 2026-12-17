import { createFileRoute } from "@tanstack/react-router";
import { Building2 } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import DocumentosEmitidos from "@/components/gestao/DocumentosEmitidos";

export const Route = createFileRoute("/_authed/documentos-emitidos")({
  head: () => ({ meta: [{ title: "Documentos emitidos · Conecta Apae Oeiras" }] }),
  component: DocumentosEmitidosPage,
});

function DocumentosEmitidosPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";

  if (user.role !== "admin") {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="A conferência dos documentos emitidos é exclusiva da direção da APAE."
        />
      </AppShell>
    );
  }

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Gestão"
          title="Documentos emitidos"
          description="Todos os atestados e declarações gerados pelos profissionais, para conferência rápida."
        />
        <DocumentosEmitidos />
      </div>
    </AppShell>
  );
}