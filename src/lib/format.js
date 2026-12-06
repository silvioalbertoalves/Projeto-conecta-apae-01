export const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

export const DIAS_SEMANA = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
];

export function hojeISO() {
  const agora = new Date();
  const local = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function formatarData(iso) {
  if (!iso) return "—";
  const [ano, mes, dia] = String(iso).slice(0, 10).split("-");
  if (!ano || !mes || !dia) return String(iso);
  return `${dia}/${mes}/${ano}`;
}

export function formatarDataCurta(iso) {
  if (!iso) return { dia: "--", mes: "---" };
  const [, mes, dia] = String(iso).slice(0, 10).split("-");
  return { dia, mes: MESES_CURTOS[Number(mes) - 1] ?? "---" };
}

export function formatarDataLonga(iso) {
  if (!iso) return "—";
  const [ano, mes, dia] = String(iso).slice(0, 10).split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return `${dia} de ${MESES[mes - 1]} de ${ano}`;
}

export function diaDaSemana(iso) {
  if (!iso) return "";
  const [ano, mes, dia] = String(iso).slice(0, 10).split("-").map(Number);
  return DIAS_SEMANA[new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()];
}

export function formatarDataHora(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function iniciais(nome) {
  if (!nome) return "?";
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();
}

export function somarDias(iso, dias) {
  const [ano, mes, dia] = String(iso).slice(0, 10).split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

// Segunda a domingo da semana pedida (0 = semana atual, 1 = próxima).
export function semanaISO(offsetSemanas = 0) {
  const [ano, mes, dia] = hojeISO().split("-").map(Number);
  const referencia = new Date(Date.UTC(ano, mes - 1, dia));
  const diaSemana = referencia.getUTCDay();
  const deslocamento = diaSemana === 0 ? -6 : 1 - diaSemana;
  const inicio = new Date(Date.UTC(ano, mes - 1, dia + deslocamento + offsetSemanas * 7));
  const fim = new Date(inicio);
  fim.setUTCDate(fim.getUTCDate() + 6);
  return { inicio: inicio.toISOString().slice(0, 10), fim: fim.toISOString().slice(0, 10) };
}

export function itens(resposta) {
  if (Array.isArray(resposta)) return resposta;
  return resposta?.items ?? [];
}