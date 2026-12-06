import { registrarAuditoria } from "@/lib/server-fns";

/**
 * Registra a ação no log de auditoria sem atrasar a interface.
 * A verificação de acesso ao registro acontece no servidor.
 */
export function auditar(acao, entidade, registro) {
  const id = typeof registro === "string" ? registro : registro?.id;
  if (!id) return;
  registrarAuditoria({ data: { acao, entidade, registro_id: id } }).catch(() => {});
}