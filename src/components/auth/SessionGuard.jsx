import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { registrarLogAcesso } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import { CHAVE_ENTRADA, LIMITE_INATIVIDADE_MS } from "@/lib/sessao";

const EVENTOS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"];

/**
 * Registra a entrada no log de acessos e encerra a sessão depois de 20 minutos
 * sem nenhuma interação do usuário.
 */
export default function SessionGuard() {
  const { logout } = useAuth();
  const registrar = useServerFn(registrarLogAcesso);
  const ultimaAtividade = useRef(Date.now());
  const encerrando = useRef(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(CHAVE_ENTRADA)) return;
      sessionStorage.setItem(CHAVE_ENTRADA, "1");
    } catch {
      // Navegador sem armazenamento de sessão: registra mesmo assim.
    }
    registrar({ data: { acao: "entrada", rota: window.location.pathname } }).catch(() => {});
  }, [registrar]);

  useEffect(() => {
    const marcarAtividade = () => {
      ultimaAtividade.current = Date.now();
    };

    const encerrarPorInatividade = async () => {
      if (encerrando.current) return;
      encerrando.current = true;
      try {
        await registrar({ data: { acao: "inatividade", rota: window.location.pathname } });
      } catch {
        // Falha no log não impede o encerramento da sessão.
      }
      try {
        sessionStorage.removeItem(CHAVE_ENTRADA);
      } catch {
        // Sem armazenamento de sessão disponível.
      }
      logout();
    };

    const verificar = () => {
      if (encerrando.current) return;
      if (Date.now() - ultimaAtividade.current < LIMITE_INATIVIDADE_MS) return;
      encerrarPorInatividade();
    };

    const aoMudarVisibilidade = () => {
      if (document.visibilityState === "visible") verificar();
    };

    EVENTOS.forEach((evento) =>
      window.addEventListener(evento, marcarAtividade, { passive: true })
    );
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    const intervalo = window.setInterval(verificar, 15000);

    return () => {
      EVENTOS.forEach((evento) => window.removeEventListener(evento, marcarAtividade));
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      window.clearInterval(intervalo);
    };
  }, [logout, registrar]);

  return null;
}