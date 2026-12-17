import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  estadoBloqueio,
  registrarDesbloqueioBiometrico,
  verificarPin,
} from "@/lib/seguranca-fns";
import {
  credencialSalva,
  estaLiberado,
  limparLiberado,
  marcarLiberado,
  verificarBiometria,
} from "@/lib/bloqueio";

const MINUTOS_INATIVO = 10;

/**
 * Estado do bloqueio do aparelho para a conta aberta: se há PIN configurado,
 * se a tela deve ficar travada e como desbloquear (PIN ou biometria).
 */
export default function useBloqueio(user) {
  const consultarEstado = useServerFn(estadoBloqueio);
  const conferirPin = useServerFn(verificarPin);
  const registrarBiometrico = useServerFn(registrarDesbloqueioBiometrico);
  const [estado, setEstado] = useState({
    carregando: true,
    configurado: false,
    travado: false,
    biometria: false,
  });
  const id = user?.id;
  // A função do servidor não entra nas dependências: o efeito roda uma vez por conta.
  const consultarRef = useRef(consultarEstado);
  consultarRef.current = consultarEstado;

  useEffect(() => {
    if (!id) {
      setEstado({ carregando: false, configurado: false, travado: false, biometria: false });
      return;
    }
    let ativo = true;
    consultarRef
      .current()
      .then((resultado) => {
        if (!ativo) return;
        const configurado = Boolean(resultado?.configurado);
        setEstado({
          carregando: false,
          configurado,
          travado: configurado && !estaLiberado(id),
          biometria: Boolean(credencialSalva(id)),
        });
      })
      .catch(() => {
        // Sem o estado do servidor a tela segue liberada: a sessão já está autenticada.
        if (ativo) {
          setEstado({ carregando: false, configurado: false, travado: false, biometria: false });
        }
      });
    return () => {
      ativo = false;
    };
  }, [id]);

  // Trava sozinho depois de 10 minutos sem uso no aparelho.
  useEffect(() => {
    if (!id || !estado.configurado || estado.travado) return;
    let timer;
    const reiniciar = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        limparLiberado(id);
        setEstado((atual) => ({ ...atual, travado: true }));
      }, MINUTOS_INATIVO * 60000);
    };
    reiniciar();
    const eventos = ["pointerdown", "keydown", "visibilitychange"];
    eventos.forEach((nome) => window.addEventListener(nome, reiniciar));
    return () => {
      clearTimeout(timer);
      eventos.forEach((nome) => window.removeEventListener(nome, reiniciar));
    };
  }, [id, estado.configurado, estado.travado]);

  const desbloquearPorPin = useCallback(
    async (pin) => {
      await conferirPin({ data: { pin } });
      marcarLiberado(id);
      setEstado((atual) => ({ ...atual, travado: false }));
    },
    [conferirPin, id]
  );

  const desbloquearPorBiometria = useCallback(async () => {
    await verificarBiometria(user);
    await registrarBiometrico();
    marcarLiberado(id);
    setEstado((atual) => ({ ...atual, travado: false }));
  }, [id, registrarBiometrico, user]);

  return { ...estado, desbloquearPorPin, desbloquearPorBiometria };
}