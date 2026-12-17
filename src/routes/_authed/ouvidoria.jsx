import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, ShieldCheck } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import OuvidoriaDialog from "@/components/ouvidoria/OuvidoriaDialog";
import ListaOuvidoria from "@/components/ouvidoria/ListaOuvidoria";
import { BOTAO_PRIMARIO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/ouvidoria")({
  head: () => ({ meta: [{ title: "Ouvidoria · Conecta Apae Oeiras" }] }),
  component: OuvidoriaPage,
});

function OuvidoriaPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const [dialogo, setDialogo] = useState(false);

  const isAdmin = user.role === "admin";
  const ehProfissional = role === "profissional";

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
          <ListaOuvidoria />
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