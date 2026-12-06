import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import SessionGuard from "@/components/auth/SessionGuard";
import ConsentGate from "@/components/auth/ConsentGate";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <>
      <SessionGuard />
      <ConsentGate />
      <Outlet />
    </>
  );
}