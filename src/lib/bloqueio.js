// Bloqueio do aparelho: PIN próprio do app ou biometria/PIN do próprio aparelho
// (WebAuthn com autenticador de plataforma). A credencial biométrica fica só
// neste aparelho e é vinculada ao endereço do app.

import { lerSessao, gravarSessao, removerSessao } from "@/lib/storage-seguro";

const chaveLiberado = (id) => `bloqueio-liberado:${id}`;
const chaveCredencial = (id) => `bloqueio-biometria:${id}`;

// O desbloqueio vale para a aba aberta. Sem armazenamento disponível, o app pede o
// PIN de novo e registra o motivo, em vez de quebrar a tela.
export const marcarLiberado = (id) => gravarSessao(chaveLiberado(id), "1");
export const estaLiberado = (id) => lerSessao(chaveLiberado(id)) === "1";
export const limparLiberado = (id) => removerSessao(chaveLiberado(id));

export function credencialSalva(id) {
  try {
    return localStorage.getItem(chaveCredencial(id)) || null;
  } catch {
    return null;
  }
}

export function removerCredencial(id) {
  try {
    localStorage.removeItem(chaveCredencial(id));
  } catch {
    // Sem armazenamento disponível: nada a remover.
  }
}

const paraBase64Url = (buffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const deBase64Url = (texto) => {
  const base64 = texto.replace(/-/g, "+").replace(/_/g, "/");
  return new Uint8Array(
    atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="))
      .split("")
      .map((caractere) => caractere.charCodeAt(0))
  );
};

export async function biometriaDisponivel() {
  try {
    if (!window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) return false;
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

/** Registra a biometria (ou o PIN do próprio aparelho) como desbloqueio. */
export async function registrarBiometria(user) {
  const credencial = await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "Conecta Saúde APAE", id: window.location.hostname },
      user: {
        id: new TextEncoder().encode(user.id),
        name: user.email || user.id,
        displayName: user.full_name || user.email || "Conta APAE",
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "preferred",
      },
      timeout: 60000,
      attestation: "none",
    },
  });
  if (!credencial) throw new Error("Não foi possível ativar a biometria neste aparelho.");
  localStorage.setItem(chaveCredencial(user.id), paraBase64Url(credencial.rawId));
  return true;
}

/** Pede a biometria/PIN do aparelho e devolve true quando o aparelho confirma. */
export async function verificarBiometria(user) {
  const salvo = credencialSalva(user.id);
  if (!salvo) throw new Error("A biometria não está ativada neste aparelho.");
  const assercao = await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: "public-key", id: deBase64Url(salvo) }],
      userVerification: "required",
      timeout: 60000,
    },
  });
  return Boolean(assercao);
}