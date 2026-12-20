import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { enviarLembretesDeAmanha } from "@/lib/lembretes.server";
import { gerarRelatorioDoDia } from "@/lib/relatorios.server";
import { registrarLog, mascararEmail } from "@/lib/logs.server";
import { hashSha256 } from "@/lib/hash.server";
import { secrets } from "base44:runtime";

/**
 * Destinatários da ouvidoria: vêm do segredo OUVIDORIA_EMAILS (endereços separados
 * por vírgula). Nenhum endereço fixo no código: sem o segredo, o encaminhamento
 * fica registrado como não configurado e a direção vê o motivo no painel.
 */
function destinatariosOuvidoria() {
  const configurado = secrets.get("OUVIDORIA_EMAILS") ?? "";
  return configurado
    .split(/[,;\s]+/)
    .map((item) => item.trim())
    .filter((item) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(item));
}

const TIPO_LABEL = {
  reclamacao: "Reclamação",
  elogio: "Elogio",
  sugestao: "Sugestão",
  duvida: "Dúvida",
};



/** Compara CPFs com ou sem pontuação. */
const somenteDigitos = (valor) => String(valor ?? "").replace(/\D/g, "");

/**
 * Envia o e-mail pela conta Gmail da APAE quando o conector está autorizado.
 * Devolve true se a mensagem saiu pelo Gmail; caso contrário, o envio segue
 * pelo serviço de e-mail do app.
 */
async function enviarPeloGmail(servico, { to, subject, body }) {
  let accessToken;
  try {
    ({ accessToken } = await servico.connectors.getConnection("gmail"));
  } catch {
    return false;
  }

  const emBase64 = (texto) => {
    const bytes = new TextEncoder().encode(texto);
    let binario = "";
    bytes.forEach((byte) => {
      binario += String.fromCharCode(byte);
    });
    return btoa(binario);
  };
  const emBase64Url = (texto) =>
    emBase64(texto).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  const mensagem = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${emBase64(subject)}?=`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    emBase64(body).match(/.{1,76}/g).join("\r\n"),
  ].join("\r\n");

  const resposta = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: emBase64Url(mensagem) }),
  });

  return resposta.ok;
}

/**
 * Encaminha um registro de ouvidoria ao supervisor geral.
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
    // Já encaminhado uma vez: não repete o envio (evita disparo em massa chamando
    // a mesma manifestação várias vezes).
    const JA_ENCAMINHADA = "Manifestação já encaminhada à direção.";
    const REGISTRADA_SEM_ENVIO =
      "Manifestação registrada. O envio por e-mail não pôde ser concluído agora.";

    if (registro.email_enviado) {
      return { enviado: true, mensagem: JA_ENCAMINHADA };
    }

    const destinatarios = destinatariosOuvidoria();
    if (!destinatarios.length) {
      const detalhe = "Destinatários da ouvidoria não configurados.";
      await servico.entities.Ouvidoria.update(data.id, {
        email_enviado: false,
        email_detalhe: detalhe,
      });
      registrarLog("ouvidoria_sem_destinatarios", { registro: data.id });
      return { enviado: false, mensagem: REGISTRADA_SEM_ENVIO };
    }

    // Reserva atômica: só a chamada que conseguir marcar o registro dispara os
    // e-mails. Dois cliques ao mesmo tempo não encaminham a manifestação em dobro.
    const reserva = await servico.entities.Ouvidoria.updateMany(
      { id: data.id, email_enviado: false },
      { $set: { email_enviado: true, email_detalhe: "Envio em andamento" } }
    );
    if (!reserva?.updated) {
      return { enviado: true, mensagem: JA_ENCAMINHADA };
    }

    const corpo = [
      `Tipo: ${TIPO_LABEL[registro.tipo] ?? registro.tipo}`,
      `Assunto: ${registro.assunto}`,
      `Autor: ${registro.autor_nome ?? "—"} (${registro.autor_email ?? "—"})`,
      `Data: ${new Date(registro.created_date).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
      "",
      registro.mensagem,
    ].join("\n");

    // Os envios saem em paralelo: um destinatário lento não segura o outro nem
    // estoura o tempo da função quando há várias manifestações ao mesmo tempo.
    const assunto = `[Ouvidoria] ${TIPO_LABEL[registro.tipo] ?? registro.tipo} — ${registro.assunto}`;
    const resultados = await Promise.all(
      destinatarios.map(async (destino) => {
        try {
          if (await enviarPeloGmail(servico, { to: destino, subject: assunto, body: corpo })) {
            return { ok: true, texto: `${destino}: enviado pelo Gmail` };
          }
          await servico.integrations.Core.SendEmail({
            to: destino,
            from_name: "Ouvidoria Apae Oeiras",
            subject: assunto,
            body: corpo,
          });
          return { ok: true, texto: `${destino}: enviado` };
        } catch (error) {
          return { ok: false, texto: `${destino}: ${error?.message ?? "falha no envio"}` };
        }
      })
    );
    const enviado = resultados.some((item) => item.ok);
    const detalhe = resultados.map((item) => item.texto).join(" | ").slice(0, 900);
    registrarLog("ouvidoria_envio", {
      registro: data.id,
      enviado,
      destinos: destinatarios.map((destino) => mascararEmail(destino)),
    });

    await servico.entities.Ouvidoria.update(data.id, {
      email_enviado: enviado,
      email_detalhe: detalhe,
    });

    // Quem registrou recebe só o essencial; o detalhe do envio fica no registro,
    // visível apenas para a direção.
    return { enviado, mensagem: enviado ? "Manifestação encaminhada à direção." : REGISTRADA_SEM_ENVIO };
  });

