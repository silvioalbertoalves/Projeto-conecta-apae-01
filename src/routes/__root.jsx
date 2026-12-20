import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { ThemeProvider } from "next-themes";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { Base44Scripts } from "base44:document";
import { CABECALHOS } from "@/lib/security-headers";
import appCss from "@/index.css?url";
// Fontes servidas pelo próprio app: sem depender do Google Fonts em tempo de execução.
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";

export const Route = createRootRoute({
  // Cabeçalhos de segurança (CSP, HSTS, XFO, CTO, Referrer-Policy, Permissions-Policy)
  // também no documento HTML. As rotas de API recebem os mesmos valores pelo
  // middleware global, para que nenhuma resposta saia sem eles.
  headers: () => CABECALHOS,
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Conecta Apae Oeiras" },
      {
        name: "description",
        content:
          "Conecta Apae Oeiras: agendamentos, documentos, medicações e avisos da APAE Oeiras.",
      },
    ],
    // No icon link: the platform adds the app's logo when serving.
    links: [
      { rel: "stylesheet", href: appCss },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

// O sistema usa sempre o tema claro, na identidade visual da APAE.
function RootComponent() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      forcedTheme="light"
      enableSystem={false}
      enableColorScheme
      disableTransitionOnChange
    >
      <AuthProvider>
        <Outlet />
        <Toaster theme="light" />
      </AuthProvider>
    </ThemeProvider>
  );
}

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      {/* data-react-root: the builder's preview bridge looks for #root and falls back to this. */}
      <body data-react-root="true">
        {children}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}