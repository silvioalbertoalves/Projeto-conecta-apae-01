import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { HeartPulse, Stethoscope, ArrowRight, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { definirPerfil } from "@/lib/server-fns";
import { cn } from "@/lib/utils";
import { Image } from "@/components/ui/image";
import { APP_NAME, APP_TAGLINE, LOGO_APAE } from "@/lib/brand";

const CAMPOS =
  "min-h-[44px] w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

export default function OnboardingForm() {
  const { user, refresh } = useAuth();
  const [tipo, setTipo] = useState("paciente");
  const [telefone, setTelefone] = useState("");
  const [especialidade, setEspecialidade] = useState("");
  const [registro, setRegistro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const salvarPerfil = useServerFn(definirPerfil);

  const salvar = async (event) => {
    event.preventDefault();
    setErro("");
    if (tipo === "profissional" && (!especialidade.trim() || !registro.trim())) {
      setErro("Informe a especialidade e o registro profissional.");
      return;
    }
    setSalvando(true);
    try {
      if (tipo === "profissional") {
        const existentes = await base44.entities.Profissional.filter({ user_id: user.id });
        if (!existentes.length) {
          await base44.entities.Profissional.create({
            user_id: user.id,
            nome: user.full_name || user.email,
            especialidade,
            registro,
            email: user.email,
            ativo: true,
            status: "pendente",
          });
        }
        await base44.auth.updateMe({ telefone, especialidade, registro_profissional: registro });
        // O perfil profissional só é liberado depois da aprovação da direção.
        await refresh();
        return;
      }

      await base44.auth.updateMe({ telefone });
      await salvarPerfil({ data: { tipo } });

      await refresh();
    } catch (error) {
      setErro(error?.message ?? "Não foi possível salvar seu perfil.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto w-full max-w-xl">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image
            src={LOGO_APAE}
            alt={APP_NAME}
            fittingType="fit"
            className="h-10 w-10 shrink-0 object-contain"
          />
          <div className="min-w-0 leading-none">
            <p className="truncate font-display text-base font-extrabold tracking-tight text-primary sm:text-lg">
              {APP_NAME}
            </p>
            <p className="mt-1 truncate text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              {APP_TAGLINE}
            </p>
          </div>
        </div>

        <h1 className="mt-8 font-display text-3xl font-extrabold tracking-tight text-foreground">
          Como você vai usar o portal?
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Escolha seu perfil para ver as funções certas. Administradores da clínica podem ajustar
          isso depois.
        </p>

        <form onSubmit={salvar} className="mt-6 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                key: "paciente",
                titulo: "Sou paciente",
                texto: "Agendamentos, medicações, documentos e ouvidoria.",
                icone: HeartPulse,
              },
              {
                key: "profissional",
                titulo: "Sou profissional",
                texto: "Escalas, solicitações de documentos e justificativas.",
                icone: Stethoscope,
              },
            ].map(({ key, titulo, texto, icone: Icone }) => {
              const ativo = tipo === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTipo(key)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition-colors",
                    ativo
                      ? "border-primary bg-secondary/60 ring-1 ring-primary"
                      : "border-border bg-card hover:bg-muted"
                  )}
                >
                  <Icone
                    className={cn("h-5 w-5", ativo ? "text-primary" : "text-muted-foreground")}
                    aria-hidden="true"
                  />
                  <p className="mt-2 font-heading text-sm font-bold text-foreground">{titulo}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{texto}</p>
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="telefone" className="text-xs font-semibold text-foreground">
              Telefone de contato
            </label>
            <input
              id="telefone"
              type="tel"
              value={telefone}
              onChange={(event) => setTelefone(event.target.value)}
              placeholder="(11) 90000-0000"
              className={cn(CAMPOS, "mt-1.5")}
            />
          </div>

          {tipo === "profissional" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="especialidade" className="text-xs font-semibold text-foreground">
                  Especialidade
                </label>
                <input
                  id="especialidade"
                  value={especialidade}
                  onChange={(event) => setEspecialidade(event.target.value)}
                  placeholder="Fisioterapia, terapia ocupacional..."
                  className={cn(CAMPOS, "mt-1.5")}
                />
              </div>
              <div>
                <label htmlFor="registro" className="text-xs font-semibold text-foreground">
                  Registro (CREFITO, CRM...)
                </label>
                <input
                  id="registro"
                  value={registro}
                  onChange={(event) => setRegistro(event.target.value)}
                  placeholder="CREFITO-3 000000-F"
                  className={cn(CAMPOS, "mt-1.5")}
                />
              </div>
            </div>
          )}

          {erro && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{erro}</p>
          )}

          <button
            type="submit"
            disabled={salvando}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {salvando ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
            {tipo === "profissional" ? "Enviar cadastro para aprovação" : "Entrar no portal"}
          </button>
        </form>
      </div>
    </div>
  );
}