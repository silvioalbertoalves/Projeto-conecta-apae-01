import { useState } from "react";
import { jsPDF } from "jspdf";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { MESES, itens } from "@/lib/format";
import { BOTAO_SECUNDARIO, CAMPO } from "@/lib/ui";

function mesAtual() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
}

export default function RelatorioMensalPdf() {
  const [mes, setMes] = useState(mesAtual);
  const [gerando, setGerando] = useState(false);

  const gerar = async () => {
    setGerando(true);
    try {
      const [ano, numeroMes] = mes.split("-").map(Number);
      const inicio = `${mes}-01`;
      const ultimoDia = new Date(ano, numeroMes, 0).getDate();
      const fim = `${mes}-${String(ultimoDia).padStart(2, "0")}`;

      const [agendamentos, faltas] = await Promise.all([
        base44.entities.Agendamento.filter(
          { data: { $gte: inicio, $lte: fim }, status: "realizado" },
          { sort: "data", limit: 500 }
        ),
        base44.entities.JustificativaFalta.filter(
          { data_falta: { $gte: inicio, $lte: fim } },
          { sort: "data_falta", limit: 500 }
        ),
      ]);

      const mapa = new Map();
      const linha = (nome) => {
        const chave = nome || "Sem profissional";
        if (!mapa.has(chave)) mapa.set(chave, { nome: chave, atendimentos: 0, faltas: 0 });
        return mapa.get(chave);
      };
      itens(agendamentos).forEach((item) => {
        linha(item.profissional_nome).atendimentos += 1;
      });
      itens(faltas).forEach((item) => {
        linha(item.profissional_nome).faltas += 1;
      });

      const linhas = [...mapa.values()].sort((a, b) => b.atendimentos - a.atendimentos);
      const totalAtendimentos = linhas.reduce((soma, item) => soma + item.atendimentos, 0);
      const totalFaltas = linhas.reduce((soma, item) => soma + item.faltas, 0);

      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const largura = doc.internal.pageSize.getWidth();
      const margem = 15;
      const colunaAtendimentos = largura - margem - 25;
      let y = 22;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("APAE Oeiras", margem, y);
      y += 7;
      doc.setFontSize(12);
      doc.text("Relatório mensal de atendimentos e faltas", margem, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(90);
      doc.text(`Período: ${MESES[numeroMes - 1]} de ${ano}`, margem, y);
      y += 6;
      doc.text(
        `Atendimentos realizados: ${totalAtendimentos}   ·   Faltas registradas: ${totalFaltas}`,
        margem,
        y
      );
      doc.setTextColor(0);
      y += 10;

      doc.setFont("helvetica", "bold");
      doc.text("Profissional", margem, y);
      doc.text("Atendimentos", colunaAtendimentos, y, { align: "right" });
      doc.text("Faltas", largura - margem, y, { align: "right" });
      y += 3;
      doc.line(margem, y, largura - margem, y);
      y += 6;

      doc.setFont("helvetica", "normal");
      if (linhas.length === 0) {
        doc.text("Nenhum atendimento ou falta registrada no período.", margem, y);
        y += 8;
      }
      linhas.forEach((item) => {
        if (y > 270) {
          doc.addPage();
          y = 22;
        }
        doc.text(String(item.nome).slice(0, 60), margem, y);
        doc.text(String(item.atendimentos), colunaAtendimentos, y, { align: "right" });
        doc.text(String(item.faltas), largura - margem, y, { align: "right" });
        y += 6;
      });

      if (linhas.length) {
        y += 1;
        doc.line(margem, y, largura - margem, y);
        y += 6;
        doc.setFont("helvetica", "bold");
        doc.text("Total", margem, y);
        doc.text(String(totalAtendimentos), colunaAtendimentos, y, { align: "right" });
        doc.text(String(totalFaltas), largura - margem, y, { align: "right" });
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text(
        `Gerado em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} · Conecta APAE Oeiras`,
        margem,
        285
      );

      doc.save(`relatorio-apae-${mes}.pdf`);
      toast.success("Relatório em PDF gerado.");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível gerar o relatório.");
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