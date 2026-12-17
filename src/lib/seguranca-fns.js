import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { conferirPin, gerarHashPin } from "@/lib/seguranca.server";

const PIN = z.string().regex(/^\d{4,6}$/, "O PIN deve ter de 4 a 6 dígitos.");
const MAX_TENTATIVAS = 5;
const MINUTOS_BLOQUEIO = 5;

const lista = (resposta) => (Array.isArray(resposta) ? resposta : resposta?.items ?? []);

async function registroDoUsuario(servico, userId) {
  const encontrados = lista(await servico.entities.SegurancaAparelho.filter({ user_id: userId }));
  return encontrados[0] ?? null;
}

/** Grava o evento na trilha de auditoria, que a direção acompanha no painel. */
async function registrarEvento(servico, user, acao, detalhe) {
  await servico.entities.AuditLogs.create({
    usuario_id: user.id,
    usuario_nome: user.full_name || user.email,
    usuario_email: user.email,
    acao,
    entidade: "Segurança do aparelho",
    registro_id: user.id,
    detalhe,
    quando: new Date().toISOString(),
  });
}

/** O bloqueio do aparelho está configurado para esta conta? */
export const estadoBloqueio = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const registro = await registroDoUsuario(context.getBase44().asServiceRole, context.user.id);
    return {
      configurado: Boolean(registro?.pin_hash),
      atualizado_em: registro?.atualizado_em ?? null,
    };
  });

/** Cria ou troca o PIN de desbloqueio deste aparelho. */
export const definirPin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ pin: PIN }))
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const { hash, salt } = await gerarHashPin(data.pin);
    const agora = new Date().toISOString();
    const registro = await registroDoUsuario(servico, context.user.id);

    if (registro) {
      await servico.entities.SegurancaAparelho.update(registro.id, {
        pin_hash: hash,
        pin_salt: salt,
        tentativas: 0,
        bloqueado_ate: null,
        atualizado_em: agora,
      });
    } else {
      await servico.entities.SegurancaAparelho.create({
        user_id: context.user.id,
        pin_hash: hash,
        pin_salt: salt,
        tentativas: 0,
        atualizado_em: agora,
      });
    }

    await registrarEvento(servico, context.user, "editar", "PIN de bloqueio do aparelho definido");
    return { ok: true, atualizado_em: agora };
  });

/**
 * Confere o PIN. Depois de cinco erros seguidos o desbloqueio fica suspenso por
 * cinco minutos, e cada erro é registrado na auditoria.
 */
export const verificarPin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ pin: PIN }))
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const registro = await registroDoUsuario(servico, context.user.id);

    if (!registro?.pin_hash) {
      throw Object.assign(new Error("Nenhum PIN configurado para esta conta."), { status: 404 });
    }

    const bloqueadoAte = registro.bloqueado_ate ? new Date(registro.bloqueado_ate).getTime() : 0;
    if (bloqueadoAte > Date.now()) {
      const minutos = Math.max(1, Math.ceil((bloqueadoAte - Date.now()) / 60000));
      throw Object.assign(
        new Error(`Muitas tentativas incorretas. Tente novamente em ${minutos} minuto(s).`),
        { status: 429 }
      );
    }

    if (!(await conferirPin(data.pin, registro.pin_salt, registro.pin_hash))) {
      const tentativas = (registro.tentativas ?? 0) + 1;
      const bloquear = tentativas >= MAX_TENTATIVAS;
      await servico.entities.SegurancaAparelho.update(registro.id, {
        tentativas: bloquear ? 0 : tentativas,
        bloqueado_ate: bloquear
          ? new Date(Date.now() + MINUTOS_BLOQUEIO * 60000).toISOString()
          : null,
      });
      await registrarEvento(
        servico,
        context.user,
        "falha",
        bloquear
          ? `PIN incorreto (${MAX_TENTATIVAS} tentativas): desbloqueio suspenso por ${MINUTOS_BLOQUEIO} minutos`
          : "PIN incorreto no desbloqueio do aparelho"
      );
      throw Object.assign(
        new Error(
          bloquear
            ? `PIN incorreto. Desbloqueio suspenso por ${MINUTOS_BLOQUEIO} minutos.`
            : "PIN incorreto."
        ),
        { status: 401 }
      );
    }

    if (registro.tentativas || registro.bloqueado_ate) {
      await servico.entities.SegurancaAparelho.update(registro.id, {
        tentativas: 0,
        bloqueado_ate: null,
      });
    }
    await registrarEvento(servico, context.user, "desbloqueio", "Aparelho desbloqueado com PIN");
    return { ok: true };
  });

/** Registra o desbloqueio feito com a biometria do próprio aparelho. */
export const registrarDesbloqueioBiometrico = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    await registrarEvento(
      context.getBase44().asServiceRole,
      context.user,
      "desbloqueio",
      "Aparelho desbloqueado com biometria"
    );
    return { ok: true };
  });

/** Desliga o bloqueio do aparelho, sempre com o PIN atual. */
export const desativarBloqueio = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ pin: PIN }))
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const registro = await registroDoUsuario(servico, context.user.id);

    if (!registro?.pin_hash) return { ok: true };
    if (!(await conferirPin(data.pin, registro.pin_salt, registro.pin_hash))) {
      await registrarEvento(
        servico,
        context.user,
        "falha",
        "PIN incorreto ao desativar o bloqueio do aparelho"
      );
      throw Object.assign(new Error("PIN incorreto."), { status: 401 });
    }

    await servico.entities.SegurancaAparelho.delete(registro.id);
    await registrarEvento(servico, context.user, "editar", "Bloqueio do aparelho desativado");
    return { ok: true };
  });