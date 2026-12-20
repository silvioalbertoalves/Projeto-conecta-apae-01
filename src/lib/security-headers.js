import { createMiddleware } from "@tanstack/react-start";

// Cabeçalhos de segurança aplicados a toda resposta do servidor: páginas, rotas de
// API e funções. O CSP libera o que o app realmente usa (scripts e estilos do Vite,
// fontes próprias, imagens do storage) e fecha o que não usa: plugins, troca de base
// e incorporação por sites de terceiros.
const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  // O app é exibido dentro do editor da plataforma; outros sites não podem embutir.
  "frame-ancestors 'self' https://base44.com https://*.base44.com https://*.base44.app https://*.base44.dev",
  // Sem `https:` genérico: só as origens que o app realmente usa.
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.base44.com https://*.base44.app https://cdn.tailwindcss.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://media.base44.com https://static.wixstatic.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.base44.com https://*.base44.app wss://*.base44.com wss://*.base44.app",
  "frame-src 'self' https://*.base44.com https://*.base44.app",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
].join("; ");

export const CABECALHOS = {
  "Content-Security-Policy": CSP,
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(self), geolocation=(self), microphone=(self), payment=()",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "X-Permitted-Cross-Domain-Policies": "none",
};

function comCabecalhos(response) {
  if (!response) return response;
  const headers = new Headers(response.headers);
  for (const [nome, valor] of Object.entries(CABECALHOS)) {
    if (!headers.has(nome)) headers.set(nome, valor);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const securityHeaders = createMiddleware({ type: "request" }).server(async ({ next }) => {
  const resultado = await next();
  if (resultado instanceof Response) return comCabecalhos(resultado);
  return { ...resultado, response: comCabecalhos(resultado.response) };
});