import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export default function SideRail({ nav, extra }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <aside className="hidden w-[280px] shrink-0 lg:block no-print">
      <div className="sticky top-[88px] space-y-4">
        <nav className="rounded-2xl border border-border bg-card p-2 card-shadow">
          <ul className="space-y-0.5">
            {nav.map(({ to, label, icon: Icon }) => {
              const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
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