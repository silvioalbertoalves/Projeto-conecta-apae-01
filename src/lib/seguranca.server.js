// Derivação e conferência do PIN do aparelho (PBKDF2/SHA-256).
// O PIN nunca é guardado em texto: apenas o derivado e o sal.

const ITERACOES = 60000;

const emHex = (buffer) =>
  Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

const deHex = (texto) =>
  new Uint8Array(String(texto).match(/.{2}/g).map((par) => parseInt(par, 16)));

async function derivar(pin, saltHex) {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: deHex(saltHex), iterations: ITERACOES, hash: "SHA-256" },
    chave,
    256
  );
  return emHex(bits);
}

export async function gerarHashPin(pin) {
  const salt = emHex(crypto.getRandomValues(new Uint8Array(16)));
  return { hash: await derivar(pin, salt), salt };
}

export async function conferirPin(pin, salt, hash) {
  if (!salt || !hash) return false;
  const calculado = await derivar(pin, salt);
  if (calculado.length !== hash.length) return false;
  // Comparação de tempo constante.
  let diferenca = 0;
  for (let i = 0; i < calculado.length; i += 1) {
    diferenca |= calculado.charCodeAt(i) ^ hash.charCodeAt(i);
  }
  return diferenca === 0;
}