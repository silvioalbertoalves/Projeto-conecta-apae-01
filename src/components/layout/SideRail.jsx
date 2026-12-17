import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export default function SideRail({ nav, extra, quick = [] }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const ativo = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
  // Os atalhos em destaque não se repetem na lista comum.
  const restante = quick.length
    ? nav.filter((item) => !quick.some((atalho) => atalho.to === item.to))
    : nav;

  return (
    <aside className="hidden w-[280px] shrink-0 lg:block no-print">
      <div className="sticky top-[88px] space-y-4">
        {quick.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-3 card-shadow">
            <h2 className="px-1 pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Acesso rápido
            </h2>
            <ul className="grid grid-cols-2 gap-2">
              {quick.map(({ to, label, short, icon: Icon }) => {
                const active = ativo(to);
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      className={cn(
                        "flex h-full flex-col justify-between gap-3 rounded-xl border p-3 transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted"
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span className="text-xs font-bold leading-tight">{short ?? label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <nav className="rounded-2xl border border-border bg-card p-2 card-shadow">
          <ul className="space-y-0.5">
            {restante.map(({ to, label, icon: Icon }) => {
              const active = ativo(to);
              return (
                <li key={to}>
                  <Link
                    to={to}
                    className={cn(
                      "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-apae-yellow"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {extra}
      </div>
    </aside>
  );
}