/**
 * Assina o documento no servidor: a data e a hora são gravadas no momento da
 * assinatura, e o nome vem da sessão do profissional autenticado.
 */
export const assinarDocumento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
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

    // O texto assinado é o que já está gravado no servidor (salvo antes pelo
    // próprio profissional): nada do que o navegador mandar entra na assinatura.
    const conteudoAssinado = String(documento.conteudo ?? "").trim();
    if (conteudoAssinado.length < 20) {
      throw Object.assign(
        new Error("O documento ainda não tem conteúdo para assinar."),
        { status: 409 }
      );
    }
    const hashConteudo = await hashSha256(conteudoAssinado);

    // O registro do conselho vem do cadastro profissional da conta, não do
    // navegador, para que o documento impresso traga o número correto.
    const cadastros = await servico.entities.Profissional.filter({ user_id: context.user.id });
    const lista = Array.isArray(cadastros) ? cadastros : cadastros?.items ?? [];
    const registro = lista[0]?.registro;

    const assinaturaData = new Date().toISOString();
    await servico.entities.Documento.update(data.id, {
      status: "assinado",
      assinatura_nome: context.user.full_name || documento.profissional_nome || "Profissional",
      assinatura_data: assinaturaData,
      hash_conteudo: hashConteudo,
      ...(registro ? { assinatura_registro: registro } : {}),
    });

    // Trilha de auditoria: quem assinou e quando.
    await servico.entities.Auditoria.create({
      documento_id: documento.id,
      acao: "assinou",
      usuario_id: context.user.id,
      usuario_nome: context.user.full_name || context.user.email,
      usuario_email: context.user.email,
      quando: assinaturaData,
      detalhe: `${documento.tipo === "atestado" ? "Atestado" : "Declaração"} de ${documento.paciente_nome ?? "paciente"} · SHA-256 ${hashConteudo}`,
    });

    await gravarAuditoria(servico, context.user, {
      acao: "editar",
      entidade: "Documento",
      registro_id: documento.id,
      detalhe: "Assinatura do documento",
    });

    return { assinaturaData, hash: hashConteudo };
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
    const ehDono = context.user.role === "admin";

    if (data.tipo === "profissional" && !ehDono) {
      const cadastros = await servico.entities.Profissional.filter({ user_id: context.user.id });
      const lista = Array.isArray(cadastros) ? cadastros : cadastros?.items ?? [];
      const cadastro = lista[0];
      if (!cadastro) {
        throw Object.assign(new Error("Cadastro profissional não encontrado para esta conta."), {
          status: 403,
        });
      }
      // Cadastros antigos não têm o campo: são tratados como já aprovados.
      const situacao = cadastro.status ?? "aprovado";
      if (situacao === "pendente") {
        throw Object.assign(
          new Error("Seu cadastro profissional está em análise pela direção da APAE."),
          { status: 403 }
        );
      }
      if (situacao === "recusado") {
        throw Object.assign(
          new Error("Seu cadastro profissional não foi aprovado. Procure a direção da APAE."),
          { status: 403 }
        );
      }
    }

    await servico.entities.User.update(context.user.id, { tipo: data.tipo });
    return { tipo: data.tipo };
  });

