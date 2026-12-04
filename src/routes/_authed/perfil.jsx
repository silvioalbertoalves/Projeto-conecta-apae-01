import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { User, LogOut, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import { definirPerfil } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/common/PageHeader";
import { CAMPO, AREA, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ROTULO } from "@/lib/ui";

export const Route = createFileRoute("/_authed/perfil")({
  head: () => ({ meta: [{ title: "Meu perfil · Conecta Apae Oeiras" }] }),
  component: PerfilPage,
});

function PerfilPage() {
  const { user: doContexto } = Route.useRouteContext();
  const { user: aoVivo, refresh, logout } = useAuth();
  const user = aoVivo ?? doContexto;
  const role = user.tipo === "profissional" ? "profissional" : "paciente";
  const [form, setForm] = useState({
    telefone: "",
    data_nascimento: "",
    contato_emergencia: "",
    observacoes_saude: "",
    especialidade: "",
    registro_profissional: "",
  });
  const [salvando, setSalvando] = useState(false);
  const salvarPerfil = useServerFn(definirPerfil);

  useEffect(() => {
    setForm({
      telefone: user.telefone ?? "",
      data_nascimento: user.data_nascimento ?? "",
      contato_emergencia: user.contato_emergencia ?? "",
      observacoes_saude: user.observacoes_saude ?? "",
      especialidade: user.especialidade ?? "",
      registro_profissional: user.registro_profissional ?? "",
    });
  }, [user]);

  const atualizar = (campo) => (event) => setForm((atual) => ({ ...atual, [campo]: event.target.value }));

  const trocarTipo = async (novo) => {
    if (novo === role) return;
    try {
      if (novo === "profissional") {
        const existentes = await base44.entities.Profissional.filter({ user_id: user.id });
        if (!existentes.length) {
          await base44.entities.Profissional.create({
            user_id: user.id,
            nome: user.full_name || user.email,
            especialidade: user.especialidade ?? "",
            registro: user.registro_profissional ?? "",
            email: user.email,
            ativo: true,
            status: "pendente",
          });
        }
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
    try {
      await base44.auth.updateMe(form);
      await refresh();
      toast.success("Perfil atualizado.");
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível salvar o perfil.");
    } finally {
      setSalvando(false);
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
            <span className="ml-auto rounded-full bg-primary px-3 py-1 text-[11px] font-semibold capitalize text-primary-foreground">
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
                className={`min-h-[36px] rounded-full px-4 text-xs font-semibold capitalize transition-colors ${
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
            <button type="button" onClick={() => logout()} className={BOTAO_SECUNDARIO}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sair da conta
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}