import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Clock, FileText, CalendarCheck, AlertTriangle, ArrowRight, Plus } from "lucide-react";
import {
  agendamentosQuery,
  documentosQuery,
  escalasQuery,
  avisosQuery,
} from "@/lib/queries";
import { hojeISO, formatarData } from "@/lib/format";
import StatusPill from "@/components/common/StatusPill";
import ShiftDialog from "@/components/escala/ShiftDialog";
import AbsenceDialog from "@/components/faltas/AbsenceDialog";

function horasDoTurno(turno) {
  const [hi, mi] = String(turno.hora_inicio ?? "0:0").split(":").map(Number);
  const [hf, mf] = String(turno.hora_fim ?? "0:0").split(":").map(Number);
  return Math.max(0, (hf * 60 + mf - (hi * 60 + mi)) / 60);
}

export default function ProfessionalDashboard({ user }) {
  const [dialogo, setDialogo] = useState(null);
  const hoje = hojeISO();
  const mesAtual = hoje.slice(0, 7);

  const { data: agendamentos = [] } = useQuery(agendamentosQuery);
  const { data: documentos = [] } = useQuery(documentosQuery);
  const { data: escalas = [] } = useQuery(escalasQuery);
  const { data: avisos = [] } = useQuery(avisosQuery);

  const solicitacoes = documentos.filter((item) => item.status === "solicitado");
  const consultasHoje = agendamentos.filter(
    (item) => item.data === hoje && item.status === "confirmado"
  );
  const proximos = agendamentos.filter(
    (item) => item.status === "confirmado" && item.data >= hoje
  );
  const turnosHoje = escalas.filter((item) => item.data === hoje);
  const horasMes = escalas
    .filter((item) => item.data.startsWith(mesAtual) && item.status === "cumprido")
    .reduce((total, item) => total + horasDoTurno(item), 0);

  const metrica = [
    { rotulo: "Turnos hoje", valor: turnosHoje.length, icone: Clock },
    { rotulo: "Horas no mês", valor: `${horasMes.toFixed(1)}h`, icone: CalendarCheck },
    { rotulo: "Documentos pendentes", valor: solicitacoes.length, icone: FileText },
    { rotulo: "Consultas hoje", valor: consultasHoje.length, icone: CalendarCheck },
  ];

  return (
    <div className="space-y-5">
      <section
        className="relative overflow-hidden rounded-2xl bg-primary p-6 sm:p-8"
        style={{
          backgroundImage:
            "radial-gradient(120% 120% at 100% 0%, rgba(14,165,233,0.45) 0%, rgba(14,165,233,0) 55%)",
        }}
      >
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary">
          Portal do profissional
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight text-primary-foreground sm:text-4xl">
          Olá, {(user?.full_name || "Profissional").split(" ")[0]}.
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-primary-foreground/80">
          Sua escala, as solicitações de documentos e os avisos internos em um só painel.
        </p>
        {user?.role === "admin" && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDialogo("turno")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary-foreground px-4 text-sm font-semibold text-primary hover:bg-primary-foreground/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Adicionar turno
          </button>
          <button
            type="button"
            onClick={() => setDialogo("falta")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-primary-foreground/30 px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-foreground/10"
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            Justificar falta
          </button>
        </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrica.map(({ rotulo, valor, icone: Icone }) => (
          <div key={rotulo} className="rounded-2xl border border-border bg-card p-4 card-shadow">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-secondary text-primary">
              <Icone className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-2xl font-extrabold text-foreground">{valor}</p>
            <p className="text-xs text-muted-foreground">{rotulo}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
          <header className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-foreground">
              Fila de solicitações
            </h2>
            <Link to="/documentos" className="text-xs font-semibold text-accent hover:underline">
              Ver todas
            </Link>
          </header>
          <ul className="mt-3 space-y-2">
            {solicitacoes.slice(0, 4).map((item) => (
              <li key={item.id}>
                <Link
                  to="/documentos/$documentoId"
                  params={{ documentoId: item.id }}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background px-3 py-2.5 hover:bg-muted"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.tipo === "atestado" ? "Atestado" : "Declaração"} · {item.paciente_nome || "Paciente"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{item.finalidade || "Sem finalidade informada"}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
            {solicitacoes.length === 0 && (
              <li className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                Nenhuma solicitação pendente.
              </li>
            )}
          </ul>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
            <header className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-foreground">Próximos atendimentos</h2>
              <Link to="/agenda" className="text-xs font-semibold text-accent hover:underline">
                Ver agenda
              </Link>
            </header>
            <ul className="mt-3 space-y-2">
              {proximos.slice(0, 4).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{item.paciente_nome}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatarData(item.data)} · {item.hora_inicio} · {item.terapia}
                    </p>
                  </div>
                  <StatusPill status={item.status} />
                </li>
              ))}
              {proximos.length === 0 && (
                <li className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                  Nenhuma consulta confirmada.
                </li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
            <h2 className="font-heading text-base font-bold text-foreground">Avisos internos</h2>
            <ul className="mt-3 space-y-2">
              {avisos.slice(0, 3).map((aviso) => (
                <li key={aviso.id} className="rounded-xl border border-border/70 bg-background px-3 py-2.5">
                  <p className="text-sm font-semibold text-foreground">{aviso.titulo}</p>
                  <p className="text-xs text-muted-foreground">{aviso.mensagem}</p>
                </li>
              ))}
              {avisos.length === 0 && (
                <li className="text-sm text-muted-foreground">Nenhum aviso publicado.</li>
              )}
            </ul>
          </section>
        </div>
      </div>

      <ShiftDialog
        open={dialogo === "turno"}
        onOpenChange={(aberto) => setDialogo(aberto ? "turno" : null)}
        user={user}
      />
      <AbsenceDialog
        open={dialogo === "falta"}
        onOpenChange={(aberto) => setDialogo(aberto ? "falta" : null)}
        user={user}
      />
    </div>
  );
}