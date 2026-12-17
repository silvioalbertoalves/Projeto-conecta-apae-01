import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { definirPerfil } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
import RoleSwitch from "@/components/layout/RoleSwitch";

// A direção usa tanto o portal do paciente quanto o do profissional.
export default function AcessoPerfis({ role }) {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const trocarPerfil = useServerFn(definirPerfil);
  const [trocando, setTrocando] = useState(false);

  const selecionar = async (novo) => {
    if (novo === role || trocando) return;
    setTrocando(true);
    try {
      await trocarPerfil({ data: { tipo: novo } });
      await refresh();
      toast.success(
        novo === "profissional"
          ? "Agora você está no perfil profissional."
          : "Agora você está no perfil paciente."
      );
      navigate({ to: "/" });
    } catch (error) {
      toast.error(error?.message ?? "Não foi possível trocar o perfil.");
    } finally {
      setTrocando(false);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-4 card-shadow">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
        Perfil ativo
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        A direção tem acesso às funções de gestão e também a todas as funções dos funcionários.
        Troque de perfil para usar o portal do paciente ou o do profissional.
      </p>
      <div className="mt-3">
        <RoleSwitch role={role} onSelect={selecionar} />
      </div>
    </section>
  );
}