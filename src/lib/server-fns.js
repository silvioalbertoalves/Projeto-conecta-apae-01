import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const DESTINATARIOS = ["oeiras@apaepi.org", "silvioalbertoalves@gmail.com"];

const TIPO_LABEL = {
  reclamacao: "Reclamação",
  elogio: "Elogio",
  sugestao: "Sugestão",
  duvida: "Dúvida",
};

/**
 * Encaminha um registro de ouvidoria ao corpo diretivo e ao supervisor geral.
 * Os destinatários são fixos no servidor: o paciente nunca escolhe para quem vai.
 */
export const enviarOuvidoria = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const registro = await servico.entities.Ouvidoria.get(data.id);

    if (!registro) {
      throw Object.assign(new Error("Registro não encontrado"), { status: 404 });
    }
    if (registro.created_by_id !== context.user.id && context.user.role !== "admin") {
      throw Object.assign(new Error("Sem permissão"), { status: 403 });
    }

    const corpo = [
      `Tipo: ${TIPO_LABEL[registro.tipo] ?? registro.tipo}`,
      `Assunto: ${registro.assunto}`,
      `Autor: ${registro.autor_nome ?? "—"} (${registro.autor_email ?? "—"})`,
      `Data: ${new Date(registro.created_date).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
      "",
      registro.mensagem,
    ].join("\n");

    let enviado = false;
    const resultados = [];
    for (const destino of DESTINATARIOS) {
      try {
        await servico.integrations.Core.SendEmail({
          to: destino,
          from_name: "Ouvidoria Apae Oeiras",
          subject: `[Ouvidoria] ${TIPO_LABEL[registro.tipo] ?? registro.tipo} — ${registro.assunto}`,
          body: corpo,
        });
        enviado = true;
        resultados.push(`${destino}: enviado`);
      } catch (error) {
        resultados.push(`${destino}: ${error?.message ?? "falha no envio"}`);
      }
    }
    const detalhe = resultados.join(" | ").slice(0, 900);

    await servico.entities.Ouvidoria.update(data.id, {
      email_enviado: enviado,
      email_detalhe: detalhe,
    });

    return { enviado, detalhe };
  });

/**
 * Assina o documento no servidor: a data e a hora são gravadas no momento da
 * assinatura, e o nome vem da sessão do profissional autenticado.
 */
export const assinarDocumento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      conteudo: z.string().min(20).max(8000),
    })
  )
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const documento = await servico.entities.Documento.get(data.id);

    if (!documento) {
      throw Object.assign(new Error("Documento não encontrado"), { status: 404 });
    }
    const autorizado =
      documento.profissional_id === context.user.id || context.user.role === "admin";
    if (!autorizado) {
      throw Object.assign(new Error("Sem permissão para assinar"), { status: 403 });
    }
    if (documento.status === "assinado") {
      throw Object.assign(new Error("Documento já assinado"), { status: 409 });
    }

    const assinaturaData = new Date().toISOString();
    await servico.entities.Documento.update(data.id, {
      conteudo: data.conteudo,
      status: "assinado",
      assinatura_nome: context.user.full_name || documento.profissional_nome || "Profissional",
      assinatura_data: assinaturaData,
    });

    return { assinaturaData };
  });

/**
 * Define o perfil de acesso (paciente/profissional) do usuário autenticado.
 * O campo User.tipo é travado por regra de campo, então só este caminho grava
 * nele — e apenas quando o cadastro profissional da conta já existe.
 */
export const definirPerfil = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ tipo: z.enum(["paciente", "profissional"]) }))
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;

    if (data.tipo === "profissional") {
      const cadastros = await servico.entities.Profissional.filter({ user_id: context.user.id });
      const lista = Array.isArray(cadastros) ? cadastros : cadastros?.items ?? [];
      if (lista.length === 0) {
        throw Object.assign(new Error("Cadastro profissional não encontrado para esta conta."), {
          status: 403,
        });
      }
    }

    await servico.entities.User.update(context.user.id, { tipo: data.tipo });
    return { tipo: data.tipo };
  });