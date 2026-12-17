import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

/**
 * Gera um PDF a partir do papel timbrado já desenhado na tela.
 * O PDF sai sempre claro, mesmo com o app no modo escuro.
 */
export async function baixarElementoComoPdf(elemento, nomeArquivo) {
  const canvas = await html2canvas(elemento, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
    onclone: (documento) => {
      documento.documentElement.classList.remove("dark");
      documento.documentElement.classList.add("light");
    },
  });

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const larguraPagina = pdf.internal.pageSize.getWidth();
  const alturaPagina = pdf.internal.pageSize.getHeight();
  const margem = 10;
  const largura = larguraPagina - margem * 2;
  const altura = (canvas.height * largura) / canvas.width;
  const alturaUtil = alturaPagina - margem * 2;
  const imagem = canvas.toDataURL("image/jpeg", 0.95);

  let posicao = margem;
  let restante = altura;
  pdf.addImage(imagem, "JPEG", margem, posicao, largura, altura);
  restante -= alturaUtil;
  while (restante > 0) {
    posicao -= alturaUtil;
    pdf.addPage();
    pdf.addImage(imagem, "JPEG", margem, posicao, largura, altura);
    restante -= alturaUtil;
  }

  pdf.save(nomeArquivo);
}