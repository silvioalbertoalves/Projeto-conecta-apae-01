import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion, useReducedMotion } from "framer-motion";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { definirPerfil } from "@/lib/server-fns";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import LogoApae from "./LogoApae";
import PoweredBy from "./PoweredBy";
import { useAuth } from "@/lib/AuthContext";
import useSair from "@/hooks/useSair";
import { navFor, quickNavFor, ROLE_LABEL } from "@/lib/nav";
import PullToRefresh from "./PullToRefresh";
import RoleSwitch from "./RoleSwitch";
import SideRail from "./SideRail";
import MobileNav from "./MobileNav";
import AppLock from "@/components/seguranca/AppLock";
import useBloqueio from "@/hooks/useBloqueio";

function initials(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function AppShell({ role = "paciente", user, railExtra, children }) {
  const { user: authUser, refresh } = useAuth();
  const sair = useSair();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const reduzirMovimento = useReducedMotion();
  const navigate = useNavigate();
  const trocarPerfil = useServerFn(definirPerfil);
  const [trocando, setTrocando] = useState(false);
  const ehDono = authUser?.role === "admin";
  const nav = navFor(role, ehDono);
  const quick = quickNavFor(role);
  const nome = user?.full_name || user?.email || "Paciente";
  const roleLabel = ROLE_LABEL[role] ?? "Paciente";
  // Bloqueio do aparelho (PIN ou biometria) configurado pelo próprio usuário.
  const bloqueio = useBloqueio(authUser);

  // Dono/administrador alterna entre paciente e profissional sem depender de aprovação.
  const selecionarPerfil = async (novo) => {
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
    <div className="min-h-screen bg-background">
      {bloqueio.travado && <AppLock bloqueio={bloqueio} />}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 pt-safe backdrop-blur no-print">
        <div className="flex h-1.5 w-full" aria-hidden="true">
          <span className="h-full w-2/5 bg-apae-blue" />
          <span className="h-full w-1/5 bg-apae-green" />
          <span className="h-full w-1/5 bg-apae-yellow" />
          <span className="h-full w-1/5 bg-apae-orange" />
        </div>
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <LogoApae className="h-11 w-11 rounded-lg" />
            <span className="flex min-w-0 flex-col leading-none">
              <span className="truncate font-display text-[15px] font-extrabold tracking-tight text-primary sm:text-[17px]">
                {APP_NAME}
              </span>
              <span className="mt-0.5 truncate text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                {APP_TAGLINE}
              </span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <RoleSwitch
              role={role}
              className="hidden md:flex"
              onSelect={ehDono ? selecionarPerfil : undefined}
            />
            <Link
              to="/perfil"
              aria-label="Abrir meu perfil"
              className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-1 transition-colors hover:bg-muted sm:pr-3"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-bold text-primary">
                {initials(nome)}
              </span>
              <span className="hidden min-w-0 leading-tight sm:block">
                <span className="block max-w-[140px] truncate text-xs font-semibold text-foreground">
                  {nome}
                </span>
                <span className="block text-xs uppercase tracking-wide text-muted-foreground">
                  {roleLabel}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => sair()}
              className="grid h-11 w-11 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:h-10 sm:w-10"
              aria-label="Sair da conta"
            >
              <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-6 pb-28 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-5 sm:px-6 lg:pb-12 lg:pt-6">
        <SideRail nav={nav} extra={railExtra} quick={quick} />
        <PullToRefresh className="min-w-0 flex-1">
          <motion.main
            key={pathname}
            initial={reduzirMovimento ? false : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={reduzirMovimento ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }}
            className="min-w-0"
          >
            {children}
          </motion.main>
          <PoweredBy />
        </PullToRefresh>
      </div>

      <MobileNav nav={nav} quick={quick} />
    </div>
  );
}