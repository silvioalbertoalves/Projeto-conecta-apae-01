import { queryOptions } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { itens } from "@/lib/format";

const listar = async (entidade, sort = "data") =>
  itens(await base44.entities[entidade].list({ sort, limit: 200 }));

export const agendamentosQuery = queryOptions({
  queryKey: ["agendamentos"],
  queryFn: () => listar("Agendamento"),
});

export const medicamentosQuery = queryOptions({
  queryKey: ["medicamentos"],
  queryFn: () => listar("Medicamento", "nome"),
});

export const documentosQuery = queryOptions({
  queryKey: ["documentos"],
  queryFn: () => listar("Documento", "-created_date"),
});

export const avisosQuery = queryOptions({
  queryKey: ["avisos"],
  queryFn: () => listar("Aviso", "-created_date"),
});

export const escalasQuery = queryOptions({
  queryKey: ["escalas"],
  queryFn: () => listar("Escala"),
});

export const justificativasQuery = queryOptions({
  queryKey: ["justificativas"],
  queryFn: () => listar("JustificativaFalta", "-data_falta"),
});

export const profissionaisQuery = queryOptions({
  queryKey: ["profissionais"],
  queryFn: () => listar("Profissional", "nome"),
});

export const eventosQuery = queryOptions({
  queryKey: ["eventos"],
  queryFn: async () =>
    itens(await base44.entities.EventoCalendario.list({ sort: "data", limit: 500 })),
});

export const ouvidoriaQuery = queryOptions({
  queryKey: ["ouvidoria"],
  queryFn: () => listar("Ouvidoria", "-created_date"),
});