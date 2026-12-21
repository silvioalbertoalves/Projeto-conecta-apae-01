// Envio dos lembretes de consulta (véspera do atendimento).
// Compartilhado pela rotina agendada (rota /api/lembretes) e pelo botão da
// Central de Regulação, para que o texto e as regras existam num só lugar.

import { registrarLog, mascararEmail } from "@/lib/logs.server";
import { escaparHtml } from "@/lib/texto-seguro";

const FUSO = "America/Sao_Paulo";
const LIMITE = 200;

// Consultas a lembrar: as de amanhã. Como a instituição atende de segunda a
// sexta, o fim de semana é pulado — na sexta o lembrete cobre a segunda-feira.
export function dataAlvo() {
  const agora = new Date();
  const local = new Date(agora.toLocaleString("en-US", { timeZone: FUSO }));
  local.setDate(local.getDate() + 1);
  if (local.getDay() === 6) local.setDate(local.getDate() + 2);
  if (local.getDay() === 0) local.setDate(local.getDate() + 1);
  const mes = String(local.getMonth() + 1).padStart(2, "0");
  const dia = String(local.getDate()).padStart(2, "0");
  return `${local.getFullYear()}-${mes}-${dia}`;
}

function formatarData(iso) {
  const [ano, mes, dia] = String(iso ?? "").slice(0, 10).split("-");
  return ano ? `${dia}/${mes}/${ano}` : "data a confirmar";
}

function corpoLembrete(agendamento) {
  return [
    `Olá, ${agendamento.paciente_nome ?? "paciente"}!`,
    "",
    "Passando para lembrar da sua consulta na APAE Oeiras:",
    "",
    `Data: ${formatarData(agendamento.data)}`,
    `Horário: ${agendamento.hora_inicio ?? "—"}${
      agendamento.hora_fim ? ` às ${agendamento.hora_fim}` : ""
    }`,
    `Atendimento: ${agendamento.terapia ?? "—"}`,
    `Profissional: ${agendamento.profissional_nome ?? "—"}`,
    agendamento.local ? `Local: ${agendamento.local}` : "",
    "",
    "Chegue com 10 minutos de antecedência. Se não puder comparecer, avise a Central de Regulação o quanto antes para liberar a vaga.",
    "",
    "Conecta APAE Oeiras",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Envia os lembretes das consultas do dia seguinte e grava o resultado em cada
 * agendamento. Recebe o cliente com privilégio de serviço.
 */
export async function enviarLembretesDeAmanha(servico) {
  const data = dataAlvo();

  const resposta = await servico.entities.Agendamento.filter(
    { data, status: { $in: ["confirmado", "solicitado"] } },
    { sort: "hora_inicio", limit: LIMITE }
  );
  const lista = Array.isArray(resposta) ? resposta : resposta?.items ?? [];
  const pendentes = lista.filter((item) => !item.lembrete_enviado);

  let enviados = 0;
  let semEmail = 0;
  let falhas = 0;

  for (const agendamento of pendentes) {
    if (!agendamento.paciente_email) {
      semEmail += 1;
      await servico.entities.Agendamento.update(agendamento.id, {
        lembrete_detalhe: "Paciente sem e-mail cadastrado",
      });
      continue;
    }

    try {
      await servico.integrations.Core.SendEmail({
        to: agendamento.paciente_email,
        from_name: "APAE Oeiras",
        subject: `Lembrete de consulta: ${formatarData(agendamento.data)} às ${
          agendamento.hora_inicio ?? ""
        }`,
        body: escaparHtml(corpoLembrete(agendamento)),
      });
      await servico.entities.Agendamento.update(agendamento.id, {
        lembrete_enviado: true,
        lembrete_detalhe: `Lembrete enviado para ${agendamento.paciente_email}`,
      });
      enviados += 1;
    } catch (error) {
      // O erro técnico fica no log; o registro guarda só uma mensagem genérica.
      registrarLog("lembrete_falha", {
        agendamento: agendamento.id,
        destino: mascararEmail(agendamento.paciente_email),
        mensagem: error?.message,
      });
      falhas += 1;
      await servico.entities.Agendamento.update(agendamento.id, {
        lembrete_detalhe: "Não foi possível enviar o lembrete agora.",
      });
    }
  }

  return { data, total: pendentes.length, enviados, semEmail, falhas };
}