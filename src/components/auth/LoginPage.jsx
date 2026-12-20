import { Lock, LogIn, Mail } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { authQuery } from "@/lib/AuthContext";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { loginWithMfa } from "@/lib/authMfa";
import { safeReturnTo } from "@/lib/authReturnTo";

// The /login page. ?returnTo= (or the platform's ?from_url=) is where the visitor
// goes after signing in — the login gate and the MCP consent page send people here with it.
export function LoginPage() {
  const returnTo = safeReturnTo();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  // Freio local contra tentativa em série: cinco erros seguidos bloqueiam a tela
  // por cinco minutos. A defesa definitiva é do servidor de autenticação.
  const falhasRef = useRef(0);
  const bloqueadoAteRef = useRef(0);

  async function submit(e) {
    e.preventDefault();
    if (Date.now() < bloqueadoAteRef.current) {
      setError("Muitas tentativas seguidas. Aguarde cinco minutos e tente novamente.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const result = await loginWithMfa(email, password);
      if (result.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      if (!result.access_token) {
        throw new Error("Não foi possível iniciar a sessão. Tente novamente.");
      }
      // Confirma a sessão antes de sair da tela: sem isso, uma sessão não
      // reconhecida devolvia a pessoa ao login sem nenhuma explicação.
      const user = await base44.auth.me();
      queryClient.setQueryData(authQuery.queryKey, { user, error: null });
      // Navegação interna, sem recarregar a página: a sessão recém-aberta segue
      // valendo mesmo quando o navegador não guarda o token entre recargas.
      navigate({ href: returnTo });
    } catch {
      // Mensagem sempre genérica: não confirma se o e-mail existe nem o motivo real.
      falhasRef.current += 1;
      if (falhasRef.current >= 5) {
        falhasRef.current = 0;
        bloqueadoAteRef.current = Date.now() + 5 * 60_000;
        setError("Muitas tentativas seguidas. Aguarde cinco minutos e tente novamente.");
      } else {
        setError("Não foi possível entrar. Verifique o e-mail e a senha e tente novamente.");
      }
      setBusy(false);
    }
  }

  // The second sign-in step (authenticator app or text message) replaces the whole page.
  if (mfaChallenge) return <MfaScreen><MfaFlow challenge={mfaChallenge} returnTo={returnTo} /></MfaScreen>;

  return (
    <AuthLayout icon={LogIn} title="Bem-vindo de volta" subtitle="Acesse sua conta">
      <GoogleButton returnTo={returnTo} onError={setError} />
      <OrDivider />
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">E-mail</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-email" type="email" autoComplete="email" autoFocus placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Senha</Label>
            <AuthLink to="/forgot-password" returnTo={returnTo} className="text-xs text-primary hover:underline">
              Esqueci minha senha
            </AuthLink>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Entrando...">
          Entrar
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        O acesso é liberado pela direção da APAE. Se você é profissional da rede e ainda não tem
        conta, procure a direção para receber o convite.
      </p>
    </AuthLayout>
  );
}