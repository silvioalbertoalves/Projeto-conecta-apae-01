import { Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { Image } from "@/components/ui/image";
import { APP_NAME, APP_TAGLINE, LOGO_APAE } from "@/lib/brand";
import { useAuth } from "@/lib/AuthContext";
import { navFor, ROLE_LABEL } from "@/lib/nav";
import RoleSwitch from "./RoleSwitch";
import SideRail from "./SideRail";
import MobileNav from "./MobileNav";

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
  const { user: authUser, logout } = useAuth();
  const nav = navFor(role, authUser?.role === "admin");
  const nome = user?.full_name || user?.email || "Paciente";
  const roleLabel = ROLE_LABEL[role] ?? "Paciente";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur no-print">
        <div className="flex h-1 w-full" aria-hidden="true">
          <span className="h-full w-3/4 bg-apae-blue" />
          <span className="h-full w-1/4 bg-apae-yellow" />
        </div>
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <Image
              src={LOGO_APAE}
              alt={APP_NAME}
              fittingType="fit"
              className="h-9 w-9 shrink-0 object-contain"
            />
            <span className="flex min-w-0 flex-col leading-none">
              <span className="truncate font-display text-[15px] font-extrabold tracking-tight text-primary sm:text-[17px]">
                {APP_NAME}
              </span>
              <span className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                {APP_TAGLINE}
              </span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <RoleSwitch role={role} className="hidden md:flex" />
            <div className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-1 sm:pr-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-bold text-primary">
                {initials(nome)}
              </span>
              <span className="hidden min-w-0 leading-tight sm:block">
                <span className="block max-w-[140px] truncate text-xs font-semibold text-foreground">
                  {nome}
                </span>
                <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">
                  {roleLabel}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="grid h-10 w-10 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Sair da conta"
            >
              <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-6">
        <SideRail nav={nav} extra={railExtra} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <MobileNav nav={nav} />
    </div>
  );
}