/**
 * Cria o cadastro profissional do próprio usuário. O status é decidido aqui,
 * no servidor: pendente para quem depende da análise da direção e aprovado
 * apenas para administradores. O navegador não escolhe o status.
 */
export const solicitarCadastroProfissional = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      especialidade: z.string().max(120).optional(),
      registro: z.string().max(60).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const resposta = await servico.entities.Profissional.filter({ user_id: context.user.id });
    const existentes = Array.isArray(resposta) ? resposta : resposta?.items ?? [];

    if (existentes.length) {
      return { status: existentes[0].status ?? "pendente" };
    }

    const ehAdmin = context.user.role === "admin";
    const cadastro = await servico.entities.Profissional.create({
      user_id: context.user.id,
      nome: context.user.full_name || context.user.email,
      email: context.user.email,
      especialidade: data.especialidade ?? "",
      registro: data.registro ?? "",
      ativo: true,
      status: ehAdmin ? "aprovado" : "pendente",
      ...(ehAdmin
        ? { aprovado_por: context.user.email, aprovado_em: new Date().toISOString() }
        : {}),
    });

    return { status: cadastro.status };
  });

/**
 * Situação do cadastro profissional da conta aberta. Serve para liberar, aos
 * profissionais aprovados, o bloqueio opcional por PIN e biometria no perfil,
 * mesmo quando a conta ainda está com o perfil de acesso de paciente.
 */
export const meuCadastroProfissional = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const resposta = await context
      .getBase44()
      .asServiceRole.entities.Profissional.filter({ user_id: context.user.id });
    const lista = Array.isArray(resposta) ? resposta : resposta?.items ?? [];
    const cadastro = lista[0];
    return { status: cadastro ? cadastro.status ?? "aprovado" : null };
  });

/**
 * Registra na trilha de auditoria que o usuário abriu ou imprimiu um documento.
 * O nome, o e-mail e o horário vêm da sessão e do servidor, nunca do navegador.
 */
export const registrarAcessoDocumento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      documento_id: z.string().min(1).max(64),
      acao: z.enum(["visualizou", "imprimiu"]),
    })
  )
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const documento = await servico.entities.Documento.get(data.documento_id);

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

    await servico.entities.Auditoria.create({
      documento_id: documento.id,
      acao: data.acao,
      usuario_id: context.user.id,
      usuario_nome: context.user.full_name || context.user.email,
      usuario_email: context.user.email,
      quando: new Date().toISOString(),
      detalhe: `${documento.tipo === "atestado" ? "Atestado" : "Declaração"} de ${documento.paciente_nome ?? "paciente"}`,
    });

    await gravarAuditoria(servico, context.user, {
      acao: "visualizar",
      entidade: "Documento",
      registro_id: documento.id,
      detalhe:
        data.acao === "imprimiu" ? "Impressão do documento" : "Visualização do documento",
    });

    return { ok: true };
  });

/**
 * Exclui a conta do usuário autenticado e os registros ligados a ela.
 * Roda com privilégio de serviço porque o próprio usuário não pode apagar a
 * conta pela API; o alvo é sempre o id da sessão, nunca um id enviado pelo navegador.
 */
