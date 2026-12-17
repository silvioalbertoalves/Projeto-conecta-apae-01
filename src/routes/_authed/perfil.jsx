import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { User, LogOut, Loader2, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import {
  definirPerfil,
  excluirConta,
  atualizarPerfil,
  solicitarCadastroProfissional,
  meuCadastroProfissional,
} from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import useSair from "@/hooks/useSair";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CAMPO, AREA, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ROTULO } from "@/lib/ui";
import BloqueioAparelho from "@/components/seguranca/BloqueioAparelho";

export const Route = createFileRoute("/_authed/perfil")({
  head: () => ({ meta: [{ title: "Meu perfil · Conecta Apae Oeiras" }] }),
  component: PerfilPage,
});

function PerfilPage() {
  const { user: doContexto } = Route.useRouteContext();
  const { user: aoVivo, refresh, logout } = useAuth();
  const sair = useSair();
  const user = aoVivo ?? doContexto;
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const [form, setForm] = useState({
    cpf: "",
    telefone: "",
    data_nascimento: "",
    contato_emergencia: "",
    observacoes_saude: "",
    especialidade: "",
    registro_profissional: "",
  });
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [erroCpf, setErroCpf] = useState("");
  const salvarPerfil = useServerFn(definirPerfil);
  const apagarConta = useServerFn(excluirConta);
  const salvarDados = useServerFn(atualizarPerfil);
  const criarCadastro = useServerFn(solicitarCadastroProfissional);
  const consultarCadastro = useServerFn(meuCadastroProfissional);
  const [cadastroStatus, setCadastroStatus] = useState(null);

  useEffect(() => {
    setForm({
      cpf: user.cpf ?? "",
      telefone: user.telefone ?? "",
      data_nascimento: user.data_nascimento ?? "",
      contato_emergencia: user.contato_emergencia ?? "",
      observacoes_saude: user.observacoes_saude ?? "",
      especialidade: user.especialidade ?? "",
      registro_profissional: user.registro_profissional ?? "",
    });
  }, [user]);

  // Profissionais aprovados podem ativar o bloqueio por PIN/biometria se quiserem,
  // mesmo antes de trocar o perfil de acesso para profissional.
  useEffect(() => {
    consultarCadastro()
      .then((resultado) => setCadastroStatus(resultado?.status ?? null))
      .catch(() => setCadastroStatus(null));
  }, [consultarCadastro]);

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const trocarTipo = async (novo) => {
    if (novo === role) return;
    try {
      if (novo === "profissional") {
        // O cadastro e o status de aprovação são decididos no servidor.
        await criarCadastro({
          data: {
            especialidade: user.especialidade ?? "",
            registro: user.registro_profissional ?? "",
          },
        });
      }
      await salvarPerfil({ data: { tipo: novo } });
      await refresh();
      toast.success("Perfil de acesso atualizado.");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível alterar o perfil de acesso.");
    }
  };

  const salvar = async (event) => {
    event.preventDefault();
    setSalvando(true);
    setErroCpf("");
    try {
      await salvarDados({ data: form });
      await refresh();
      toast.success("Perfil atualizado.");
    } catch (error) {
      const mensagem = error?.message ?? "Não foi possível salvar o perfil.";
      // O aviso embaixo do CPF é só para o CPF repetido; outros erros ficam no toast.
      setErroCpf(/cpf/i.test(mensagem) ? mensagem : "");
      toast.error(mensagem);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    setExcluindo(true);
    try {
      await apagarConta();
      toast.success("Sua conta foi excluída.");
      logout();
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível excluir a conta.");
      setExcluindo(false);
    }
  };

  return (
    <AppShell role={role} user={user}>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Conta"
          title="Meu perfil"
          description="Seus dados de contato e informações de saúde."
        />

        <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-primary">
              <User className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-heading text-base font-bold text-foreground">{user.full_name || "Sem nome"}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <span className="ml-auto rounded-full bg-primary px-3 py-1 text-xs font-semibold capitalize text-primary-foreground">
              {role}
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 card-shadow">
          <p className={ROTULO}>Perfil de acesso</p>
          <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 p-1">
            {["paciente", "profissional"].map((valor) => (
              <button
                key={valor}
                type="button"
                onClick={() => trocarTipo(valor)}
                className={`min-h-[44px] rounded-full px-4 text-xs font-semibold capitalize transition-colors sm:min-h-[36px] ${
                  role === valor
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-card"
                }`}
              >
                {valor}
              </button>
            ))}
          </div>
        </section>

        <form onSubmit={salvar} className="space-y-4 rounded-2xl border border-border bg-card p-5 card-shadow">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={ROTULO} htmlFor="telefone-perfil">Telefone</label>
              <input id="telefone-perfil" value={form.telefone} onChange={atualizar("telefone")} className={`${CAMPO} mt-1.5`} />
            </div>
            <div>
              <label className={ROTULO} htmlFor="nascimento">Data de nascimento</label>
              <input id="nascimento" type="date" value={form.data_nascimento} onChange={atualizar("data_nascimento")} className={`${CAMPO} mt-1.5`} />
            </div>
            <div>
              <label className={ROTULO} htmlFor="cpf-perfil">CPF</label>
              <input id="cpf-perfil" value={form.cpf} onChange={atualizar("cpf")} placeholder="000.000.000-00" className={`${CAMPO} mt-1.5`} />
              {erroCpf && (
                <p className="mt-1 text-xs font-medium text-destructive" role="alert">
                  {erroCpf}
                </p>
              )}
            </div>
          </div>

          {role === "profissional" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={ROTULO} htmlFor="especialidade-perfil">Especialidade</label>
                <input id="especialidade-perfil" value={form.especialidade} onChange={atualizar("especialidade")} className={`${CAMPO} mt-1.5`} />
              </div>
              <div>
                <label className={ROTULO} htmlFor="registro-perfil">Registro profissional</label>
                <input id="registro-perfil" value={form.registro_profissional} onChange={atualizar("registro_profissional")} className={`${CAMPO} mt-1.5`} />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className={ROTULO} htmlFor="emergencia">Contato de emergência</label>
                <input id="emergencia" value={form.contato_emergencia} onChange={atualizar("contato_emergencia")} placeholder="Nome e telefone" className={`${CAMPO} mt-1.5`} />
              </div>
              <div>
                <label className={ROTULO} htmlFor="saude">Observações de saúde</label>
                <textarea id="saude" rows={3} value={form.observacoes_saude} onChange={atualizar("observacoes_saude")} className={`${AREA} mt-1.5`} />
              </div>
            </>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={salvando} className={BOTAO_PRIMARIO}>
              {salvando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Salvar alterações
            </button>
            <button type="button" onClick={() => sair()} className={BOTAO_SECUNDARIO}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sair da conta
            </button>
          </div>
        </form>

        {(role === "profissional" ||
          user.role === "admin" ||
          cadastroStatus === "aprovado") && <BloqueioAparelho user={user} />}

        <section className="rounded-2xl border border-destructive/30 bg-card p-5 card-shadow">
          <p className="font-heading text-base font-bold text-foreground">Excluir minha conta</p>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Apaga seu cadastro e todos os registros ligados a ele. A exclusão é definitiva e não pode
            ser desfeita.
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-destructive/40 px-4 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Excluir minha conta
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir sua conta definitivamente?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação não pode ser desfeita. Ao confirmar, serão apagados:
                </AlertDialogDescription>
              </AlertDialogHeader>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                <li>seu cadastro e o acesso ao portal;</li>
                <li>consultas agendadas, documentos e medicações;</li>
                <li>escalas, justificativas de falta e avisos que você publicou;</li>
                <li>manifestações registradas na ouvidoria.</li>
              </ul>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={excluir}
                  disabled={excluindo}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {excluindo ? "Excluindo..." : "Excluir conta"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      </div>
    </AppShell>
  );
}