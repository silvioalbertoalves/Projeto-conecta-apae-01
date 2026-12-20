import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";
import { exportarRelatorioMensal } from "@/lib/relatorios-fns";
import { baixarPdf } from "@/lib/pdf-baixar";
import { BOTAO_SECUNDARIO, CAMPO } from "@/lib/ui";

function mesAtual() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
}

// O relatório é montado no servidor: o navegador só escolhe o mês e baixa o arquivo.
export default function RelatorioMensalPdf() {
  const [mes, setMes] = useState(mesAtual);
  const [gerando, setGerando] = useState(false);
  const gerarPdf = useServerFn(exportarRelatorioMensal);

  const gerar = async () => {
    setGerando(true);
    try {
      const resultado = await gerarPdf({ data: { mes } });
      baixarPdf(resultado.nome, resultado.base64);
      toast.success("Relatório em PDF gerado.");
    } catch {
      toast.error("Não foi possível gerar o relatório.");
    } finally {
      setGerando(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        type="month"
        value={mes}
        onChange={(event) => setMes(event.target.value)}
        aria-label="Mês do relatório"
        className={`${CAMPO} max-w-[170px]`}
      />
      <button type="button" onClick={gerar} disabled={gerando} className={BOTAO_SECUNDARIO}>
        {gerando ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4" aria-hidden="true" />
        )}
        Exportar PDF
      </button>
    </div>
  );
}