export const excluirConta = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const servico = context.getBase44().asServiceRole;
    const id = context.user.id;

    // Uma conta de gestão apagada por engano deixaria a instituição sem
    // administrador. Só outro administrador ou a plataforma podem removê-la.
    if (context.user.role === "admin") {
      throw Object.assign(
        new Error("Contas de gestão não podem ser excluídas pelo portal. Procure a plataforma."),
        { status: 403 }
      );
    }

    await servico.entities.Agendamento.deleteMany({ paciente_id: id });
    await servico.entities.Agendamento.deleteMany({ profissional_id: id });
    await servico.entities.Documento.deleteMany({ paciente_id: id });
    await servico.entities.Documento.deleteMany({ profissional_id: id });
    await servico.entities.Medicamento.deleteMany({ paciente_id: id });
    await servico.entities.Ouvidoria.deleteMany({ autor_id: id });
    await servico.entities.JustificativaFalta.deleteMany({ profissional_id: id });
    await servico.entities.Escala.deleteMany({ profissional_id: id });
    await servico.entities.Aviso.deleteMany({ profissional_id: id });
    await servico.entities.Profissional.deleteMany({ user_id: id });

    await gravarAuditoria(servico, context.user, {
      acao: "excluir",
      entidade: "Conta",
      registro_id: id,
      detalhe: "Exclusão da própria conta e dos registros ligados a ela",
    });

    await servico.entities.User.delete(id);
    return { excluida: true };
  });

/**
 * Envia ao paciente o aviso de consulta marcada e grava o resultado no próprio
 * agendamento, para a Central saber se o aviso saiu.
 */
export const notificarAgendamento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Sem permissão"), { status: 403 });
    }
    const servico = context.getBase44().asServiceRole;
    const agendamento = await servico.entities.Agendamento.get(data.id);

    if (!agendamento) {
      throw Object.assign(new Error("Agendamento não encontrado"), { status: 404 });
    }
    if (agendamento.email_enviado) {
      return { enviado: true, detalhe: agendamento.email_detalhe ?? "" };
    }
    if (!agendamento.paciente_email) {
      await servico.entities.Agendamento.update(data.id, {
        email_enviado: false,
        email_detalhe: "Paciente sem e-mail cadastrado",
      });
      return { enviado: false, detalhe: "Paciente sem e-mail cadastrado" };
    }

    const [ano, mes, dia] = String(agendamento.data ?? "").slice(0, 10).split("-");
    const dataFormatada = ano ? `${dia}/${mes}/${ano}` : "data a confirmar";
    const corpo = [
      `Olá, ${agendamento.paciente_nome ?? "paciente"}!`,
      "",
      "Sua consulta na APAE Oeiras foi agendada:",
      "",
      `Data: ${dataFormatada}`,
      `Horário: ${agendamento.hora_inicio ?? "—"}${agendamento.hora_fim ? ` às ${agendamento.hora_fim}` : ""}`,
      `Atendimento: ${agendamento.terapia ?? "—"}`,
      `Profissional: ${agendamento.profissional_nome ?? "—"}`,
      agendamento.local ? `Local: ${agendamento.local}` : "",
      "",
      "Em caso de impossibilidade de comparecer, avise a Central de Regulação com antecedência.",
      "",
      "Conecta APAE Oeiras",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await servico.integrations.Core.SendEmail({
        to: agendamento.paciente_email,
        from_name: "APAE Oeiras",
        subject: `Consulta agendada: ${dataFormatada} às ${agendamento.hora_inicio ?? ""}`,
        body: corpo,
      });
      await servico.entities.Agendamento.update(data.id, {
        email_enviado: true,
        email_detalhe: `Aviso enviado para ${agendamento.paciente_email}`,
      });
      return { enviado: true, detalhe: "Aviso enviado ao paciente" };
    } catch (error) {
      // O detalhe técnico vai para o log estruturado; a tela recebe o essencial.
      registrarLog("agendamento_email_falha", {
        agendamento: data.id,
        destino: mascararEmail(agendamento.paciente_email),
        mensagem: error?.message,
      });
      const detalhe = "Não foi possível enviar o aviso agora.";
      await servico.entities.Agendamento.update(data.id, {
        email_enviado: false,
        email_detalhe: detalhe,
      });
      return { enviado: false, detalhe };
    }
  });

/** Grava um evento na trilha de auditoria (leitura restrita a administradores). */
async function gravarAuditoria(servico, usuario, dados) {
  await servico.entities.AuditLogs.create({
    usuario_id: usuario.id,
    usuario_nome: usuario.full_name || usuario.email,
    usuario_email: usuario.email,
    quando: new Date().toISOString(),
    ...dados,
  });
}

