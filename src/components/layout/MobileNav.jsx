import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { MoreHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

// Última rota visitada em cada aba, para voltar ao mesmo ponto ao trocar de aba.
const ULTIMA_ROTA = new Map();

// Largura da barra conforme a quantidade de atalhos em destaque.
const COLUNAS = { 4: "grid-cols-4", 5: "grid-cols-5" };

export default function MobileNav({ nav, quick = [] }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const atalhos = quick.length > 0;
  const primary = atalhos ? quick : nav.slice(0, 4);
  const rest = atalhos
    ? nav.filter((item) => !quick.some((atalho) => atalho.to === item.to))
    : nav.slice(4);
  const restActive = rest.some((item) => item.to !== "/" && pathname.startsWith(item.to));
  const colunas = COLUNAS[primary.length + 1] ?? "grid-cols-5";

  useEffect(() => {
    const aba = nav.find((item) => item.to !== "/" && pathname.startsWith(item.to));
    if (aba) ULTIMA_ROTA.set(aba.to, pathname);
  }, [pathname]);

  const rotaLembrada = (to) => (to === "/" ? null : ULTIMA_ROTA.get(to));

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-safe-nav backdrop-blur lg:hidden no-print">
      <ul className={cn("mx-auto grid max-w-lg", colunas)}>
        {primary.map(({ to, label, short, icon: Icon }) => {
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          const lembrada = rotaLembrada(to);
          return (
            <li key={to}>
              <Link
                to={to}
                onClick={(event) => {
                  // Tocar na aba já aberta volta para o início dela.
                  if (active || !lembrada || lembrada === to) return;
                  event.preventDefault();
                  navigate({ href: lembrada });
                }}
                className={cn(
                  "relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2",
                  active ? "text-primary" : "text-muted-foreground",
                  atalhos ? "text-[10px] font-semibold" : "text-[11px] font-medium"
                )}
              >
                {active && (
                  <span
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-apae-yellow"
                    aria-hidden="true"
                  />
                )}
                {atalhos ? (
                  <span
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-lg transition-colors",
                      active ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"
                    )}
                  >
                    <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
                  </span>
                ) : (
                  <Icon className="h-5 w-5" aria-hidden="true" />
                )}
                <span className="truncate">{short ?? label.split(" ")[0]}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex min-h-[58px] w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium",
                  restActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                <span>Mais</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl pb-safe-sheet overscroll-contain-y">
              <SheetHeader>
                <SheetTitle className="text-left font-heading">Mais opções</SheetTitle>
              </SheetHeader>
              <ul className="mt-2 space-y-1">
                {rest.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      onClick={() => setOpen(false)}
                      className="flex min-h-[48px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  );
}