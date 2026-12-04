import { MESES } from "@/lib/format";
import { ordenarEventos } from "@/lib/calendario";
import { cn } from "@/lib/utils";

const ESTILO = {
  feriado: "bg-destructive/10 text-destructive",
  data_comemorativa: "bg-purple-100 text-purple-700",
  institucional: "bg-primary/10 text-primary",
};

const ROTULO = {
  feriado: "Feriado",
  data_comemorativa: "Comemorativa",
  institucional: "Data da APAE",
};

export default function EventosDoAno({ ano, eventos }) {
  const porMes = MESES.map((nome, indice) => ({
    nome,
    itens: ordenarEventos(eventos.filter((e) => Number(e.data.slice(5, 7)) === indice + 1)),
  })).filter((m) => m.itens.length > 0);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
      <h3 className="font-heading text-base font-bold text-foreground">
        Todas as datas de {ano}
      </h3>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        {porMes.map((mes) => (
          <div key={mes.nome}>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {mes.nome}
            </h4>
            <ul className="mt-2 space-y-1.5">
              {mes.itens.map((e) => (
                <li key={e.id} className="flex items-start gap-3 text-sm">
                  <span className="w-7 shrink-0 text-right font-bold text-foreground">
                    {e.data.slice(8, 10)}
                  </span>
                  <span className="min-w-0 flex-1 text-foreground">
                    {e.titulo}
                    {e.tipo === "feriado" && e.descricao && (
                      <span className="block text-xs text-muted-foreground">{e.descricao}</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      ESTILO[e.tipo]
                    )}
                  >
                    {ROTULO[e.tipo]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}