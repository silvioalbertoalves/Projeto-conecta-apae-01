import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { CAMPO, BOTAO_PRIMARIO } from "@/lib/ui";

const FONTES = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "cid10", rotulo: "CID-10" },
  { valor: "cid11", rotulo: "CID-11" },
  { valor: "mif", rotulo: "Escala MIF" },
  { valor: "dsm", rotulo: "DSM-5-TR" },
];

const EXEMPLOS = ["Transtorno do espectro autista", "F84", "Deficiência intelectual", "Paralisia cerebral"];

export default function BuscaCid({ onBuscar, buscando }) {
  const [termo, setTermo] = useState("");
  const [fonte, setFonte] = useState("todas");

  const enviar = (event) => {
    event?.preventDefault();
    const limpo = termo.trim();
    if (limpo.length < 2 || buscando) return;
    onBuscar({ termo: limpo, fonte });
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <form onSubmit={enviar} className="space-y-3">
        <div>
          <label htmlFor="termo-cid" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            O que você procura
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="termo-cid"
              type="search"
              value={termo}
              onChange={(evento) => setTermo(evento.target.value)}
              placeholder="Código, diagnóstico ou sintoma"
              maxLength={120}
              className={`${CAMPO} flex-1`}
            />
            <button type="submit" disabled={buscando || termo.trim().length < 2} className={BOTAO_PRIMARIO}>
              {buscando ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
              Buscar
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Fonte da consulta">
          {FONTES.map((opcao) => {
            const ativo = fonte === opcao.valor;
            return (
              <button
                key={opcao.valor}
                type="button"
                onClick={() => setFonte(opcao.valor)}
                aria-pressed={ativo}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  ativo
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted"
                }`}
              >
                {opcao.rotulo}
              </button>
            );
          })}
        </div>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Exemplos:</span>
        {EXEMPLOS.map((exemplo) => (
          <button
            key={exemplo}
            type="button"
            onClick={() => {
              setTermo(exemplo);
              onBuscar({ termo: exemplo, fonte });
            }}
            className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
          >
            {exemplo}
          </button>
        ))}
      </div>
    </div>
  );
}