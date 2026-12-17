import { ScrollText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmptyState from "@/components/common/EmptyState";
import { formatarDataHora } from "@/lib/format";

const ACAO = {
  login: { rotulo: "Login", classe: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" },
  logout: { rotulo: "Logout", classe: "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200" },
  inatividade: { rotulo: "Inatividade", classe: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  desbloqueio: { rotulo: "Desbloqueio", classe: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" },
  falha: { rotulo: "Falha", classe: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300" },
  visualizar: { rotulo: "Visualização", classe: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" },
  criar: { rotulo: "Criação", classe: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" },
  editar: { rotulo: "Edição", classe: "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300" },
  excluir: { rotulo: "Exclusão", classe: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300" },
};

function Lista({ eventos, vazio }) {
  if (eventos.length === 0) {
    return <EmptyState icon={ScrollText} title={vazio} description="Nada registrado até agora." />;
  }
  return (
    <ul className="space-y-2">
      {eventos.map((evento) => {
        const meta = ACAO[evento.acao] ?? ACAO.visualizar;
        return (
          <li
            key={evento.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3 card-shadow"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{evento.nome}</p>
              <p className="truncate text-xs text-muted-foreground">
                {evento.detalhe || evento.entidade || evento.email || "—"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {formatarDataHora(evento.quando)}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${meta.classe}`}
              >
                {meta.rotulo}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function ListaEventos({ acessos = [], atividades = [] }) {
  return (
    <Tabs defaultValue="acessos">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="acessos">Acessos</TabsTrigger>
        <TabsTrigger value="atividades">Atividades</TabsTrigger>
      </TabsList>
      <TabsContent value="acessos" className="mt-3">
        <Lista eventos={acessos} vazio="Nenhum acesso registrado" />
      </TabsContent>
      <TabsContent value="atividades" className="mt-3">
        <Lista eventos={atividades} vazio="Nenhuma atividade registrada" />
      </TabsContent>
    </Tabs>
  );
}