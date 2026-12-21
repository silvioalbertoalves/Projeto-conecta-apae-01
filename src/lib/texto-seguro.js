/**
 * Tratamento de texto que vem de registros gravados por usuários antes de ele
 * entrar em um e-mail. O conteúdo do e-mail é HTML: sem escape, um nome ou uma
 * mensagem com marcação poderia se passar por comunicado oficial da APAE.
 */
const ENTIDADES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Devolve o texto sem marcação ativa: o que estiver escrito aparece como texto. */
export function escaparHtml(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (caractere) => ENTIDADES[caractere]);
}

/** Texto de uma linha só, sem marcação: para assuntos de e-mail. */
export function textoSimples(valor) {
  return String(valor ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}