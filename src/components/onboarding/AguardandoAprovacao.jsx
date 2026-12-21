import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Clock, HeartPulse, Loader2, ShieldCheck, ShieldX } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { definirPerfil } from "@/lib/server-fns";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/lib/ui";

const SITUACOES = {
  pendente: {
    icone: Clock,
    titulo: "Cadastro em análise",
    texto:
      "Recebemos seu cadastro profissional. A direção da APAE precisa aprová-lo antes de liberar o acesso como profissional.",
    cor: "bg-amber-50 text-amber-700",
  },
  aprovado: {
    icone: ShieldCheck,
    titulo: "Cadastro aprovado",
    texto:
      "Sua aprovação chegou. Ative o perfil profissional para acessar escalas, solicitações de documentos e justificativas.",
    cor: "bg-emerald-50 text-emerald-700",
  },
  recusado: {
    icone: ShieldX,
    titulo: "Cadastro não aprovado",
    texto:
      "A direção da APAE não aprovou este cadastro. Procure a coordenação para regularizar sua situação.",
    cor: "bg-red-50 text-red-700",
  },
};

export default function AguardandoAprovacao({ registro, onVerificar }) {
  const { refresh, user } = useAuth();
  const [enviando, setEnviando] = useState("");
  const salvarPerfil = useServerFn(definirPerfil);

  const situacao = registro.status ?? "pendente";
  // O parecer é campo interno: só o dono do cadastro e a direção veem.
  const mostrarParecer =
    !!registro.parecer && (user?.role === "admin" || registro.created_by_id === user?.id);
  const info = SITUACOES[situacao] ?? SITUACOES.pendente;
  const Icone = info.icone;

  const ativar = async (tipo) => {
    setEnviando(tipo);
    try {
      await salvarPerfil({ data: { tipo } });
      await refresh();
      toast.success(
        tipo === "profissional" ? "Perfil profissional ativado." : "Você entrou como paciente."
      );
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível continuar.");
    } finally {
      setEnviando("");
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto w-full max-w-lg">
        <div className="rounded-2xl border border-border bg-card p-6 card-shadow">
          <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${info.cor}`}>
            <Icone className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-foreground">
            {info.titulo}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{info.texto}</p>

          {mostrarParecer && (
            <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
              Parecer: {registro.parecer}
            </p>
          )}

          <dl className="mt-4 space-y-1 rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground">
            <div className="flex justify-between gap-3">
              <dt>Profissional</dt>
              <dd className="font-medium text-foreground">{registro.nome}</dd>
            </div>
            {registro.especialidade && (
              <div className="flex justify-between gap-3">
                <dt>Especialidade</dt>
                <dd className="font-medium text-foreground">{registro.especialidade}</dd>
              </div>
            )}
          </dl>

          <div className="mt-5 space-y-2">
            {situacao === "aprovado" && (
              <button
                type="button"
                onClick={() => ativar("profissional")}
                disabled={!!enviando}
                className={`${BOTAO_PRIMARIO} w-full`}
              >
                {enviando === "profissional" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                )}
                Ativar perfil profissional
              </button>
            )}

            {situacao === "pendente" && (
              <button type="button" onClick={onVerificar} className={`${BOTAO_SECUNDARIO} w-full`}>
                <Clock className="h-4 w-4" aria-hidden="true" />
                Já fui aprovado, verificar
              </button>
            )}

            <button
              type="button"
              onClick={() => ativar("paciente")}
              disabled={!!enviando}
              className={`${situacao === "aprovado" ? BOTAO_SECUNDARIO : BOTAO_PRIMARIO} w-full`}
            >
              {enviando === "paciente" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <HeartPulse className="h-4 w-4" aria-hidden="true" />
              )}
              Entrar como paciente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}