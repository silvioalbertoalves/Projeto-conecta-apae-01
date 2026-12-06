import { createClientFromRequest } from "npm:@base44/sdk";

// Envia o lembrete de consulta aos pacientes com atendimento marcado para amanhã.
// Roda com privilégio de serviço: não depende de ninguém estar com o app aberto.

const FUSO = "America/Sao_Paulo";
const LIMITE = 200;

// Consultas a lembrar: as de amanhã. Como a instituição atende de segunda a
// sexta, o fim de semana é pulado — na sexta o lembrete cobre a segunda-feira.
function dataAlvo(): string {
  const agora = new Date();
  const local = new Date(agora.toLocaleString("en-US", { timeZone: FUSO }));
  local.setDate(local.getDate() + 1);
  if (local.getDay() === 6) local.setDate(local.getDate() + 2);
  if (local.getDay() === 0) local.setDate(local.getDate() + 1);
  const mes = String(local.getMonth() + 1).padStart(2, "0");
  const dia = String(local.getDate()).padStart(2, "0");
  return `${local.getFullYear()}-${mes}-${dia}`;
}

function formatarData(iso: string | undefined): string {
  const [ano, mes, dia] = String(iso ?? "").slice(0, 10).split("-");
  return ano ? `${dia}/${mes}/${ano}` : "data a confirmar";
}

function corpoLembrete(agendamento: any): string {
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

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  // Só a gestão dispara o envio. A rotina agendada roda como o administrador
  // criador do workflow, então também precisa de sessão autenticada de admin.
  let solicitante: any = null;
  try {
    solicitante = await base44.auth.me();
  } catch {
    solicitante = null;
  }
  if (!solicitante) {
    return Response.json({ error: "É necessário estar autenticado." }, { status: 401 });
  }
  if (solicitante.role !== "admin") {
    return Response.json({ error: "Sem permissão para enviar lembretes." }, { status: 403 });
  }

  const data = dataAlvo();

  const resposta = await base44.asServiceRole.entities.Agendamento.filter(
    { data, status: { $in: ["confirmado", "solicitado"] } },
    { sort: "hora_inicio", limit: LIMITE }
  );
  const lista: any[] = Array.isArray(resposta) ? resposta : (resposta?.items ?? []);
  const pendentes = lista.filter((item) => !item.lembrete_enviado);

  let enviados = 0;
  let semEmail = 0;
  let falhas = 0;

  for (const agendamento of pendentes) {
    if (!agendamento.paciente_email) {
      semEmail += 1;
      await base44.asServiceRole.entities.Agendamento.update(agendamento.id, {
        lembrete_detalhe: "Paciente sem e-mail cadastrado",
      });
      continue;
    }

    try {
      await base44.asServiceRole.integrations.Core.SendEmail({
        to: agendamento.paciente_email,
        from_name: "APAE Oeiras",
        subject: `Lembrete de consulta: ${formatarData(agendamento.data)} às ${
          agendamento.hora_inicio ?? ""
        }`,
        body: corpoLembrete(agendamento),
      });
      await base44.asServiceRole.entities.Agendamento.update(agendamento.id, {
        lembrete_enviado: true,
        lembrete_detalhe: `Lembrete enviado para ${agendamento.paciente_email}`,
      });
      enviados += 1;
    } catch (error) {
      const detalhe =
        error instanceof Error ? error.message : "Falha no envio do lembrete";
      falhas += 1;
      await base44.asServiceRole.entities.Agendamento.update(agendamento.id, {
        lembrete_detalhe: detalhe.slice(0, 300),
      });
    }
  }

  return Response.json({ data, total: pendentes.length, enviados, semEmail, falhas });
});