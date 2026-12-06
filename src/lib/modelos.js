// Modelos de atestado e declaração. Os campos entre chaves são preenchidos
// automaticamente pelo sistema no papel timbrado, na hora da impressão.
export const CAMPOS_AUTOMATICOS = [
  { chave: "{{paciente}}", rotulo: "nome do paciente" },
  { chave: "{{profissional}}", rotulo: "profissional responsável" },
  { chave: "{{data}}", rotulo: "data atual" },
];

export const MODELOS = [
  {
    id: "atestado-comparecimento",
    tipo: "atestado",
    titulo: "Atestado de comparecimento",
    descricao: "Comprova a presença do paciente no atendimento.",
    texto:
      "Atesto, para os devidos fins, que {{paciente}} compareceu a atendimento nesta instituição em {{data}}, no período de ______ às ______, sendo atendido(a) por {{profissional}}.\n\nO presente atestado é emitido a pedido do interessado, para comprovar o comparecimento.",
  },
  {
    id: "atestado-acompanhamento",
    tipo: "atestado",
    titulo: "Atestado de acompanhamento",
    descricao: "Para o responsável que acompanha o paciente.",
    texto:
      "Atesto, para os devidos fins, que o(a) acompanhante de {{paciente}} permaneceu nesta instituição em {{data}}, durante o atendimento realizado por {{profissional}}, tendo necessidade de ausentar-se de suas atividades para acompanhar o(a) paciente.",
  },
  {
    id: "declaracao-atendimento",
    tipo: "declaracao",
    titulo: "Declaração de atendimento",
    descricao: "Informa que o paciente está em acompanhamento.",
    texto:
      "Declaro, para os devidos fins, que {{paciente}} encontra-se em acompanhamento nesta instituição, com atendimentos realizados pela equipe multidisciplinar da APAE Oeiras.\n\nSendo expressão da verdade, firmo a presente declaração em {{data}}.",
  },
  {
    id: "declaracao-terapias",
    tipo: "declaracao",
    titulo: "Declaração de terapias",
    descricao: "Lista as terapias em que o paciente é atendido.",
    texto:
      "Declaro, para os devidos fins, que {{paciente}} realiza atendimentos de {{terapias}} nesta instituição, sob responsabilidade de {{profissional}}.\n\nDeclaração emitida em {{data}}.",
  },
  {
    id: "declaracao-comparecimento",
    tipo: "declaracao",
    titulo: "Declaração de comparecimento",
    descricao: "Registra a data e o horário do atendimento.",
    texto:
      "Declaro, para os devidos fins, que {{paciente}} compareceu a atendimento nesta instituição em {{data}}, no período de ______ às ______, sendo atendido(a) por {{profissional}}.",
  },
];

const VAZIO = "____________________";

/**
 * Troca os campos automáticos pelos dados reais do documento.
 * O que não estiver disponível vira uma linha para preenchimento manual.
 */
export function preencherModelo(texto, dados = {}) {
  if (!texto) return "";
  const valores = {
    paciente: dados.paciente || VAZIO,
    profissional: dados.profissional || VAZIO,
    data: dados.data || new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }),
    terapias: dados.terapias || VAZIO,
    finalidade: dados.finalidade || VAZIO,
  };

  return texto.replace(/\{\{(paciente|profissional|data|terapias|finalidade)\}\}/g, (_, campo) => valores[campo]);
}