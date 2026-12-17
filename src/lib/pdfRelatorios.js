import { jsPDF } from "jspdf";

const LARGURA_PAGINA = 210;
const ALTURA_PAGINA = 297;
const MARGEM = 18;
const LIMITE = ALTURA_PAGINA - 20;
const AZUL = [1, 74, 153];
const AMARELO = [255, 205, 0];
const ESCURO = [17, 37, 59];
const CINZA = [92, 110, 132];

const STATUS_ROTULO = {
  solicitado: "Solicitado",
  em_analise: "Em análise",
  assinado: "Assinado",
  recusado: "Recusado",
  recebido: "Recebido",
  respondido: "Respondido",
};

export const TIPO_ROTULO = {
  reclamacao: "Reclamação",
  elogio: "Elogio",
  sugestao: "Sugestão",
  duvida: "Dúvida",
};

const dataBr = (valor) => {
  const iso = String(valor ?? "").slice(0, 10);
  const partes = iso.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : "—";
};

const agoraBr = () =>
  new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

const hojeIso = () => new Date().toISOString().slice(0, 10);

/** Cabeçalho timbrado comum aos relatórios da direção. */
function abrirPdf(subtitulo) {
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  pdf.setFillColor(...AZUL);
  pdf.rect(0, 0, LARGURA_PAGINA, 24, "F");
  pdf.setFillColor(...AMARELO);
  pdf.rect(0, 24, LARGURA_PAGINA, 2, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.text("APAE Oeiras · Conecta Saúde", MARGEM, 12);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.text(subtitulo, MARGEM, 19);
  return pdf;
}

/** Escreve um texto com quebra automática de linha e devolve a próxima altura. */
function escrever(pdf, texto, y, { tamanho = 10, estilo = "normal", cor = ESCURO, espaco = 2 } = {}) {
  pdf.setFont("helvetica", estilo);
  pdf.setFontSize(tamanho);
  pdf.setTextColor(...cor);
  const linhas = pdf.splitTextToSize(String(texto ?? ""), LARGURA_PAGINA - MARGEM * 2);
  let atual = y;
  for (const linha of linhas) {
    if (atual > LIMITE) {
      pdf.addPage();
      atual = MARGEM + 6;
    }
    pdf.text(linha, MARGEM, atual);
    atual += tamanho * 0.45 + 1;
  }
  return atual + espaco;
}

function garantirEspaco(pdf, y, altura) {
  if (y + altura <= LIMITE) return y;
  pdf.addPage();
  return MARGEM + 6;
}

/** Todos os atestados e declarações emitidos, em um único PDF. */
export function exportarDocumentosPdf(documentos) {
  const pdf = abrirPdf(
    `Documentos emitidos · ${documentos.length} registro(s) · gerado em ${agoraBr()}`
  );
  let y = MARGEM + 12;
  y = escrever(pdf, "Atestados e declarações emitidos", y, { tamanho: 15, estilo: "bold" });
  y = escrever(
    pdf,
    "Conferência dos documentos emitidos pelos profissionais no portal, em papel timbrado.",
    y,
    { tamanho: 9, cor: CINZA, espaco: 5 }
  );

  documentos.forEach((documento, indice) => {
    y = garantirEspaco(pdf, y, 40);
    pdf.setDrawColor(222, 229, 237);
    pdf.line(MARGEM, y - 3, LARGURA_PAGINA - MARGEM, y - 3);
    y = escrever(
      pdf,
      `${indice + 1}. ${documento.tipo === "atestado" ? "Atestado" : "Declaração"} · ${
        documento.paciente_nome || "Paciente"
      }`,
      y,
      { tamanho: 11.5, estilo: "bold", espaco: 1.5 }
    );
    y = escrever(pdf, `Profissional: ${documento.profissional_nome || "—"}`, y, {
      tamanho: 9.5,
      espaco: 1,
    });
    y = escrever(
      pdf,
      `Registro: ${documento.assinatura_registro || "—"} · Situação: ${
        STATUS_ROTULO[documento.status] ?? documento.status
      } · Emitido em: ${dataBr(documento.assinatura_data || documento.created_date)}`,
      y,
      { tamanho: 9.5, espaco: 1 }
    );
    if (documento.finalidade) {
      y = escrever(pdf, `Finalidade: ${documento.finalidade}`, y, { tamanho: 9.5, espaco: 1 });
    }
    if (documento.terapias) {
      y = escrever(pdf, `Terapias: ${documento.terapias}`, y, { tamanho: 9.5, espaco: 1 });
    }
    if (documento.conteudo) {
      y = escrever(pdf, documento.conteudo, y, { tamanho: 9.5, espaco: 1.5 });
    }
    y = escrever(pdf, `Assinatura: ${documento.assinatura_nome || "não assinada"}`, y, {
      tamanho: 9.5,
      cor: CINZA,
      espaco: 5,
    });
  });

  pdf.save(`documentos-emitidos-${hojeIso()}.pdf`);
}

/** Relatório das queixas registradas pelos profissionais, restrito à direção. */
export function exportarQueixasPdf(queixas, principais = []) {
  const pdf = abrirPdf(
    `Ouvidoria · queixas dos profissionais · ${queixas.length} registro(s) · ${agoraBr()}`
  );
  let y = MARGEM + 12;
  y = escrever(pdf, "Principais queixas dos profissionais", y, {
    tamanho: 15,
    estilo: "bold",
  });
  y = escrever(pdf, "Relatório de uso exclusivo da direção da APAE.", y, {
    tamanho: 9,
    cor: CINZA,
    espaco: 4,
  });

  if (principais.length === 0) {
    y = escrever(pdf, "Nenhuma queixa de profissional registrada até o momento.", y, {
      tamanho: 9.5,
      cor: CINZA,
      espaco: 4,
    });
  } else {
    principais.forEach((item, indice) => {
      y = escrever(
        pdf,
        `${indice + 1}. ${item.assunto} — ${item.total} registro(s) · ${
          TIPO_ROTULO[item.tipo] ?? item.tipo
        }`,
        y,
        { tamanho: 10, espaco: 1 }
      );
    });
    y += 3;
  }

  y = garantirEspaco(pdf, y, 30);
  y = escrever(pdf, "Queixas registradas", y, { tamanho: 12, estilo: "bold", espaco: 3 });

  queixas.forEach((item, indice) => {
    y = garantirEspaco(pdf, y, 36);
    pdf.setDrawColor(222, 229, 237);
    pdf.line(MARGEM, y - 3, LARGURA_PAGINA - MARGEM, y - 3);
    y = escrever(
      pdf,
      `${indice + 1}. ${TIPO_ROTULO[item.tipo] ?? item.tipo} · ${item.assunto || "Sem assunto"}`,
      y,
      { tamanho: 11, estilo: "bold", espaco: 1 }
    );
    y = escrever(
      pdf,
      `${item.autor_nome || "Profissional"}${item.autor_email ? ` · ${item.autor_email}` : ""} · ${dataBr(
        item.created_date
      )} · ${STATUS_ROTULO[item.status] ?? item.status}`,
      y,
      { tamanho: 9, cor: CINZA, espaco: 1 }
    );
    y = escrever(pdf, item.mensagem || "—", y, { tamanho: 9.5, espaco: 1.5 });
    if (item.resposta) {
      y = escrever(pdf, `Resposta da direção: ${item.resposta}`, y, {
        tamanho: 9.5,
        cor: CINZA,
        espaco: 4,
      });
    } else {
      y += 3;
    }
  });

  pdf.save(`queixas-profissionais-${hojeIso()}.pdf`);
}