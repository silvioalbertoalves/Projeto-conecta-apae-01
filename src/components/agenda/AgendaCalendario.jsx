import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CalendarioSemana from "@/components/agenda/CalendarioSemana";
import { diaDaSemana, formatarData, hojeISO, semanaISO, somarDias } from "@/lib/format";
import { BOTAO_SUTIL } from "@/lib/ui";

const MODOS = [
  { valor: "semana", rotulo: "Semana" },
  { valor: "dia", rotulo: "Dia" },
];

// Calendário detalhado do profissional: visão semanal (padrão) e diária.
export default function AgendaCalendario({ agendamentos }) {
  const [modo, setModo] = useState("semana");
  const [offset, setOffset] = useState(0);
  const [dia, setDia] = useState(hojeISO());

  const semana = semanaISO(offset);
  const doDia = agendamentos
    .filter((item) => item.data === dia && item.status !== "cancelado")
    .sort((a, b) => (a.hora_inicio ?? "").localeCompare(b.hora_inicio ?? ""));

  const voltar = () =>
    modo === "semana" ? setOffset((valor) => valor - 1) : setDia(somarDias(dia, -1));
  const avancar = () =>
    modo === "semana" ? setOffset((valor) => valor + 1) : setDia(somarDias(dia, 1));

  return (
    <section className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button type="button" onClick={voltar} className={BOTAO_SUTIL} aria-label="Período anterior">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="px-1 text-sm font-semibold text-foreground">
            {modo === "semana"
              ? `${formatarData(semana.inicio)} a ${formatarData(semana.fim)}`
              : `${diaDaSemana(dia)}, ${formatarData(dia)}`}
          </p>
          <button type="button" onClick={avancar} className={BOTAO_SUTIL} aria-label="Próximo período">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex gap-1 rounded-xl bg-muted p-1">
          {MODOS.map((opcao) => (
            <button
              key={opcao.valor}
              type="button"
              onClick={() => setModo(opcao.valor)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                modo === opcao.valor
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opcao.rotulo}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {modo === "semana" ? (
          <CalendarioSemana inicio={semana.inicio} agendamentos={agendamentos} />
        ) : doDia.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Nenhum atendimento neste dia.
          </p>
        ) : (
          <ul className="space-y-2">
            {doDia.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-border px-3 py-2.5"
              >
                <span className="w-14 shrink-0 font-heading text-sm font-bold text-primary">
                  {item.hora_inicio}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.paciente_nome}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[item.terapia, item.local].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}