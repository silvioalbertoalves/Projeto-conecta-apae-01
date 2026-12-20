// Leitura completa de uma consulta, página por página. As rotinas automáticas
// (relatórios e auditoria) não podem perder registros só porque passaram de uma
// página: aqui a paginação segue até o fim, com um teto de segurança.

const TAMANHO_PAGINA = 100;
const TETO = 2000;

/**
 * Devolve todos os registros que casam com a consulta.
 * `entidade` é a entidade do SDK (ex.: servico.entities.Agendamento).
 */
export async function buscarTodos(entidade, consulta = {}, opcoes = {}) {
  const limite = opcoes.limite ?? TAMANHO_PAGINA;
  const teto = opcoes.teto ?? TETO;
  const ordenacao = opcoes.sort ? { sort: opcoes.sort } : {};

  const todos = [];
  let cursor;
  for (;;) {
    const pagina = await entidade.filter(consulta, {
      limit: limite,
      ...ordenacao,
      ...(cursor ? { cursor } : {}),
    });
    if (Array.isArray(pagina)) {
      todos.push(...pagina);
      break;
    }
    todos.push(...(pagina?.items ?? []));
    if (!pagina?.next_cursor || !pagina?.has_more || todos.length >= teto) break;
    cursor = pagina.next_cursor;
  }
  return todos;
}