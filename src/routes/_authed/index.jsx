import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import AppShell from "@/components/layout/AppShell";
import OnboardingForm from "@/components/onboarding/OnboardingForm";
import PatientDashboard from "@/components/dashboard/PatientDashboard";
import ProfessionalDashboard from "@/components/dashboard/ProfessionalDashboard";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Início · Conecta Apae Oeiras" }] }),
  component: HomePage,
});

function HomePage() {
  const { user: doContexto } = Route.useRouteContext();
  const { user: aoVivo, isLoadingAuth } = useAuth();
  const user = aoVivo ?? doContexto;

  if (isLoadingAuth && !aoVivo) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (!user?.tipo) return <OnboardingForm />;

  const role = user.tipo === "profissional" ? "profissional" : "paciente";

  return (
    <AppShell role={role} user={user}>
      {role === "profissional" ? (
        <ProfessionalDashboard user={user} />
      ) : (
        <PatientDashboard user={user} />
      )}
    </AppShell>
  );
}