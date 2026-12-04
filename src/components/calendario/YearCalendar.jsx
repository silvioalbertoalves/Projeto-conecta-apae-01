import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { MESES, formatarDataLonga, hojeISO } from "@/lib/format";
import { ordenarEventos } from "@/lib/calendario";

const DIAS = ["D", "S", "T", "Q", "Q", "S", "S"];

function iso(ano, mes, dia) {
  return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function diasNoMes(ano, mes) {
  return new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
}

function primeiroDia(ano, mes) {
  return new Date(Date.UTC(ano, mes, 1)).getUTCDay();
}

export default function YearCalendar({ ano, eventos = [], agendamentos = [] }) {
  const [selecionado, setSelecionado] = useState(hojeISO);

  const eventosPorData = useMemo(() => {
    const mapa = {};
    eventos.forEach((evento) => {
      mapa[evento.data] = [...(mapa[evento.data] ?? []), evento];
    });
    return mapa;
  }, [eventos]);

  const agendamentosPorData = useMemo(() => {
    const mapa = {};
    agendamentos.forEach((item) => {
      if (!["solicitado", "confirmado"].includes(item.status)) return;
      mapa[item.data] = [...(mapa[item.data] ?? []), item];
    });
    return mapa;
  }, [agendamentos]);

  const detalhes = {
    eventos: ordenarEventos(eventosPorData[selecionado] ?? []),
    agendamentos: [...(agendamentosPorData[selecionado] ?? [])].sort((a, b) =>
      String(a.hora_inicio ?? "").localeCompare(String(b.hora_inicio ?? ""))
    ),
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {MESES.map((nomeMes, indiceMes) => {
          const total = diasNoMes(ano, indiceMes);
          const inicio = primeiroDia(ano, indiceMes);
          return (
            <section key={nomeMes} className="rounded-2xl border border-border bg-card p-4 card-shadow">
              <h3 className="font-heading text-sm font-bold capitalize text-foreground">
                {nomeMes} <span className="font-medium text-muted-foreground">{ano}</span>
              </h3>
              <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
                {DIAS.map((dia, i) => (
                  <span key={`${dia}-${i}`} className="text-xs font-bold uppercase text-muted-foreground">
                    {dia}
                  </span>
                ))}
                {Array.from({ length: inicio }).map((_, i) => (
                  <span key={`vazio-${i}`} />
                ))}
                {Array.from({ length: total }).map((_, i) => {
                  const dia = i + 1;
                  const data = iso(ano, indiceMes, dia);
                  const feriado = (eventosPorData[data] ?? []).some((e) => e.tipo === "feriado");
                  const comemorativa = (eventosPorData[data] ?? []).some(
                    (e) => e.tipo === "data_comemorativa"
                  );
                  const institucional = (eventosPorData[data] ?? []).some(
                    (e) => e.tipo === "institucional"
                  );
                  const consulta = (agendamentosPorData[data] ?? []).length > 0;
                  const ativo = data === selecionado;
                  const hoje = data === hojeISO();

                  return (
                    <button
                      key={data}
                      type="button"
                      onClick={() => setSelecionado(data)}
                      className={cn(
                        "relative grid h-11 w-full place-items-center rounded-lg text-xs font-semibold transition-colors sm:mx-auto sm:h-8 sm:w-8",
                        ativo
                          ? "bg-primary text-primary-foreground"
                          : feriado
                            ? "bg-destructive/10 text-destructive hover:bg-destructive/15"
                            : "text-foreground hover:bg-muted",
                        hoje && !ativo && "ring-1 ring-accent"
                      )}
                      aria-label={`${dia} de ${nomeMes}`}
                    >
                      {dia}
                      <span className="absolute -bottom-0.5 flex gap-0.5">
                        {comemorativa && <span className="h-1 w-1 rounded-full bg-purple-500" />}
                        {institucional && <span className="h-1 w-1 rounded-full bg-primary" />}
                        {consulta && <span className="h-1 w-1 rounded-full bg-accent" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-destructive" /> Feriado ou ponto facultativo (número em vermelho)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-primary" /> Data da APAE (ponto azul)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-purple-500" /> Data comemorativa (ponto roxo)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent" /> Consulta agendada (ponto amarelo)
        </span>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
        <h3 className="font-heading text-base font-bold capitalize text-foreground">
          {formatarDataLonga(selecionado)}
        </h3>
        {detalhes.eventos.length === 0 && detalhes.agendamentos.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Nenhum evento nesta data.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {detalhes.eventos.map((evento) => (
              <li
                key={evento.id}
                className={cn(
                  "rounded-xl border px-3 py-2 text-sm",
                  evento.tipo === "feriado"
                    ? "border-destructive/20 bg-destructive/5 text-destructive"
                    : "border-border bg-background text-foreground"
                )}
              >
                <span className="font-semibold">{evento.titulo}</span>
                {evento.descricao && (
                  <span className="block text-xs text-muted-foreground">{evento.descricao}</span>
                )}
              </li>
            ))}
            {detalhes.agendamentos.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-accent/30 bg-secondary/60 px-3 py-2 text-sm text-foreground"
              >
                <span className="font-semibold">
                  {item.hora_inicio} · {item.terapia}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {item.profissional_nome}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}