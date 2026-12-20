// Entrega ao navegador um PDF que já veio pronto do servidor. O arquivo é
// montado no servidor; aqui só acontece o download, sem captura de tela.
export function baixarPdf(nome, base64) {
  const bytes = Uint8Array.from(atob(base64), (caractere) => caractere.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}