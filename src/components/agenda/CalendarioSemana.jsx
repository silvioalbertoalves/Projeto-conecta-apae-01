import { diaDaSemana, formatarDataCurta, hojeISO, somarDias } from "@/lib/format";

// Grade da semana (segunda a domingo) com os atendimentos de cada dia.
export default function CalendarioSemana({ inicio, agendamentos }) {
  const hoje = hojeISO();
  const dias = Array.from({ length: 7 }, (_, indice) => somarDias(inicio, indice));

  return (
    <div className="grid grid-cols-7 gap-2 overflow-x-auto pb-1">
      {dias.map((dia) => {
        const doDia = agendamentos
          .filter((item) => item.data === dia && item.status !== "cancelado")
          .sort((a, b) => (a.hora_inicio ?? "").localeCompare(b.hora_inicio ?? ""));
        const { dia: numero } = formatarDataCurta(dia);

        return (
          <div
            key={dia}
            className={`min-w-[88px] rounded-xl border p-2 ${
              dia === hoje ? "border-primary bg-secondary/60" : "border-border bg-background"
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {diaDaSemana(dia).slice(0, 3)}
            </p>
            <p className="font-heading text-sm font-bold text-foreground">{numero}</p>
            <div className="mt-2 space-y-1.5">
              {doDia.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">—</p>
              ) : (
                doDia.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg bg-card px-1.5 py-1 text-[11px] leading-tight ring-1 ring-border"
                  >
                    <span className="block font-semibold text-primary">{item.hora_inicio}</span>
                    <span className="block truncate text-foreground">{item.paciente_nome}</span>
                    <span className="block truncate text-muted-foreground">{item.terapia}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}