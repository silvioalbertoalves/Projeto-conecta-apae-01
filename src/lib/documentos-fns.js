import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { gerarPdfOficial } from "@/lib/pdf-servidor.server";
import { preencherModelo } from "@/lib/modelos";
import { registrarLog } from "@/lib/logs.server";

const FUSO = "America/Sao_Paulo";

function emBase64(bytes) {
  let binario = "";
  bytes.forEach((byte) => {
    binario += String.fromCharCode(byte);
  });
  return btoa(binario);
}

function nomeArquivo(documento) {
  const paciente = String(documento.paciente_nome ?? "paciente")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${documento.tipo === "atestado" ? "atestado" : "declaracao"}-${paciente || "paciente"}.pdf`;
}

/**
 * Guarda o texto redigido pelo profissional antes da assinatura. A assinatura
 * (assinarDocumento) usa somente o que está gravado no servidor.
 */
export const salvarRascunhoDocumento = createServerFn({ method: "POST" })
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
      throw Object.assign(new Error("Sem permissão para redigir este documento"), { status: 403 });
    }
    if (documento.status === "assinado") {
      throw Object.assign(new Error("Documento já assinado"), { status: 409 });
    }

    await servico.entities.Documento.update(data.id, { conteudo: data.conteudo });
    return { ok: true };
  });

/**
 * Gera o PDF do documento oficial no servidor, a partir do conteúdo assinado
 * gravado no banco. O navegador recebe apenas o arquivo pronto, sem capturar a
 * tela, e a emissão fica registrada na auditoria.
 */
export const gerarPdfDocumento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const documento = await servico.entities.Documento.get(data.id);

    if (!documento) {
      throw Object.assign(new Error("Documento não encontrado"), { status: 404 });
    }
    const autorizado =
      documento.paciente_id === context.user.id ||
      documento.profissional_id === context.user.id ||
      context.user.role === "admin";
    if (!autorizado) {
      throw Object.assign(new Error("Sem permissão para este documento"), { status: 403 });
    }
    if (documento.status !== "assinado") {
      throw Object.assign(new Error("O PDF é liberado depois da assinatura."), { status: 409 });
    }

    const dataEmissao = new Date(documento.assinatura_data || Date.now()).toLocaleDateString(
      "pt-BR",
      { timeZone: FUSO }
    );
    const dataHora = documento.assinatura_data
      ? new Date(documento.assinatura_data).toLocaleString("pt-BR", { timeZone: FUSO })
      : dataEmissao;
    const conteudo = preencherModelo(documento.conteudo, {
      paciente: documento.paciente_nome,
      profissional: documento.assinatura_nome || documento.profissional_nome,
      data: dataEmissao,
      terapias: documento.terapias,
      finalidade: documento.finalidade,
    });

    const blocos = [
      { tipo: "cabecalho", texto: "ASSOCIAÇÃO DE PAIS E AMIGOS DOS EXCEPCIONAIS - APAE" },
      { tipo: "cabecalho", texto: "CENTRO ESPECIALIZADO EM REABILITAÇÃO FÍSICA E INTELECTUAL" },
      { tipo: "cabecalho", texto: "ALINA NUNES" },
      { tipo: "linha" },
      { tipo: "titulo", texto: documento.tipo === "atestado" ? "ATESTADO" : "DECLARAÇÃO" },
      { tipo: "rotulo", rotulo: "Paciente", valor: documento.paciente_nome || "-" },
      { tipo: "rotulo", rotulo: "Finalidade", valor: documento.finalidade || "-" },
      documento.terapias
        ? { tipo: "rotulo", rotulo: "Terapias", valor: documento.terapias }
        : null,
      { tipo: "linha" },
      { tipo: "paragrafo", texto: conteudo || "Conteúdo não informado." },
      { tipo: "paragrafo", texto: `Oeiras-PI, ${dataEmissao}.` },
      {
        tipo: "assinatura",
        nome: documento.assinatura_nome || documento.profissional_nome || "Profissional responsável",
        registro: documento.assinatura_registro
          ? `Registro profissional: ${documento.assinatura_registro}`
          : "",
        dataHora: `Assinado digitalmente em ${dataHora}`,
      },
      { tipo: "linha" },
      {
        tipo: "rodape",
        texto:
          "Avenida José Tapety, s/n, Centro, Oeiras - PI · CNPJ 07.681.885.0001-80 · CNES: 7520999",
      },
      {
        tipo: "rodape",
        texto: `Documento emitido eletronicamente em papel timbrado · #${String(
          documento.id
        ).slice(0, 8)}`,
      },
      documento.hash_conteudo
        ? {
            tipo: "rodape",
            texto: `Código de verificação do conteúdo (SHA-256): ${documento.hash_conteudo}`,
          }
        : null,
    ].filter(Boolean);

    const arquivo = emBase64(gerarPdfOficial(blocos));

    await servico.entities.Auditoria.create({
      documento_id: documento.id,
      acao: "imprimiu",
      usuario_id: context.user.id,
      usuario_nome: context.user.full_name || context.user.email,
      usuario_email: context.user.email,
      quando: new Date().toISOString(),
      detalhe: "PDF gerado no servidor",
    });
    registrarLog("pdf_documento", {
      documento: documento.id,
      usuario: context.user.id,
    });

    return { nome: nomeArquivo(documento), base64: arquivo };
  });