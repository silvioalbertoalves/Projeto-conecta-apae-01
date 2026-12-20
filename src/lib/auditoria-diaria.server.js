// Verificações automáticas de integridade e segurança executadas todos os dias.
// Devolve um resumo em texto para o e-mail da direção.

import { buscarTodos } from "@/lib/consultas.server";

const FUSO = "America/Sao_Paulo";
const itens = (resposta) => (Array.isArray(resposta) ? resposta : resposta?.items ?? []);

/** Dia no fuso da instituição, com deslocamento em dias (0 = hoje). */
function diaLocal(deslocamento = 0) {
  const agora = new Date();
  const local = new Date(agora.toLocaleString("en-US", { timeZone: FUSO }));
  local.setDate(local.getDate() + deslocamento);
  const mes = String(local.getMonth() + 1).padStart(2, "0");
  const dia = String(local.getDate()).padStart(2, "0");
  return `${local.getFullYear()}-${mes}-${dia}`;
}

// O dia em São Paulo começa às 03:00 UTC.
const inicioUTC = (dia) => `${dia}T03:00:00.000Z`;
const somenteDigitos = (valor) => String(valor ?? "").replace(/\D/g, "");

/**
 * Roda os controles do dia: documentos, agenda, faltas, ouvidoria, cadastros
 * e possíveis duplicidades de CPF.
 */
export async function executarAuditoria(servico) {
  const hoje = diaLocal();
  const inicio3 = inicioUTC(diaLocal(-3));
  const inicio7 = inicioUTC(diaLocal(-7));

  const [
    assinados,
    aguardando,
    faltasPendentes,
    ouvidoriaPendente,
    profissionaisPendentes,
    proximas,
    usuarios,
  ] = await Promise.all([
    buscarTodos(servico.entities.Documento, { status: "assinado" }),
    servico.entities.Documento.count({
      status: { $in: ["solicitado", "em_analise"] },
      created_date: { $lt: inicio7 },
    }),
    servico.entities.JustificativaFalta.count({ status: "pendente" }),
    servico.entities.Ouvidoria.count({
      status: { $ne: "respondido" },
      created_date: { $lt: inicio3 },
    }),
    servico.entities.Profissional.count({ status: "pendente" }),
    buscarTodos(servico.entities.Agendamento, {
      data: { $gte: hoje },
      status: { $in: ["solicitado", "confirmado"] },
    }),
    // A lista de usuários não aceita paginação na API da plataforma.
    servico.entities.User.list(),
  ]);

  const listaAssinados = itens(assinados);
  const semAssinatura = listaAssinados.filter((item) => !item.assinatura_data).length;
  const semEmail = itens(proximas).filter((item) => !item.paciente_email).length;
  const listaUsuarios = itens(usuarios);
  const semPerfil = listaUsuarios.filter((item) => !item.tipo).length;

  const contagemCpf = new Map();
  listaUsuarios.forEach((item) => {
    const cpf = somenteDigitos(item.cpf);
    if (cpf) contagemCpf.set(cpf, (contagemCpf.get(cpf) ?? 0) + 1);
  });
  const cpfDuplicado = Array.from(contagemCpf.values()).filter((total) => total > 1).length;

  const achados = [];
  if (semAssinatura) {
    achados.push(`${semAssinatura} documento(s) assinado(s) sem data de assinatura`);
  }
  if (aguardando) {
    achados.push(`${aguardando} documento(s) aguardando assinatura há mais de 7 dias`);
  }
  if (faltasPendentes) {
    achados.push(`${faltasPendentes} justificativa(s) de falta aguardando parecer`);
  }
  if (ouvidoriaPendente) {
    achados.push(`${ouvidoriaPendente} manifestação(ões) da ouvidoria sem resposta há mais de 3 dias`);
  }
  if (profissionaisPendentes) {
    achados.push(`${profissionaisPendentes} cadastro(s) profissional(is) aguardando aprovação`);
  }
  if (semEmail) {
    achados.push(`${semEmail} consulta(s) futura(s) sem e-mail do paciente`);
  }
  if (semPerfil) {
    achados.push(`${semPerfil} conta(s) sem perfil definido (paciente ou profissional)`);
  }
  if (cpfDuplicado) {
    achados.push(`${cpfDuplicado} CPF(s) repetido(s) em contas diferentes`);
  }

  return {
    data: hoje,
    total: achados.length,
    resumo:
      achados.length === 0
        ? "Nenhuma inconsistência encontrada nos controles de hoje."
        : `${achados.length} ponto(s) de atenção encontrado(s).`,
    alertas:
      achados.length === 0
        ? "Permissões, documentos, agenda, faltas, ouvidoria e cadastros passaram em todas as verificações."
        : achados.join(" · "),
  };
}