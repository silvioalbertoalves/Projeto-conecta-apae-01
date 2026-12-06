import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import { MESES_CURTOS, itens } from "@/lib/format";

const JANELA = 6;

const iso = (data) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(
    data.getDate()
  ).padStart(2, "0")}`;

function inicioJanela() {
  const hoje = new Date();
  return iso(new Date(hoje.getFullYear(), hoje.getMonth() - (JANELA - 1), 1));
}

/** Lê as cores do tema para os gráficos acompanharem o modo claro/escuro. */
function useCores() {
  const [cores, setCores] = useState({
    atendimentos: "#014a99",
    faltas: "#dc2626",
    grade: "#e2e8f0",
    eixo: "#64748b",
  });

  useEffect(() => {
    const css = window.getComputedStyle(document.documentElement);
    const ler = (token, padrao) => {
      const valor = css.getPropertyValue(token).trim();
      return valor ? `hsl(${valor})` : padrao;
    };
    setCores({
      atendimentos: ler("--chart-1", "#014a99"),
      faltas: ler("--destructive", "#dc2626"),
      grade: ler("--border", "#e2e8f0"),
      eixo: ler("--muted-foreground", "#64748b"),
    });
  }, []);

  return cores;
}

function montarSerie(agendamentos, faltas) {
  const hoje = new Date();
  const meses = [];
  for (let i = JANELA - 1; i >= 0; i -= 1) {
    const referencia = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    meses.push({
      chave: `${referencia.getFullYear()}-${String(referencia.getMonth() + 1).padStart(2, "0")}`,
      mes: `${MESES_CURTOS[referencia.getMonth()]}/${String(referencia.getFullYear()).slice(2)}`,
      atendimentos: 0,
      faltas: 0,
    });
  }
  const porMes = new Map(meses.map((mes) => [mes.chave, mes]));

  agendamentos.forEach((item) => {
    if (item.status !== "realizado") return;
    const linha = porMes.get(String(item.data ?? "").slice(0, 7));
    if (linha) linha.atendimentos += 1;
  });
  faltas.forEach((item) => {
    const linha = porMes.get(String(item.data_falta ?? "").slice(0, 7));
    if (linha) linha.faltas += 1;
  });

  return meses;
}

function montarPorProfissional(agendamentos, faltas) {
  const mapa = new Map();
  const linha = (nome) => {
    const chave = nome || "Sem profissional";
    if (!mapa.has(chave)) mapa.set(chave, { nome: chave, atendimentos: 0, faltas: 0 });
    return mapa.get(chave);
  };

  agendamentos.forEach((item) => {
    if (item.status !== "realizado") return;
    linha(item.profissional_nome).atendimentos += 1;
  });
  faltas.forEach((item) => {
    linha(item.profissional_nome).faltas += 1;
  });

  return [...mapa.values()]
    .sort(
      (a, b) => b.atendimentos + b.faltas - (a.atendimentos + a.faltas)
    )
    .slice(0, 6);
}

const ESTILO_TOOLTIP = {
  borderRadius: 12,
  border: "1px solid hsl(var(--border))",
  background: "hsl(var(--card))",
  color: "hsl(var(--card-foreground))",
  fontSize: 12,
};

export default function GraficosAtendimentos({ ativo = true }) {
  const cores = useCores();

  const { data, isLoading } = useQuery({
    queryKey: ["gestao", "graficos"],
    queryFn: async () => {
      const inicio = inicioJanela();
      const [agendamentos, faltas] = await Promise.all([
        base44.entities.Agendamento.filter({ data: { $gte: inicio } }, { sort: "data", limit: 500 }),
        base44.entities.JustificativaFalta.filter(
          { data_falta: { $gte: inicio } },
          { sort: "data_falta", limit: 500 }
        ),
      ]);
      return { agendamentos: itens(agendamentos), faltas: itens(faltas) };
    },
    enabled: ativo,
  });

  const serie = useMemo(
    () => montarSerie(data?.agendamentos ?? [], data?.faltas ?? []),
    [data]
  );
  const profissionais = useMemo(
    () => montarPorProfissional(data?.agendamentos ?? [], data?.faltas ?? []),
    [data]
  );

  const total = serie.reduce((soma, mes) => soma + mes.atendimentos + mes.faltas, 0);

  return (
    <section id="produtividade" className="scroll-mt-24 space-y-3">
      <div>
        <h2 className="font-heading text-lg font-bold text-foreground">Produtividade</h2>
        <p className="text-sm text-muted-foreground">
          Atendimentos realizados e faltas registradas nos últimos {JANELA} meses.
        </p>
      </div>

      {isLoading ? (
        <LoadingState label="Montando os gráficos..." />
      ) : total === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Sem dados no período"
          description="Os gráficos aparecem quando houver atendimentos realizados ou faltas registradas."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <figure className="rounded-2xl border border-border bg-card p-4 card-shadow">
            <figcaption className="mb-3 text-sm font-semibold text-foreground">
              Atendimentos e faltas por mês
            </figcaption>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serie} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={cores.grade} />
                  <XAxis
                    dataKey="mes"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: cores.eixo }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: cores.eixo }}
                  />
                  <Tooltip contentStyle={ESTILO_TOOLTIP} cursor={{ fill: "hsl(var(--muted))" }} />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                  />
                  <Bar
                    dataKey="atendimentos"
                    name="Atendimentos"
                    fill={cores.atendimentos}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="faltas"
                    name="Faltas"
                    fill={cores.faltas}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </figure>

          <figure className="rounded-2xl border border-border bg-card p-4 card-shadow">
            <figcaption className="mb-3 text-sm font-semibold text-foreground">
              Por profissional
            </figcaption>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={profissionais}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
                >
                  <CartesianGrid horizontal={false} stroke={cores.grade} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: cores.eixo }}
                  />
                  <YAxis
                    type="category"
                    dataKey="nome"
                    width={110}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: cores.eixo }}
                  />
                  <Tooltip contentStyle={ESTILO_TOOLTIP} cursor={{ fill: "hsl(var(--muted))" }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar
                    dataKey="atendimentos"
                    name="Atendimentos"
                    fill={cores.atendimentos}
                    radius={[0, 6, 6, 0]}
                    maxBarSize={18}
                  />
                  <Bar
                    dataKey="faltas"
                    name="Faltas"
                    fill={cores.faltas}
                    radius={[0, 6, 6, 0]}
                    maxBarSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </figure>
        </div>
      )}
    </section>
  );
}