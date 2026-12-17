import { Link } from "@tanstack/react-router";
import { DPO_CONTATO, DPO_NOME } from "@/lib/lgpd";
import PoweredBy from "@/components/layout/PoweredBy";
import LogoApae from "@/components/layout/LogoApae";

// Full-screen card shared by the auth pages; it sets its own color tokens so it stays readable under any theme.
// A tela inicial mostra a logomarca oficial da APAE no lugar do ícone genérico.
export function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <div className="flex h-1.5 w-full shrink-0" aria-hidden="true">
        <span className="h-full w-2/5 bg-apae-blue" />
        <span className="h-full w-1/5 bg-apae-green" />
        <span className="h-full w-1/5 bg-apae-yellow" />
        <span className="h-full w-1/5 bg-apae-orange" />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <LogoApae className="mx-auto mb-4 h-16 w-16 rounded-2xl ring-1 ring-border" />
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-sm">{children}</div>
        {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
        <div className="mt-8 space-y-1 text-center text-xs text-muted-foreground">
          <p>
            <Link to="/privacidade" className="font-medium text-primary hover:underline">
              Política de Privacidade e Termos de Uso
            </Link>
          </p>
          <p>
            Encarregado de Dados (DPO): {DPO_NOME} ·{" "}
            <a href={`mailto:${DPO_CONTATO}`} className="hover:underline">
              {DPO_CONTATO}
            </a>
          </p>
        </div>
      </div>
      </div>
      <PoweredBy />
    </div>
  );
}