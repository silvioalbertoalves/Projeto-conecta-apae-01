import DOMPurify from "dompurify";

/**
 * Única porta de entrada para HTML vindo de pessoas que usam o app (editor de texto
 * rico, modelos de documento, mensagens formatadas). Devolve HTML limpo: sem script,
 * sem evento inline, sem iframe, sem formulário e sem link para fora do protocolo
 * seguro. No servidor não existe DOM, então o conteúdo volta como texto puro, nunca
 * como HTML não verificado.
 */
const PERMITIDOS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "blockquote",
  "h1",
  "h2",
  "h3",
  "h4",
  "span",
  "a",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
];

export function sanitizarHtml(html) {
  const entrada = String(html ?? "");
  if (!entrada) return "";
  if (typeof window === "undefined") {
    // Sem DOM: nenhuma marcação sobrevive, apenas o texto.
    return entrada.replace(/<[^>]*>/g, "").trim();
  }
  return DOMPurify.sanitize(entrada, {
    ALLOWED_TAGS: PERMITIDOS,
    ALLOWED_ATTR: ["href", "title"],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:)/i,
  });
}

/** Texto puro de um HTML, para registrar em auditoria e comparar conteúdo. */
export function textoDeHtml(html) {
  return String(html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}