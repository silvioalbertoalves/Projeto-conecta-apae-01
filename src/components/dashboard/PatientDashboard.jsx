import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, FileText, MessagesSquare, Building2 } from "lucide-react";
import AlertsBanner from "./AlertsBanner";
import NextAppointmentCard from "./NextAppointmentCard";
import MedicationWidget from "./MedicationWidget";
import DocumentRequestDialog from "@/components/documentos/DocumentRequestDialog";
import { agendamentosQuery, medicamentosQuery, avisosQuery, profissionaisQuery } from "@/lib/queries";
import { hojeISO, formatarData } from "@/lib/format";

export default function PatientDashboard({ user }) {
  const [dialogo, setDialogo] = useState(null);
  const [objetivo, setObjetivo] = useState("");
  const [terapias, setTerapias] = useState("");

  const { data: agendamentos = [] } = useQuery(agendamentosQuery);
  const { data: medicamentos = [] } = useQuery(medicamentosQuery);
  const { data: avisos = [] } = useQuery(avisosQuery);
  const { data: profissionais = [] } = useQuery(profissionaisQuery);

  const hoje = hojeISO();
  const proximo = agendamentos.find(
    (item) => ["solicitado", "confirmado"].includes(item.status) && item.data >= hoje
  );

  const avisosAtivos = avisos.filter(
    (item) => item.ativo !== false && (!item.data_fim || item.data_fim >= hoje)
  );
  const alertas = avisosAtivos
    .filter((item) => item.tipo === "ausencia_profissional")
    .slice(0, 2)
    .map((item) => ({ text: item.titulo ? `${item.titulo}: ${item.mensagem}` : item.mensagem }));

  const medicacoes = medicamentos.map((item) => ({
    name: item.nome,
    dose: item.dose,
    times: item.horarios ?? [],
    nextAt: item.horarios?.[0] ?? "",
  }));

  const primeiroNome = (user?.full_name || "Paciente").split(" ")[0];

  return (
    <div className="space-y-5">
      <AlertsBanner alerts={alertas} />

      <section
        className="relative overflow-hidden rounded-2xl bg-primary p-6 sm:p-8"
        style={{
          backgroundImage:
            "radial-gradient(120% 120% at 100% 0%, rgba(14,165,233,0.45) 0%, rgba(14,165,233,0) 55%)",
        }}
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary">
              Portal do paciente
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight text-primary-foreground sm:text-4xl">
              Olá, {primeiroNome}.
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-primary-foreground/80">
              Acompanhe seus atendimentos, medicações e documentos em um só lugar.
            </p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1.5 text-xs font-semibold text-primary-foreground/85">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Agendamentos definidos pela Central de Regulação
            </p>
          </div>
          <NextAppointmentCard agendamento={proximo} />
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        {user?.role === "admin" && (
        <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
          <header className="flex items-start gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-primary">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                Solicitar atestado ou declaração
              </h2>
              <p className="text-xs text-muted-foreground">
                Informe a finalidade; o profissional responsável assina o documento.
              </p>
            </div>
          </header>

          <div className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-semibold text-foreground" htmlFor="objetivo">
                Objetivo do documento
              </label>
              <textarea
                id="objetivo"
                rows={3}
                value={objetivo}
                onChange={(event) => setObjetivo(event.target.value)}
                placeholder="Ex.: comprovar comparecimento ao trabalho"
                className="mt-1.5 w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground" htmlFor="terapias">
                Terapias realizadas
              </label>
              <input
                id="terapias"
                type="text"
                value={terapias}
                onChange={(event) => setTerapias(event.target.value)}
                placeholder="Ex.: fisioterapia motora, terapia ocupacional"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="button"
              onClick={() => setDialogo("documento")}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Enviar solicitação
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
        )}

        <div className="space-y-5">
          <MedicationWidget medications={medicacoes} />

          <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
            <header className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-foreground">Avisos da unidade</h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />
                {avisosAtivos.length}
              </span>
            </header>
            <ol className="mt-4 space-y-4 border-l border-border pl-4">
              {avisosAtivos.slice(0, 4).map((aviso) => (
                <li key={aviso.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-accent" />
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {formatarData(aviso.data_inicio)}
                  </p>
                  <p className="text-sm font-semibold text-foreground">{aviso.titulo}</p>
                  <p className="text-xs text-muted-foreground">{aviso.mensagem}</p>
                </li>
              ))}
              {avisosAtivos.length === 0 && (
                <li className="text-sm text-muted-foreground">Nenhum aviso no momento.</li>
              )}
            </ol>
          </section>
        </div>
      </div>

      <DocumentRequestDialog
        open={dialogo === "documento"}
        onOpenChange={(aberto) => setDialogo(aberto ? "documento" : null)}
        user={user}
        profissionais={profissionais}
        objetivoInicial={objetivo}
        terapiasIniciais={terapias}
      />
    </div>
  );
}