const ACAO_SESSAO = { entrada: "login", saida: "logout", inatividade: "inatividade" };

/**
 * Grava um evento de sessão (login, logout ou inatividade) na trilha de
 * auditoria. A identidade vem sempre da sessão autenticada.
 */
export const registrarLogAcesso = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      acao: z.enum(["entrada", "saida", "inatividade"]),
      rota: z.string().max(300).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const rotulos = {
      entrada: "Entrada na plataforma",
      saida: "Saída da conta",
      inatividade: "Sessão encerrada por inatividade",
    };

    await gravarAuditoria(servico, context.user, {
      acao: ACAO_SESSAO[data.acao],
      entidade: "Sessão",
      registro_id: context.user.id,
      detalhe: [rotulos[data.acao], data.rota].filter(Boolean).join(" · "),
    });

    return { ok: true };
  });

const ENTIDADES_AUDITADAS = [
  "Agendamento",
  "Documento",
  "Medicamento",
  "JustificativaFalta",
  "Ouvidoria",
  "Profissional",
];

/**
 * Registra uma ação sobre dados de paciente. Antes de gravar, confirma que o
 * usuário realmente tem acesso ao registro citado (as regras de segurança valem
 * aqui como no navegador), para não aceitar entradas forjadas.
 */
export const registrarAuditoria = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      acao: z.enum(["visualizar", "criar", "editar"]),
      entidade: z.enum(ENTIDADES_AUDITADAS),
      registro_id: z.string().min(1).max(64),
    })
  )
  .handler(async ({ data, context }) => {
    const cliente = context.getBase44();

    // O registro precisa existir e estar acessível a quem chama: sem isso,
    // qualquer pessoa encheria a trilha com eventos de registros alheios.
    try {
      await cliente.entities[data.entidade].get(data.registro_id);
    } catch (error) {
      if (error?.status === 404) return { registrado: false };
      throw error;
    }

    await gravarAuditoria(cliente.asServiceRole, context.user, {
      acao: data.acao,
      entidade: data.entidade,
      registro_id: data.registro_id,
    });

    return { registrado: true };
  });

/**
 * Exclui uma medicação. O servidor confere o registro e o acesso antes de
 * apagar e grava a exclusão na trilha de auditoria, que o navegador não
 * consegue forjar.
 */
export const excluirMedicamento = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const medicamento = await servico.entities.Medicamento.get(data.id);

    if (!medicamento) {
      throw Object.assign(new Error("Medicação não encontrada"), { status: 404 });
    }
    // Só a direção exclui medicações.
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Somente a direção pode excluir medicações."), {
        status: 403,
      });
    }

    await servico.entities.Medicamento.delete(data.id);
    await gravarAuditoria(servico, context.user, {
      acao: "excluir",
      entidade: "Medicamento",
      registro_id: data.id,
      detalhe: `Exclusão da medicação ${medicamento.nome ?? ""}`.trim(),
    });

    return { excluido: true };
  });

/**
 * Avisa os pacientes com atendimento no dia da falta registrada pelo profissional,
 * informando que a consulta será remarcada pela Central de Regulação.
 */
