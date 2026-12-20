// Logs estruturados do servidor: uma linha JSON por evento, para acompanhar
// envios de e-mail e falhas de rotina sem depender de texto livre.

/** Registra um evento. Nunca recebe senha, token ou conteúdo de documento. */
export function registrarLog(evento, dados = {}) {
  try {
    console.log(JSON.stringify({ evento, quando: new Date().toISOString(), ...dados }));
  } catch {
    console.log(evento);
  }
}

/** Esconde a parte pessoal do endereço; o domínio fica para diagnóstico. */
export function mascararEmail(email) {
  const texto = String(email ?? "");
  const [usuario, dominio] = texto.split("@");
  if (!dominio) return "sem-email";
  return `${usuario.slice(0, 2)}***@${dominio}`;
}