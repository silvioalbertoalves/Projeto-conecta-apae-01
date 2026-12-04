// Ordem em que os tipos de data aparecem dentro de um mesmo dia.
const ORDEM_TIPO = { feriado: 0, institucional: 1, data_comemorativa: 2 };

// Datas sempre em ordem cronológica; no mesmo dia, feriado, depois data da APAE,
// depois data comemorativa.
export function ordenarEventos(eventos = []) {
  return [...eventos].sort(
    (a, b) =>
      String(a.data).localeCompare(String(b.data)) ||
      (ORDEM_TIPO[a.tipo] ?? 3) - (ORDEM_TIPO[b.tipo] ?? 3) ||
      String(a.titulo).localeCompare(String(b.titulo), "pt-BR")
  );
}