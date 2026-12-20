// Acesso ao sessionStorage sem quebrar a tela. Navegador com armazenamento
// bloqueado (modo privado, política da instituição) devolve null/false e o motivo
// fica registrado uma única vez, em vez de falhar em silêncio.

let avisado = false;

function avisarFalha(erro) {
  if (avisado) return;
  avisado = true;
  try {
    console.warn(
      JSON.stringify({
        evento: "armazenamento_indisponivel",
        mensagem: erro?.message ?? String(erro),
      })
    );
  } catch {
    console.warn("armazenamento_indisponivel");
  }
}

export function lerSessao(chave) {
  try {
    return sessionStorage.getItem(chave);
  } catch (erro) {
    avisarFalha(erro);
    return null;
  }
}

export function gravarSessao(chave, valor) {
  try {
    sessionStorage.setItem(chave, valor);
    return true;
  } catch (erro) {
    avisarFalha(erro);
    return false;
  }
}

export function removerSessao(chave) {
  try {
    sessionStorage.removeItem(chave);
    return true;
  } catch (erro) {
    avisarFalha(erro);
    return false;
  }
}