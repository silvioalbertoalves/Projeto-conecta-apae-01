import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, CalendarPlus, Loader2, MailCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { auditar } from "@/lib/auditoria";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import SelectField from "@/components/common/SelectField";
import AppointmentCard from "@/components/agenda/AppointmentCard";
import { agendamentosQuery, profissionaisQuery } from "@/lib/queries";
import { notificarAgendamento } from "@/lib/server-fns";
import { hojeISO, formatarData, semanaISO } from "@/lib/format";
import { CAMPO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ROTULO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/central")({
  head: () => ({ meta: [{ title: "Central de Regulação · Conecta Apae Oeiras" }] }),
  component: CentralPage,
});

function CentralPage() {
  const { user } = Route.useRouteContext();
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    paciente_id: "",
    profissional_id: "",
    data: hojeISO(),
    hora_inicio: "08:00",
    hora_fim: "09:00",
    terapia: "",
    local: "",
  });
  const [salvando, setSalvando] = useState(false);
  const [enviandoLembretes, setEnviandoLembretes] = useState(false);
  const [periodo, setPeriodo] = useState("semana");

  const { data: agendamentos = [] } = useQuery(agendamentosQuery);
  const { data: profissionais = [] } = useQuery(profissionaisQuery);
  // Só profissionais aprovados entram na agenda; cadastros antigos não têm o campo.
  const profissionaisAprovados = profissionais.filter(
    (item) => (item.status ?? "aprovado") === "aprovado"
  );
  // Só os pacientes, filtrados no servidor: a lista de usuários inteira não é
  // carregada, então o volume de contas não pesa no navegador.
  const { data: pacientes = [] } = useQuery({
    queryKey: ["usuarios", "pacientes"],
    queryFn: async () => {
      const pagina = await base44.entities.User.filter(
        { tipo: "paciente" },
        { sort: "full_name", limit: 500 }
      );
      return Array.isArray(pagina) ? pagina : pagina?.items ?? [];
    },
    enabled: user.role === "admin",
  });
  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const agendar = async (event) => {
    event.preventDefault();
    const paciente = pacientes.find((item) => item.id === form.paciente_id);
    const profissional = profissionaisAprovados.find(
      (item) => item.user_id === form.profissional_id
    );
    if (!paciente || !profissional || !form.terapia.trim()) {
      toast.error("Selecione paciente, profissional e informe o atendimento.");
      return;
    }
    setSalvando(true);
    try {
      const criado = await base44.entities.Agendamento.create({
        paciente_id: paciente.id,
        paciente_nome: paciente.full_name || paciente.email,
        paciente_email: paciente.email,
        profissional_id: profissional.user_id,
        profissional_nome: profissional.nome,
        data: form.data,
        hora_inicio: form.hora_inicio,
        hora_fim: form.hora_fim,
        terapia: form.terapia,
        local: form.local,
        status: "confirmado",
        origem: "Central de Regulação do Vale do Canindé · Oeiras-PI",
      });
      auditar("criar", "Agendamento", criado);
      await queryClient.invalidateQueries({ queryKey: ["agendamentos"] });
      toast.success("Consulta agendada.");
      setForm((atual) => ({ ...atual, terapia: "", paciente_id: "" }));
      // O aviso por e-mail é enviado em seguida e não pode desfazer o agendamento.
      if (criado?.id) {
        notificarAgendamento({ data: { id: criado.id } })
          .then((resultado) => {
            if (!resultado?.enviado) {
              toast.info("Consulta salva. O aviso por e-mail não pôde ser enviado.");
            }
          })
          .catch(() => toast.info("Consulta salva. O aviso por e-mail não pôde ser enviado."));
      }
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível agendar.");
    } finally {
      setSalvando(false);
    }
  };

  const cancelar = async (registro) => {
    try {
      await base44.entities.Agendamento.update(registro.id, { status: "cancelado" });
      auditar("editar", "Agendamento", registro.id);
      await queryClient.invalidateQueries({ queryKey: ["agendamentos"] });
      toast.success("Agendamento cancelado.");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível cancelar.");
    }
  };

  const enviarLembretes = async () => {
    setEnviandoLembretes(true);
    try {
      const resultado = await base44.functions.invoke("enviarLembretes", {});
      const dados = resultado?.data ?? resultado;
      if (dados?.error) throw new Error(dados.error);
      const partes = [`${dados?.enviados ?? 0} enviados`];
      if (dados?.falhas) partes.push(`${dados.falhas} com falha`);
      if (dados?.semEmail) partes.push(`${dados.semEmail} sem e-mail`);
      toast.success(`Lembretes de amanhã: ${partes.join(", ")}.`);
      await queryClient.invalidateQueries({ queryKey: ["agendamentos"] });
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível enviar os lembretes.");
    } finally {
      setEnviandoLembretes(false);
    }
  };

  if (user.role !== "admin") {
    return (
      <AppShell role={role} user={user}>
        <EmptyState
          icon={Building2}
          title="Acesso restrito"
          description="Esta área é da Central de Regulação."
        />
      </AppShell>
    );
  }

  const hoje = hojeISO();
  const futuros = agendamentos.filter((item) => item.data >= hoje && item.status !== "cancelado");
  // Filtro de período: a semana corrente (segunda a domingo) é o padrão, para o
  // planejamento da escala.
  const semana = semanaISO(periodo === "proxima" ? 1 : 0);
  const visiveis =
    periodo === "todas"
      ? futuros
      : futuros.filter((item) => item.data >= semana.inicio && item.data <= semana.fim);

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Regulação"
          title="Central de Regulação"
          description="Território de Desenvolvimento do Vale do Canindé · Central no Município de Oeiras-PI."
          action={
            <button
              type="button"
              onClick={enviarLembretes}
              disabled={enviandoLembretes}
              className={BOTAO_SECUNDARIO}
            >
              {enviandoLembretes ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <MailCheck className="h-4 w-4" aria-hidden="true" />
              )}
              Enviar lembretes de amanhã
            </button>
          }
        />

        <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
            <CalendarPlus className="h-4 w-4 text-primary" aria-hidden="true" />
            Novo agendamento
          </h2>
          <form onSubmit={agendar} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={ROTULO} htmlFor="paciente-central">Paciente</label>
                <SelectField
                  id="paciente-central"
                  value={form.paciente_id}
                  onValueChange={(valor) => setForm((atual) => ({ ...atual, paciente_id: valor }))}
                  options={pacientes.map((item) => ({
                    value: item.id,
                    label: item.full_name || item.email,
                  }))}
                />
                {pacientes.length === 0 && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Nenhum paciente cadastrado ainda.
                  </p>
                )}
              </div>
              <div>
                <label className={ROTULO} htmlFor="profissional-central">Profissional</label>
                <SelectField
                  id="profissional-central"
                  value={form.profissional_id}
                  onValueChange={(valor) => setForm((atual) => ({ ...atual, profissional_id: valor }))}
                  options={profissionaisAprovados.map((item) => ({
                    value: item.user_id,
                    label: `${item.nome}${item.especialidade ? ` · ${item.especialidade}` : ""}`,
                  }))}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={ROTULO} htmlFor="data-central">Data</label>
                <input id="data-central" type="date" value={form.data} onChange={atualizar("data")} className={`${CAMPO} mt-1.5`} required />
              </div>
              <div>
                <label className={ROTULO} htmlFor="inicio-central">Início</label>
                <input id="inicio-central" type="time" value={form.hora_inicio} onChange={atualizar("hora_inicio")} className={`${CAMPO} mt-1.5`} required />
              </div>
              <div>
                <label className={ROTULO} htmlFor="fim-central">Fim</label>
                <input id="fim-central" type="time" value={form.hora_fim} onChange={atualizar("hora_fim")} className={`${CAMPO} mt-1.5`} required />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={ROTULO} htmlFor="terapia-central">Atendimento</label>
                <input
                  id="terapia-central"
                  value={form.terapia}
                  onChange={atualizar("terapia")}
                  placeholder="Fisioterapia motora, terapia ocupacional..."
                  className={`${CAMPO} mt-1.5`}
                  required
                />
              </div>
              <div>
                <label className={ROTULO} htmlFor="local-central">Local</label>
                <input id="local-central" value={form.local} onChange={atualizar("local")} placeholder="Unidade Oeiras · Sala 2" className={`${CAMPO} mt-1.5`} />
              </div>
            </div>

            <button type="submit" disabled={salvando} className={BOTAO_PRIMARIO}>
              {salvando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Agendar consulta
            </button>
          </form>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">
              Agendamentos ativos ({visiveis.length})
            </h2>
            <div className="w-full sm:w-56">
              <SelectField
                id="periodo-central"
                value={periodo}
                onValueChange={setPeriodo}
                options={[
                  { value: "semana", label: "Semana atual" },
                  { value: "proxima", label: "Próxima semana" },
                  { value: "todas", label: "Todas as datas" },
                ]}
              />
            </div>
          </div>
          {periodo !== "todas" && (
            <p className="text-xs text-muted-foreground">
              {formatarData(semana.inicio)} a {formatarData(semana.fim)}
            </p>
          )}
          {visiveis.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Nenhum agendamento neste período"
              description="Troque o período no filtro ou use o formulário acima para marcar um horário."
            />
          ) : (
            visiveis.map((item) => (
              <AppointmentCard
                key={item.id}
                agendamento={item}
                role="admin"
                onCancel={cancelar}
              />
            ))
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Últimos registros
          </h2>
          <ul className="space-y-2">
            {agendamentos
              .filter((item) => !futuros.includes(item))
              .slice(0, 8)
              .map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-sm"
                >
                  <span className="font-medium text-foreground">
                    {formatarData(item.data)} · {item.paciente_nome}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.terapia} · {item.status}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}