import { Link, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

// A tela de erro mostra uma mensagem genérica: o detalhe técnico vai para o log
// e para o console, nunca para o visitante.
export function DefaultCatchBoundary({ error }) {
  const router = useRouter();

  if (typeof window !== "undefined") {
    try {
      console.error(
        JSON.stringify({ evento: "erro_tela", mensagem: error?.message ?? String(error) })
      );
    } catch {
      console.error("erro_tela");
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 py-24 text-center">
      <div>
        <h1 className="font-display text-xl font-extrabold text-foreground">
          Não foi possível abrir esta página
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tente novamente. Se o problema continuar, avise a direção da APAE.
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => router.invalidate()}>
          Tentar novamente
        </Button>
        <Button asChild>
          <Link to="/">Ir para o início</Link>
        </Button>
      </div>
    </div>
  );
}