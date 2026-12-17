import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Fingerprint, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { definirPin, desativarBloqueio, estadoBloqueio } from "@/lib/seguranca-fns";
import {
  biometriaDisponivel,
  credencialSalva,
  marcarLiberado,
  registrarBiometria,
  removerCredencial,
} from "@/lib/bloqueio";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, ROTULO } from "@/lib/ui";

/**
 * Cartão de segurança do aparelho no perfil: define o PIN do app e ativa a
 * biometria (ou o PIN do próprio aparelho) como desbloqueio.
 */
export default function BloqueioAparelho({ user }) {
  const consultar = useServerFn(estadoBloqueio);
  const salvarPin = useServerFn(definirPin);
  const desligar = useServerFn(desativarBloqueio);
  const [configurado, setConfigurado] = useState(false);
  // Lido no efeito: o armazenamento do aparelho não existe na renderização do servidor.
  const [biometria, setBiometria] = useState(false);
  const [suportaBiometria, setSuportaBiometria] = useState(false);
  const [modo, setModo] = useState(null);
  const [pin, setPin] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let ativo = true;
    setBiometria(Boolean(credencialSalva(user.id)));
    consultar()
      .then((resultado) => {
        if (ativo) setConfigurado(Boolean(resultado?.configurado));
      })
      .catch(() => {});
    biometriaDisponivel().then((disponivel) => {
      if (ativo) setSuportaBiometria(disponivel);
    });
    return () => {
      ativo = false;
    };
  }, [consultar]);

  const limpar = () => {
    setModo(null);
    setPin("");
    setConfirmacao("");
    setErro("");
  };

  const criarPin = async (event) => {
    event.preventDefault();
    setErro("");
    if (!/^\d{4,6}$/.test(pin)) {
      setErro("Use de 4 a 6 dígitos.");
      return;
    }
    if (pin !== confirmacao) {
      setErro("Os PINs não conferem.");
      return;
    }
    setOcupado(true);
    try {
      await salvarPin({ data: { pin } });
      setConfigurado(true);
      marcarLiberado(user.id); // não trava a sessão que está aberta agora
      toast.success("PIN do aparelho salvo.");
      limpar();
    } catch (error) {
      setErro(error?.message ?? "Não foi possível salvar o PIN.");
    } finally {
      setOcupado(false);
    }
  };

  const ativarBiometria = async () => {
    setErro("");
    setOcupado(true);
    try {
      await registrarBiometria(user);
      setBiometria(true);
      marcarLiberado(user.id);
      toast.success("Biometria ativada neste aparelho.");
    } catch (error) {
      setErro(error?.message ?? "Não foi possível ativar a biometria neste aparelho.");
    } finally {
      setOcupado(false);
    }
  };

  const desativar = async (event) => {
    event.preventDefault();
    setErro("");
    setOcupado(true);
    try {
      await desligar({ data: { pin } });
      setConfigurado(false);
      removerCredencial(user.id);
      setBiometria(false);
      toast.success("Bloqueio do aparelho desativado.");
      limpar();
    } catch (error) {
      setErro(error?.message ?? "Não foi possível desativar o bloqueio.");
    } finally {
      setOcupado(false);
    }
  };

  const campoPin = (id, rotulo, valor, aoMudar) => (
    <div>
      <label className={ROTULO} htmlFor={id}>
        {rotulo}
      </label>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={valor}
        onChange={(evento) => {
          setErro("");
          aoMudar(evento.target.value.replace(/\D/g, ""));
        }}
        className={`${CAMPO} mt-1.5 tracking-[0.4em]`}
      />
    </div>
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-heading text-base font-bold text-foreground">Bloqueio do aparelho</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Ao abrir o app neste aparelho, será pedido o seu PIN ou a biometria do próprio
            aparelho. Depois de 10 minutos sem uso ele trava sozinho. É opcional: quem não
            ativar continua entrando com e-mail e senha.
          </p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {configurado ? "Ativo neste aparelho" : "Desativado"}
            {biometria ? " · biometria ativada" : ""}
          </p>
        </div>
      </div>

      {modo === "pin" && (
        <form onSubmit={criarPin} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {campoPin("pin-bloqueio", configurado ? "Novo PIN" : "Criar PIN", pin, setPin)}
            {campoPin("pin-confirmar", "Repita o PIN", confirmacao, setConfirmacao)}
          </div>
          {erro && (
            <p className="text-xs font-medium text-destructive" role="alert">
              {erro}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={ocupado} className={BOTAO_PRIMARIO}>
              {ocupado && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Salvar PIN
            </button>
            <button type="button" onClick={limpar} className={BOTAO_SECUNDARIO}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {modo === "desativar" && (
        <form onSubmit={desativar} className="mt-4 space-y-3">
          {campoPin("pin-desativar", "Confirme o PIN atual", pin, setPin)}
          {erro && (
            <p className="text-xs font-medium text-destructive" role="alert">
              {erro}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={ocupado} className={BOTAO_PRIMARIO}>
              {ocupado && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Desativar bloqueio
            </button>
            <button type="button" onClick={limpar} className={BOTAO_SECUNDARIO}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {!modo && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => { limpar(); setModo("pin"); }} className={BOTAO_PRIMARIO}>
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            {configurado ? "Trocar PIN" : "Criar PIN"}
          </button>
          {suportaBiometria && configurado && !biometria && (
            <button
              type="button"
              onClick={ativarBiometria}
              disabled={ocupado}
              className={BOTAO_SECUNDARIO}
            >
              {ocupado ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Fingerprint className="h-4 w-4" aria-hidden="true" />
              )}
              Ativar biometria
            </button>
          )}
          {configurado && (
            <button
              type="button"
              onClick={() => { limpar(); setModo("desativar"); }}
              className={BOTAO_SECUNDARIO}
            >
              Desativar
            </button>
          )}
        </div>
      )}

      {modo !== "desativar" && erro && modo !== "pin" && (
        <p className="mt-2 text-xs font-medium text-destructive" role="alert">
          {erro}
        </p>
      )}

      {!suportaBiometria && (
        <p className="mt-3 text-xs text-muted-foreground">
          Este navegador não oferece biometria. Use o PIN do app.
        </p>
      )}
    </section>
  );
}