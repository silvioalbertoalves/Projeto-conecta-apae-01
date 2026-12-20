import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { gerarPdfOficial } from "@/lib/pdf-servidor.server";
import { buscarTodos } from "@/lib/consultas.server";
import { filtrarPorNomeEData } from "@/lib/filtros";
import { TIPO_ROTULO, STATUS_ROTULO } from "@/lib/rotulos";
import { MESES } from "@/lib/format";
import { registrarLog } from "@/lib/logs.server";

// Os relatórios da direção saem em PDF montado no servidor: o navegador nunca
// recebe a lista de pacientes para desenhar o arquivo, só o PDF pronto.

const FUSO = "America/Sao_Paulo";
const TETO = 2000;

const CABECALHO = [
  { tipo: "cabecalho", texto: "ASSOCIAÇÃO DE PAIS E AMIGOS DOS EXCEPCIONAIS - APAE" },
  { tipo: "cabecalho", texto: "CENTRO ESPECIALIZADO EM REABILITAÇÃO FÍSICA E INTELECTUAL" },
  { tipo: "cabecalho", texto: "ALINA NUNES" },
  { tipo: "linha" },
];

function emBase64(bytes) {
  let binario = "";
  bytes.forEach((byte) => {
    binario += String.fromCharCode(byte);
  });
  return btoa(binario);
}

const dataBr = (valor) => {
  const iso = String(valor ?? "").slice(0, 10);
  const partes = iso.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : "—";
};

const agoraBr = () => new Date().toLocaleString("pt-BR", { timeZone: FUSO });
const hojeIso = () => new Date().toLocaleDateString("en-CA", { timeZone: FUSO });

/** Só a direção gera relatórios com dados de pacientes. */
function exigirDirecao(context) {
  if (context.user.role !== "admin") {
    throw Object.assign(new Error("Somente a direção gera este relatório."), { status: 403 });
  }
}

function montar(blocos, nome, total, contexto, usuario) {
  registrarLog(contexto, { usuario: usuario.id, total });
  return { nome, base64: emBase64(gerarPdfOficial(blocos)), total };
}

/** Todos os atestados e declarações emitidos, com os mesmos filtros da tela. */
export const exportarDocumentosEmitidos = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      nome: z.string().max(120).optional(),
      data: z.string().max(20).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    exigirDirecao(context);
    const servico = context.getBase44().asServiceRole;

    const todos = await buscarTodos(servico.entities.Documento, {}, { teto: TETO });
    const documentos = filtrarPorNomeEData(todos, {
      nome: data.nome,
      data: data.data,
      camposNome: ["paciente_nome", "profissional_nome"],
      camposData: ["assinatura_data", "created_date"],
    });
    if (!documentos.length) return { vazio: true };

    const blocos = [
      ...CABECALHO,
      { tipo: "titulo", texto: "ATESTADOS E DECLARAÇÕES EMITIDOS" },
      {
        tipo: "rodape",
        texto: `${documentos.length} registro(s) · gerado em ${agoraBr()}`,
      },
      { tipo: "linha" },
    ];

    documentos.forEach((documento, indice) => {
      blocos.push({
        tipo: "rotulo",
        rotulo: `${indice + 1}. ${documento.tipo === "atestado" ? "Atestado" : "Declaração"}`,
        valor: documento.paciente_nome || "Paciente",
      });
      blocos.push({
        tipo: "rotulo",
        rotulo: "Profissional",
        valor: documento.profissional_nome || "—",
      });
      blocos.push({
        tipo: "rotulo",
        rotulo: "Registro",
        valor: documento.assinatura_registro || "—",
      });
      blocos.push({
        tipo: "rotulo",
        rotulo: "Situação",
        valor: STATUS_ROTULO[documento.status] ?? documento.status,
      });
      blocos.push({
        tipo: "rotulo",
        rotulo: "Emitido em",
        valor: dataBr(documento.assinatura_data || documento.created_date),
      });
      if (documento.finalidade) {
        blocos.push({ tipo: "rotulo", rotulo: "Finalidade", valor: documento.finalidade });
      }
      if (documento.terapias) {
        blocos.push({ tipo: "rotulo", rotulo: "Terapias", valor: documento.terapias });
      }
      if (documento.conteudo) {
        blocos.push({ tipo: "paragrafo", texto: documento.conteudo });
      }
      blocos.push({
        tipo: "rodape",
        texto: `Assinatura: ${documento.assinatura_nome || "não assinada"}`,
      });
      blocos.push({ tipo: "linha" });
    });

    return montar(
      blocos,
      `documentos-emitidos-${hojeIso()}.pdf`,
      documentos.length,
      "pdf_documentos_emitidos",
      context.user
    );
  });

