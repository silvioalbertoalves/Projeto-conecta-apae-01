import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Lock } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import BuscaCid from "@/components/cid/BuscaCid";
import ResultadoCid from "@/components/cid/ResultadoCid";
import { consultarCid } from "@/lib/cid-fns";

export const Route = createFileRoute("/_authed/cid")({
  head: () => ({ meta: [{ title: "Consulta CID · Conecta Apae Oeiras" }] }),
  component: ConsultaCidPage,
});

function ConsultaCidPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const buscar = useServerFn(consultarCid);
  const [resultado, setResultado] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState("");

  const liberado = user.role === "admin" || user.tipo === "profissional";

  const consultar = async ({ termo, fonte }) => {
    setBuscando(true);
    setErro("");
    setResultado(null);
    try {
      const resposta = await buscar({ data: { termo, fonte } });
      setResultado(resposta);
    } catch (error) {
      setErro(error?.message ?? "Não foi possível consultar agora. Tente novamente.");
    } finally {
      setBuscando(false);
    }
  };

  if (!liberado) {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Lock}
          title="Consulta restrita aos profissionais"
          description="CID-10, CID-11, escala MIF e DSM-5-TR ficam disponíveis para os profissionais e a direção da APAE."
        />
      </AppShell>
    );
  }

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-4">
        <PageHeader
          eyebrow="Apoio clínico"
          title="Consulta CID"
          description="Busque diagnósticos na CID-10, na CID-11, na escala MIF e no DSM-5-TR."
        />

        <BuscaCid onBuscar={consultar} buscando={buscando} />

        {erro && (
          <p className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive" role="alert">
            {erro}
          </p>
        )}

        {buscando && (
          <p className="px-1 text-sm text-muted-foreground">
            Consultando as bases oficiais. Isso pode levar alguns segundos.
          </p>
        )}

        {!buscando && resultado && <ResultadoCid resultado={resultado} />}
      </div>
    </AppShell>
  );
}