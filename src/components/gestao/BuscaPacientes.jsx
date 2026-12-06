import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { itens } from "@/lib/format";
import { CAMPO, ROTULO } from "@/lib/ui";

const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const somenteDigitos = (texto) => String(texto ?? "").replace(/\D/g, "");

// Busca global de pacientes por nome ou CPF, com atalho para o histórico.
export default function BuscaPacientes() {
  const [termo, setTermo] = useState("");
  const { data: pacientes = [] } = useQuery({
    queryKey: ["usuarios", "pacientes"],
    queryFn: async () =>
      itens(
        await base44.entities.User.filter(
          { tipo: "paciente" },
          { sort: "full_name", limit: 500 }
        )
      ),
  });

  const busca = normalizar(termo).trim();
  const digitos = somenteDigitos(termo);
  const procurando = busca.length >= 2 || digitos.length >= 3;

  const resultados = !procurando
    ? []
    : pacientes
        .filter((item) => {
          const porNome = busca.length >= 2 && normalizar(item.full_name).includes(busca);
          const porCpf = digitos.length >= 3 && somenteDigitos(item.cpf).includes(digitos);
          return porNome || porCpf;
        })
        .slice(0, 8);

  return (
    <section className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <label className={ROTULO} htmlFor="busca-paciente">
        Buscar paciente por nome ou CPF
      </label>
      <div className="relative mt-1.5">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="busca-paciente"
          value={termo}
          onChange={(event) => setTermo(event.target.value)}
          placeholder="Ex.: Maria da Silva ou 000.000.000-00"
          className={`${CAMPO} pl-9`}
        />
      </div>

      {resultados.length > 0 && (
        <ul className="mt-3 divide-y divide-border">
          {resultados.map((item) => (
            <li key={item.id}>
              <Link
                to="/paciente/$pacienteId"
                params={{ pacienteId: item.id }}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm transition-colors hover:text-primary"
              >
                <span className="min-w-0 truncate font-medium">{item.full_name || item.email}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {item.cpf ? `CPF ${item.cpf}` : item.email}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {procurando && resultados.length === 0 && (
        <p className="mt-2 text-xs text-muted-foreground">Nenhum paciente encontrado.</p>
      )}
    </section>
  );
}