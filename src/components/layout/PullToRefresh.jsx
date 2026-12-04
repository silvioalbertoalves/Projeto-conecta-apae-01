import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const LIMITE = 64;

// Puxar para atualizar: só em telas de toque, só com a página no topo e nunca
// dentro de folhas, diálogos ou popovers.
export default function PullToRefresh({ children, className }) {
  const queryClient = useQueryClient();
  const [distancia, setDistancia] = useState(0);
  const [atualizando, setAtualizando] = useState(false);
  const inicio = useRef(null);
  const ativo = useRef(false);

  const podeIniciar = (event) => {
    if (atualizando || typeof window === "undefined") return false;
    if (!window.matchMedia("(pointer: coarse)").matches) return false;
    if (window.scrollY > 0) return false;
    if (event.touches.length !== 1) return false;
    const alvo = event.target;
    const bloqueado = alvo?.closest?.(
      '[role="dialog"], [data-vaul-drawer], [data-radix-popper-content-wrapper], [role="listbox"]'
    );
    return !bloqueado;
  };

  const aoTocar = (event) => {
    if (!podeIniciar(event)) {
      ativo.current = false;
      inicio.current = null;
      return;
    }
    ativo.current = true;
    inicio.current = event.touches[0].clientY;
  };

  const aoMover = (event) => {
    if (!ativo.current || inicio.current == null) return;
    const delta = event.touches[0].clientY - inicio.current;
    if (delta <= 0 || window.scrollY > 0) {
      setDistancia(0);
      return;
    }
    setDistancia(Math.min(delta * 0.5, LIMITE + 16));
  };

  const aoSoltar = async () => {
    ativo.current = false;
    inicio.current = null;
    if (distancia < LIMITE) {
      setDistancia(0);
      return;
    }
    setAtualizando(true);
    setDistancia(LIMITE);
    try {
      await queryClient.invalidateQueries();
    } finally {
      setAtualizando(false);
      setDistancia(0);
    }
  };

  const visivel = distancia > 0 || atualizando;

  return (
    <div
      className={cn("relative", className)}
      onTouchStart={aoTocar}
      onTouchMove={aoMover}
      onTouchEnd={aoSoltar}
      onTouchCancel={aoSoltar}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-11 items-center justify-center"
        style={{
          transform: `translateY(${atualizando ? 0 : distancia - 44}px)`,
          opacity: visivel ? 1 : 0,
          transition: "transform 160ms ease-out, opacity 160ms ease-out",
        }}
        aria-hidden="true"
      >
        {atualizando ? (
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        ) : (
          <ArrowDown
            className="h-5 w-5 text-muted-foreground"
            style={{ transform: `rotate(${Math.min(distancia / LIMITE, 1) * 180}deg)` }}
          />
        )}
      </div>
      <div
        style={{
          transform: distancia ? `translateY(${distancia}px)` : undefined,
          transition: "transform 160ms ease-out",
        }}
      >
        {children}
      </div>
    </div>
  );
}