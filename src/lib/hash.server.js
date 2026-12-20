// Hash do conteúdo assinado: garante que o texto guardado não muda depois da
// assinatura e permite conferir o documento impresso.

export async function hashSha256(texto) {
  const bytes = new TextEncoder().encode(String(texto ?? ""));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}