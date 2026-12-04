import { FileWarning, Megaphone } from "lucide-react";

const CARTOES = [
  {
    id: "atestados",
    rotulo: "Atestados pendentes",
    descricao: "Aguardando parecer da gestão",
    icone: FileWarning,
    cor: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  },
  {
    id: "avisos",
    rotulo: "Avisos ativos",
    descricao: "Vigentes na rede",
    icone: Megaphone,
    cor: "bg-secondary text-primary",
  },
];

export default function ResumoGestao({ atestados = 0, avisos = 0 }) {
  const valores = { atestados, avisos };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {CARTOES.map(({ id, rotulo, descricao, icone: Icone, cor }) => (
        <a
          key={id}
          href={`#${id}`}
          className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 card-shadow transition-colors hover:border-primary/40"
        >
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${cor}`}>
            <Icone className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-2xl font-extrabold leading-none text-foreground">
              {valores[id]}
            </span>
            <span className="mt-1 block text-sm font-semibold text-foreground">{rotulo}</span>
            <span className="block text-xs text-muted-foreground">{descricao}</span>
          </span>
        </a>
      ))}
    </div>
  );
}