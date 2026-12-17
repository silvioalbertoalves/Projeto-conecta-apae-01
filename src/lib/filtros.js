const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Filtra uma lista pelo nome (ignora acentos e maiúsculas) e por um dia exato,
 * aceitando mais de um campo de data por registro.
 */
export function filtrarPorNomeEData(lista, { nome, data, camposNome, camposData }) {
  const termo = normalizar(nome).trim();
  const dia = String(data ?? "").slice(0, 10);

  if (!termo && !dia) return lista;

  return lista.filter((item) => {
    if (termo && !camposNome.some((campo) => normalizar(item[campo]).includes(termo))) {
      return false;
    }
    if (dia && !camposData.some((campo) => String(item[campo] ?? "").slice(0, 10) === dia)) {
      return false;
    }
    return true;
  });
}