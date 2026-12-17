import { useState } from "react";
import { Delete, Fingerprint, Loader2, Lock } from "lucide-react";

const TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Tela de bloqueio: PIN do app ou biometria/PIN do próprio aparelho. */
export default function AppLock({ bloqueio }) {
  const [pin, setPin] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const digitar = (tecla) => {
    if (ocupado) return;
    setErro("");
    setPin((atual) => (atual.length >= 6 ? atual : `${atual}${tecla}`));
  };

  const confirmar = async (valor = pin) => {
    if (ocupado || valor.length < 4) return;
    setOcupado(true);
    setErro("");
    try {
      await bloqueio.desbloquearPorPin(valor);
    } catch (error) {
      setErro(error?.message ?? "Não foi possível desbloquear.");
      setPin("");
    } finally {
      setOcupado(false);
    }
  };

  const biometria = async () => {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    try {
      await bloqueio.desbloquearPorBiometria();
    } catch (error) {
      setErro(error?.message ?? "A biometria não foi confirmada.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/95 px-6 backdrop-blur"
      role="dialog"
      aria-modal="true"
      aria-label="Aparelho bloqueado"
    >
      <div className="w-full max-w-xs space-y-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-primary">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="font-heading text-lg font-bold text-foreground">Aparelho bloqueado</p>
          <p className="text-sm text-muted-foreground">
            Digite seu PIN de 4 a 6 dígitos para continuar.
          </p>
        </div>

        <div className="flex justify-center gap-2" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, indice) => (
            <span
              key={indice}
              className={`h-3 w-3 rounded-full transition-colors ${
                indice < pin.length ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        {erro && (
          <p className="text-center text-sm font-medium text-destructive" role="alert">
            {erro}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2">
          {TECLAS.map((tecla) => (
            <button
              key={tecla}
              type="button"
              onClick={() => digitar(tecla)}
              className="min-h-[56px] rounded-2xl border border-border bg-card text-xl font-semibold text-foreground transition-colors hover:bg-muted"
            >
              {tecla}
            </button>
          ))}
          {bloqueio.biometria ? (
            <button
              type="button"
              onClick={biometria}
              disabled={ocupado}
              className="min-h-[56px] rounded-2xl border border-border bg-card text-primary transition-colors hover:bg-muted"
              aria-label="Desbloquear com biometria do aparelho"
            >
              <Fingerprint className="mx-auto h-6 w-6" aria-hidden="true" />
            </button>
          ) : (
            <span aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={() => digitar("0")}
            className="min-h-[56px] rounded-2xl border border-border bg-card text-xl font-semibold text-foreground transition-colors hover:bg-muted"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setPin((atual) => atual.slice(0, -1))}
            className="min-h-[56px] rounded-2xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted"
            aria-label="Apagar último dígito"
          >
            <Delete className="mx-auto h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => confirmar()}
          disabled={ocupado || pin.length < 4}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {ocupado && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Desbloquear
        </button>

        <p className="text-center text-xs text-muted-foreground">
          O desbloqueio protege este aparelho. O acesso à conta continua exigindo a senha e a
          verificação em duas etapas.
        </p>
      </div>
    </div>
  );
}