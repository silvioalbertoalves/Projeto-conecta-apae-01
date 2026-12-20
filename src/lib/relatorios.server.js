// Relatórios automáticos da rede: o fechamento de cada dia é gerado e guardado
// para o painel da direção, e o resumo da semana alimenta o e-mail semanal.
// Compartilhado pela rotina agendada (rota /api/relatorios) e pelo botão do painel.

import { buscarTodos } from "@/lib/consultas.server";

const FUSO = "America/Sao_Paulo";

const itens = (resposta) => (Array.isArray(resposta) ? resposta : resposta?.items ?? []);

/** Dia no fuso da instituição, com deslocamento em dias (0 = hoje). */
export function diaLocal(deslocamento = 0) {
  const agora = new Date();
  const local = new Date(agora.toLocaleString("en-US", { timeZone: FUSO }));
  local.setDate(local.getDate() + deslocamento);
  const mes = String(local.getMonth() + 1).padStart(2, "0");
  const dia = String(local.getDate()).padStart(2, "0");
  return `${local.getFullYear()}-${mes}-${dia}`;
}

function somarDia(iso) {
  const [ano, mes, dia] = String(iso).split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia + 1)).toISOString().slice(0, 10);
}

function formatar(iso) {
  const [ano, mes, dia] = String(iso ?? "").slice(0, 10).split("-");
  return ano ? `${dia}/${mes}/${ano}` : "—";
}

// O dia em São Paulo começa às 03:00 UTC.
const inicioUTC = (dia) => `${dia}T03:00:00.000Z`;

/**
 * Gera (ou atualiza) o relatório de um dia e o guarda para o painel da direção.
 */
export async function gerarRelatorioDoDia(servico, dia = diaLocal()) {
  const inicio = inicioUTC(dia);
  const fim = inicioUTC(somarDia(dia));

  const [
    agendamentos,
    realizados,
    cancelados,
    faltas,
    documentos,
    ouvidorias,
    medicacoes,
    profissionais,
    atendidos,
  ] = await Promise.all([
    servico.entities.Agendamento.count({ data: dia }),
    servico.entities.Agendamento.count({ data: dia, status: "realizado" }),
    servico.entities.Agendamento.count({
      data: dia,
      status: { $in: ["cancelado", "recusado"] },
    }),
    servico.entities.JustificativaFalta.count({ data_falta: dia }),
    servico.entities.Documento.count({
      status: "assinado",
      assinatura_data: { $gte: inicio, $lt: fim },
    }),
    servico.entities.Ouvidoria.count({ created_date: { $gte: inicio, $lt: fim } }),
    servico.entities.Medicamento.count({ ativo: true }),
    servico.entities.Profissional.count({ ativo: true }),
    buscarTodos(servico.entities.Agendamento, { data: dia, status: "realizado" }),
  ]);

  const pacientes = new Set(
    itens(atendidos)
      .map((item) => item.paciente_id)
      .filter(Boolean)
  ).size;

  const resumo = [
    `${agendamentos} atendimento(s) na agenda`,
    `${realizados} realizado(s)`,
    cancelados ? `${cancelados} cancelado(s) ou recusado(s)` : "",
    `${faltas} falta(s) de profissional`,
    `${documentos} documento(s) emitido(s)`,
    `${ouvidorias} manifestação(ões) na ouvidoria`,
    `${pacientes} paciente(s) atendido(s)`,
    `${medicacoes} medicação(ões) ativa(s)`,
    `${profissionais} profissional(is) ativo(s)`,
  ]
    .filter(Boolean)
    .join(" · ");

  const registro = {
    data: dia,
    gerado_em: new Date().toISOString(),
    agendamentos,
    realizados,
    cancelados,
    faltas,
    documentos,
    ouvidorias,
    pacientes,
    medicacoes,
    profissionais,
    resumo,
  };

  const existentes = itens(
    await servico.entities.RelatorioDiario.filter({ data: dia }, { limit: 1 })
  );
  if (existentes[0]) {
    await servico.entities.RelatorioDiario.update(existentes[0].id, registro);
  } else {
    await servico.entities.RelatorioDiario.create(registro);
  }

  return registro;
}

/** Totais dos últimos sete dias, usados no e-mail semanal da direção. */
export async function resumoSemanal(servico) {
  const hoje = diaLocal();
  const primeiro = diaLocal(-6);
  const inicio = inicioUTC(primeiro);
  const fim = inicioUTC(somarDia(hoje));

  const [agendamentos, realizados, cancelados, faltas, documentos, ouvidorias, atendidos] =
    await Promise.all([
      servico.entities.Agendamento.count({
        data: { $gte: primeiro, $lte: hoje },
      }),
      servico.entities.Agendamento.count({
        data: { $gte: primeiro, $lte: hoje },
        status: "realizado",
      }),
      servico.entities.Agendamento.count({
        data: { $gte: primeiro, $lte: hoje },
        status: { $in: ["cancelado", "recusado"] },
      }),
      servico.entities.JustificativaFalta.count({
        data_falta: { $gte: primeiro, $lte: hoje },
      }),
      servico.entities.Documento.count({
        status: "assinado",
        assinatura_data: { $gte: inicio, $lt: fim },
      }),
      servico.entities.Ouvidoria.count({ created_date: { $gte: inicio, $lt: fim } }),
      buscarTodos(servico.entities.Agendamento, {
        data: { $gte: primeiro, $lte: hoje },
        status: "realizado",
      }),
    ]);

  const pacientes = new Set(
    itens(atendidos)
      .map((item) => item.paciente_id)
      .filter(Boolean)
  ).size;

  return {
    periodo: `${formatar(primeiro)} a ${formatar(hoje)}`,
    agendamentos,
    realizados,
    cancelados,
    faltas,
    documentos,
    ouvidorias,
    pacientes,
    detalhe: `${pacientes} paciente(s) atendido(s), ${faltas} falta(s) de profissional e ${documentos} documento(s) emitido(s) no período.`,
  };
}