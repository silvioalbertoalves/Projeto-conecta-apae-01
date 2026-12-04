import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import OnboardingForm from "./OnboardingForm";
import AguardandoAprovacao from "./AguardandoAprovacao";

// Decide a tela de entrada de quem ainda não escolheu perfil:
// sem cadastro profissional mostra o formulário; com cadastro, mostra a situação da aprovação.
export default function EntradaPerfil() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: registros = [], isLoading } = useQuery({
    queryKey: ["profissional", user?.id],
    queryFn: async () => {
      const resposta = await base44.entities.Profissional.filter({ user_id: user.id });
      return Array.isArray(resposta) ? resposta : resposta?.items ?? [];
    },
    enabled: !!user?.id,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  const registro = registros[0];
  if (!registro) return <OnboardingForm />;

  return (
    <AguardandoAprovacao
      registro={registro}
      onVerificar={() =>
        queryClient.invalidateQueries({ queryKey: ["profissional", user?.id] })
      }
    />
  );
}