import { useServerFn } from "@tanstack/react-start";
import { registrarLogAcesso } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import { CHAVE_ENTRADA } from "@/lib/sessao";

/**
 * Sai da conta registrando a saída no log de acessos.
 * O registro é best-effort: nunca impede a saída do usuário.
 */
export default function useSair() {
  const { logout } = useAuth();
  const registrar = useServerFn(registrarLogAcesso);

  return async (motivo = "saida") => {
    try {
      await registrar({ data: { acao: motivo, rota: window.location.pathname } });
    } catch {
      // Falha no log não bloqueia a saída.
    }
    try {
      sessionStorage.removeItem(CHAVE_ENTRADA);
    } catch {
      // Sem armazenamento de sessão disponível.
    }
    logout();
  };
}