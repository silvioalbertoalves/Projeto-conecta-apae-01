import { createStart } from "@tanstack/react-start";
import { authMiddleware, base44RequestMiddleware } from "@/lib/auth-middleware";
import { errorCaptureFunctionMiddleware, errorCaptureRequestMiddleware } from "@/lib/error-capture";
import { securityHeaders } from "@/lib/security-headers";

// Every server function and server route gets `context.getBase44()`, acting as the visitor.
// Error capture goes first, so it sees what the other middlewares and the handlers throw.
// Os cabeçalhos de segurança entram logo depois, valendo para páginas, rotas e funções.
export const startInstance = createStart(() => ({
  requestMiddleware: [errorCaptureRequestMiddleware, securityHeaders, base44RequestMiddleware],
  functionMiddleware: [errorCaptureFunctionMiddleware, authMiddleware],
}));