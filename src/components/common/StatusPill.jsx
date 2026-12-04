import { cn } from "@/lib/utils";

const ESTILOS = {
  solicitado: "bg-amber-50 text-amber-700 ring-amber-200",
  em_analise: "bg-sky-50 text-sky-700 ring-sky-200",
  confirmado: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  realizado: "bg-slate-100 text-slate-700 ring-slate-200",
  cancelado: "bg-slate-100 text-slate-500 ring-slate-200",
  recusado: "bg-red-50 text-red-700 ring-red-200",
  assinado: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  recebido: "bg-amber-50 text-amber-700 ring-amber-200",
  respondido: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pendente: "bg-amber-50 text-amber-700 ring-amber-200",
  aprovada: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  recusada: "bg-red-50 text-red-700 ring-red-200",
  previsto: "bg-slate-100 text-slate-600 ring-slate-200",
  cumprido: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  falta: "bg-red-50 text-red-700 ring-red-200",
  justificado: "bg-amber-50 text-amber-700 ring-amber-200",
};

const ROTULOS = {
  solicitado: "Solicitado",
  em_analise: "Em análise",
  confirmado: "Confirmado",
  realizado: "Realizado",
  cancelado: "Cancelado",
  recusado: "Recusado",
  assinado: "Assinado",
  recebido: "Recebido",
  respondido: "Respondido",
  pendente: "Pendente",
  aprovada: "Aprovada",
  recusada: "Recusada",
  previsto: "Previsto",
  cumprido: "Cumprido",
  falta: "Falta",
  justificado: "Justificado",
};

export default function StatusPill({ status, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
        ESTILOS[status] ?? "bg-muted text-muted-foreground ring-border",
        className
      )}
    >
      {ROTULOS[status] ?? status}
    </span>
  );
}