export const notificarFalta = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const falta = await servico.entities.JustificativaFalta.get(data.id);

    if (!falta) {
      throw Object.assign(new Error("Justificativa não encontrada"), { status: 404 });
    }
    // Só a direção avisa os pacientes sobre a falta.
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Somente a direção pode avisar os pacientes."), {
        status: 403,
      });
    }
    // Já avisado uma vez: não repete os e-mails.
    if (falta.aviso_enviado) {
      return { enviados: 0, semEmail: 0, falhas: 0, detalhe: falta.aviso_detalhe ?? "" };
    }

    const resposta = await servico.entities.Agendamento.filter(
      {
        profissional_id: falta.profissional_id,
        data: falta.data_falta,
        status: { $in: ["solicitado", "confirmado"] },
      },
      { sort: "hora_inicio", limit: 100 }
    );
    const agendamentos = Array.isArray(resposta) ? resposta : resposta?.items ?? [];

    const [ano, mes, dia] = String(falta.data_falta ?? "").slice(0, 10).split("-");
    const dataFormatada = ano ? `${dia}/${mes}/${ano}` : "data informada";
    let enviados = 0;
    let semEmail = 0;
    let falhas = 0;

    for (const agendamento of agendamentos) {
      if (!agendamento.paciente_email) {
        semEmail += 1;
        continue;
      }

      const corpo = [
        `Olá, ${agendamento.paciente_nome ?? "paciente"}!`,
        "",
        "Informamos que o atendimento abaixo precisará ser remarcado, pois o profissional registrou falta nesta data:",
        "",
        `Data: ${dataFormatada}`,
        `Horário: ${agendamento.hora_inicio ?? "—"}${
          agendamento.hora_fim ? ` às ${agendamento.hora_fim}` : ""
        }`,
        `Atendimento: ${agendamento.terapia ?? "—"}`,
        `Profissional: ${agendamento.profissional_nome ?? falta.profissional_nome ?? "—"}`,
        "",
        "A Central de Regulação entrará em contato para definir a nova data. A falta não será registrada ao paciente.",
        "",
        "Conecta APAE Oeiras",
      ].join("\n");

      try {
        await servico.integrations.Core.SendEmail({
          to: agendamento.paciente_email,
          from_name: "APAE Oeiras",
          subject: `Atendimento a remarcar: ${dataFormatada} às ${agendamento.hora_inicio ?? ""}`,
          body: corpo,
        });
        enviados += 1;
        registrarLog("falta_aviso_enviado", {
          falta: data.id,
          destino: mascararEmail(agendamento.paciente_email),
        });
      } catch (error) {
        falhas += 1;
        registrarLog("falta_aviso_falha", {
          falta: data.id,
          destino: mascararEmail(agendamento.paciente_email),
          mensagem: error?.message,
        });
      }
    }

    const detalhe = [
      `${enviados} aviso(s) enviado(s)`,
      semEmail ? `${semEmail} paciente(s) sem e-mail` : "",
      falhas ? `${falhas} com falha` : "",
    ]
      .filter(Boolean)
      .join(", ");

    await servico.entities.JustificativaFalta.update(data.id, {
      aviso_enviado: enviados > 0,
      aviso_detalhe: detalhe,
    });

    return { enviados, semEmail, falhas, detalhe };
  });

/**
 * Salva os dados do perfil do usuário autenticado e trava CPF repetido:
 * o mesmo CPF não pode existir em duas contas, seja paciente ou profissional.
 */
export const atualizarPerfil = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      cpf: z.string().max(20).optional(),
      telefone: z.string().max(40).optional(),
      data_nascimento: z.string().max(20).optional(),
      contato_emergencia: z.string().max(200).optional(),
      observacoes_saude: z.string().max(2000).optional(),
      especialidade: z.string().max(120).optional(),
      registro_profissional: z.string().max(60).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const servico = context.getBase44().asServiceRole;
    const cpf = somenteDigitos(data.cpf);

    if (cpf) {
      const resposta = await servico.entities.User.list();
      const usuarios = Array.isArray(resposta) ? resposta : resposta?.items ?? [];
      const repetido = usuarios.some(
        (item) => item.id !== context.user.id && somenteDigitos(item.cpf) === cpf
      );
      if (repetido) {
        throw Object.assign(
          new Error("Este CPF já está cadastrado em outra conta da APAE."),
          { status: 409 }
        );
      }
    }

    await servico.entities.User.update(context.user.id, data);
    return { ok: true };
  });

/**
 * Envia agora os lembretes das consultas de amanhã (botão da Central de
 * Regulação). A mesma rotina roda sozinha de madrugada pela rota /api/lembretes.
 */
export const enviarLembretesAgora = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Sem permissão para enviar lembretes."), { status: 403 });
    }
    return enviarLembretesDeAmanha(context.getBase44().asServiceRole);
  });

/**
 * Gera na hora o fechamento do dia (botão do painel da direção). A mesma rotina
 * roda sozinha ao fim de cada dia pela rota /api/relatorios.
 */
export const gerarRelatorioAgora = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Somente a direção gera os relatórios."), {
        status: 403,
      });
    }
    return gerarRelatorioDoDia(context.getBase44().asServiceRole);
  });