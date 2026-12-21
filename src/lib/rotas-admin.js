// Guarda única das rotas internas (/api/auditoria, /api/lembretes e
// /api/relatorios): quem não é da direção recebe 403 com a mensagem da própria
// rota. Fica aqui, e não repetida em cada arquivo, para que o teste de acesso
// execute exatamente a mesma decisão que roda em produção.
export function exigirAdmin(usuario, mensagem) {
  if (usuario?.role === "admin") return null;
  return Response.json({ error: mensagem }, { status: 403 });
}