/** Queixas enviadas pelos profissionais, com os assuntos mais frequentes. */
export const exportarQueixasProfissionais = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    exigirDirecao(context);
    const servico = context.getBase44().asServiceRole;

    const queixas = await buscarTodos(
      servico.entities.Ouvidoria,
      { autor_perfil: "profissional" },
      { teto: TETO }
    );
    if (!queixas.length) return { vazio: true };

    const mapa = new Map();
    queixas.forEach((item) => {
      const chave = (item.assunto || "Sem assunto").trim();
      const atual = mapa.get(chave) ?? { assunto: chave, tipo: item.tipo, total: 0 };
      atual.total += 1;
      mapa.set(chave, atual);
    });
    const principais = Array.from(mapa.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    const blocos = [
      ...CABECALHO,
      { tipo: "titulo", texto: "PRINCIPAIS QUEIXAS DOS PROFISSIONAIS" },
      {
        tipo: "rodape",
        texto: `${queixas.length} queixa(s) · gerado em ${agoraBr()} · uso exclusivo da direção`,
      },
      { tipo: "linha" },
    ];

    principais.forEach((item, indice) => {
      blocos.push({
        tipo: "paragrafo",
        texto: `${indice + 1}. ${item.assunto} — ${item.total} registro(s) · ${
          TIPO_ROTULO[item.tipo] ?? item.tipo
        }`,
      });
    });
    blocos.push({ tipo: "linha" });

    queixas.forEach((item, indice) => {
      blocos.push({
        tipo: "rotulo",
        rotulo: `${indice + 1}. ${TIPO_ROTULO[item.tipo] ?? item.tipo}`,
        valor: item.assunto || "Sem assunto",
      });
      blocos.push({
        tipo: "rodape",
        texto: `${item.autor_nome || "Profissional"} · ${dataBr(item.created_date)} · ${
          STATUS_ROTULO[item.status] ?? item.status
        }`,
      });
      blocos.push({ tipo: "paragrafo", texto: item.mensagem || "—" });
      if (item.resposta) {
        blocos.push({ tipo: "paragrafo", texto: `Resposta da direção: ${item.resposta}` });
      }
      blocos.push({ tipo: "linha" });
    });

    return montar(
      blocos,
      `queixas-profissionais-${hojeIso()}.pdf`,
      queixas.length,
      "pdf_queixas_profissionais",
      context.user
    );
  });

/** Relatório mensal de atendimentos realizados e faltas, por profissional. */
export const exportarRelatorioMensal = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ mes: z.string().regex(/^\d{4}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    exigirDirecao(context);
    const servico = context.getBase44().asServiceRole;

    const [ano, numeroMes] = data.mes.split("-").map(Number);
    const inicio = `${data.mes}-01`;
    const ultimoDia = new Date(Date.UTC(ano, numeroMes, 0)).getUTCDate();
    const fim = `${data.mes}-${String(ultimoDia).padStart(2, "0")}`;

    const [agendamentos, faltas] = await Promise.all([
      buscarTodos(
        servico.entities.Agendamento,
        { data: { $gte: inicio, $lte: fim }, status: "realizado" },
        { teto: TETO }
      ),
      buscarTodos(
        servico.entities.JustificativaFalta,
        { data_falta: { $gte: inicio, $lte: fim } },
        { teto: TETO }
      ),
    ]);

    const mapa = new Map();
    const linha = (nome) => {
      const chave = nome || "Sem profissional";
      if (!mapa.has(chave)) mapa.set(chave, { nome: chave, atendimentos: 0, faltas: 0 });
      return mapa.get(chave);
    };
    agendamentos.forEach((item) => {
      linha(item.profissional_nome).atendimentos += 1;
    });
    faltas.forEach((item) => {
      linha(item.profissional_nome).faltas += 1;
    });

    const linhas = [...mapa.values()].sort((a, b) => b.atendimentos - a.atendimentos);
    const totalAtendimentos = linhas.reduce((soma, item) => soma + item.atendimentos, 0);
    const totalFaltas = linhas.reduce((soma, item) => soma + item.faltas, 0);

    const blocos = [
      ...CABECALHO,
      { tipo: "titulo", texto: "RELATÓRIO MENSAL DE ATENDIMENTOS E FALTAS" },
      { tipo: "rotulo", rotulo: "Período", valor: `${MESES[numeroMes - 1]} de ${ano}` },
      { tipo: "rotulo", rotulo: "Atendimentos realizados", valor: String(totalAtendimentos) },
      { tipo: "rotulo", rotulo: "Faltas registradas", valor: String(totalFaltas) },
      { tipo: "rodape", texto: `Gerado em ${agoraBr()} · Conecta APAE Oeiras` },
      { tipo: "linha" },
    ];

    if (!linhas.length) {
      blocos.push({ tipo: "paragrafo", texto: "Nenhum atendimento ou falta no período." });
    } else {
      linhas.forEach((item) => {
        blocos.push({
          tipo: "paragrafo",
          texto: `${item.nome} — ${item.atendimentos} atendimento(s) · ${item.faltas} falta(s)`,
        });
      });
      blocos.push({ tipo: "linha" });
      blocos.push({
        tipo: "paragrafo",
        texto: `Total: ${totalAtendimentos} atendimento(s) · ${totalFaltas} falta(s)`,
      });
    }

    return montar(
      blocos,
      `relatorio-apae-${data.mes}.pdf`,
      linhas.length,
      "pdf_relatorio_mensal",
      context.user
    );
  });