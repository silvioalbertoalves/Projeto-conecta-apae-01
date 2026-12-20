// Gerador de PDF do servidor, sem DOM e sem dependência de navegador: escreve o
// arquivo PDF diretamente (texto A4, Helvetica). É usado nos documentos oficiais,
// cujo conteúdo assinado não pode depender de uma captura de tela do cliente.

const LARGURA = 595;
const ALTURA = 842;
const MARGEM = 56;
const LARGURA_UTIL = LARGURA - MARGEM * 2;

/** Só caracteres do conjunto WinAnsi cabem nas fontes base do PDF. */
function paraWinAnsi(texto) {
  let saida = "";
  for (const caractere of String(texto ?? "")) {
    saida += caractere.codePointAt(0) < 256 ? caractere : "?";
  }
  return saida.replace(/[\r\n\t]+/g, " ");
}

function escapar(texto) {
  return paraWinAnsi(texto)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function quebrar(texto, maximo) {
  const palavras = paraWinAnsi(texto).split(/\s+/).filter(Boolean);
  const linhas = [];
  let atual = "";
  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (tentativa.length > maximo && atual) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }
  if (atual) linhas.push(atual);
  return linhas.length ? linhas : [""];
}

/**
 * Monta o arquivo PDF a partir das páginas de comandos de texto.
 * Estrutura mínima válida: catálogo, árvore de páginas, páginas, conteúdos e fontes.
 */
function montarArquivo(paginas) {
  const objetos = [];
  const total = paginas.length;
  const fonteRegular = 3 + total * 2;
  const fonteNegrito = fonteRegular + 1;

  objetos[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objetos[2] = `<< /Type /Pages /Kids [${paginas
    .map((_, indice) => `${3 + indice * 2} 0 R`)
    .join(" ")}] /Count ${total} >>`;

  paginas.forEach((comandos, indice) => {
    const idPagina = 3 + indice * 2;
    const idConteudo = idPagina + 1;
    const fluxo = comandos.join("\n");
    objetos[idPagina] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] ` +
      `/Resources << /Font << /F1 ${fonteRegular} 0 R /F2 ${fonteNegrito} 0 R >> >> ` +
      `/Contents ${idConteudo} 0 R >>`;
    objetos[idConteudo] = `<< /Length ${fluxo.length} >>\nstream\n${fluxo}\nendstream`;
  });

  objetos[fonteRegular] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objetos[fonteNegrito] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";

  let pdf = "%PDF-1.4\n";
  const posicoes = [];
  for (let id = 1; id < objetos.length; id += 1) {
    posicoes[id] = pdf.length;
    pdf += `${id} 0 obj\n${objetos[id]}\nendobj\n`;
  }

  const inicioXref = pdf.length;
  pdf += `xref\n0 ${objetos.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objetos.length; id += 1) {
    pdf += `${String(posicoes[id]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objetos.length} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let indice = 0; indice < pdf.length; indice += 1) {
    bytes[indice] = pdf.charCodeAt(indice) & 0xff;
  }
  return bytes;
}

/**
 * Documento oficial em papel timbrado (texto).
 * `blocos` é uma lista de { tipo, texto }: titulo, cabecalho, rotulo, paragrafo,
 * linha, assinatura e rodape.
 */
export function gerarPdfOficial(blocos) {
  const paginas = [];
  let comandos = [];
  let y = ALTURA - MARGEM;

  const novaPagina = () => {
    paginas.push(comandos);
    comandos = [];
    y = ALTURA - MARGEM;
  };

  const garantirEspaco = (altura) => {
    if (y - altura < MARGEM) novaPagina();
  };

  const escrever = (texto, opcoes = {}) => {
    const tamanho = opcoes.tamanho ?? 11;
    const fonte = opcoes.negrito ? "/F2" : "/F1";
    const alinhamento = opcoes.alinhamento ?? "left";
    const espaco = opcoes.espaco ?? 4;
    const maximo = Math.max(20, Math.floor(LARGURA_UTIL / (tamanho * 0.5)));

    for (const linha of quebrar(texto, maximo)) {
      garantirEspaco(tamanho + espaco);
      let x = MARGEM;
      const larguraLinha = linha.length * tamanho * 0.5;
      if (alinhamento === "center") x = (LARGURA - larguraLinha) / 2;
      if (alinhamento === "right") x = LARGURA - MARGEM - larguraLinha;
      comandos.push(
        `BT ${fonte} ${tamanho} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${escapar(linha)}) Tj ET`
      );
      y -= tamanho + espaco;
    }
  };

  const riscar = (espaco = 10) => {
    garantirEspaco(espaco);
    comandos.push(
      `0.7 w 0.78 0.78 0.78 RG ${MARGEM} ${y.toFixed(1)} m ${LARGURA - MARGEM} ${y.toFixed(
        1
      )} l S`
    );
    y -= espaco;
  };

  const avancar = (altura) => {
    y -= altura;
  };

  for (const bloco of blocos) {
    switch (bloco.tipo) {
      case "titulo":
        avancar(10);
        escrever(bloco.texto, { tamanho: 14, negrito: true, alinhamento: "center", espaco: 6 });
        break;
      case "cabecalho":
        escrever(bloco.texto, { tamanho: 9, negrito: true, espaco: 2 });
        break;
      case "rotulo":
        escrever(`${bloco.rotulo}: ${bloco.valor}`, { tamanho: 10, espaco: 3 });
        break;
      case "paragrafo":
        escrever(bloco.texto, { tamanho: 11, espaco: 5 });
        break;
      case "linha":
        riscar();
        break;
      case "assinatura":
        avancar(26);
        comandos.push(
          `0.7 w 0.5 0.5 0.5 RG ${(LARGURA - 200) / 2} ${y.toFixed(
            1
          )} m ${(LARGURA + 200) / 2} ${y.toFixed(1)} l S`
        );
        avancar(6);
        escrever(bloco.nome, { tamanho: 10, negrito: true, alinhamento: "center", espaco: 2 });
        if (bloco.registro) {
          escrever(bloco.registro, { tamanho: 9, alinhamento: "center", espaco: 2 });
        }
        escrever(bloco.dataHora, { tamanho: 9, alinhamento: "center", espaco: 2 });
        break;
      case "rodape":
        escrever(bloco.texto, { tamanho: 8, espaco: 2 });
        break;
      default:
        escrever(bloco.texto ?? "", { tamanho: 10 });
    }
  }

  paginas.push(comandos);
  return montarArquivo(paginas.filter((pagina) => pagina.length));
}