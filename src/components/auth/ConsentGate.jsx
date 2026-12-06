import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { POLITICA_VERSAO } from "@/lib/lgpd";
import { BOTAO_PRIMARIO } from "@/lib/ui";

/**
 * Bloqueia o primeiro acesso até o usuário aceitar os Termos de Uso e a
 * Política de Privacidade. A data e a hora do aceite ficam no perfil.
 */
export default function ConsentGate() {
  const { user, isLoadingAuth, refresh } = useAuth();
  const [aceite, setAceite] = useState(false);
  const [salvando, setSalvando] = useState(false);

  if (isLoadingAuth || !user || user.consentimento_lgpd_em) return null;

  const registrar = async () => {
    if (!aceite || salvando) return;
    setSalvando(true);
    try {
      await base44.auth.updateMe({
        consentimento_lgpd_em: new Date().toISOString(),
        consentimento_lgpd_versao: POLITICA_VERSAO,
      });
      await refresh();
      toast.success("Consentimento registrado.");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível registrar o consentimento.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/95 px-4 py-8 backdrop-blur">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 card-shadow">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-primary">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-xl font-extrabold text-foreground">
          Termos de Uso e Privacidade
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Antes de continuar, leia e aceite os Termos de Uso e a Política de Privacidade.
          Registraremos a data e a hora do seu consentimento no seu perfil.
        </p>
        <Link
          to="/privacidade"
          target="_blank"
          className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Ler os Termos de Uso e a Política de Privacidade
        </Link>
        <label className="mt-4 flex items-start gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={aceite}
            onChange={(event) => setAceite(event.target.checked)}
            className="mt-0.5 h-4 w-4"
          />
          <span>Li e aceito os Termos de Uso e a Política de Privacidade.</span>
        </label>
        <button
          type="button"
          onClick={registrar}
          disabled={!aceite || salvando}
          className={`${BOTAO_PRIMARIO} mt-5 w-full`}
        >
          {salvando ? "Registrando..." : "Aceitar e continuar"}
        </button>
      </div>
    </div>
  );
}