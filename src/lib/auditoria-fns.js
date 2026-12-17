import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

const lista = (resposta) => (Array.isArray(resposta) ? resposta : resposta?.items ?? []);
const HORA = 3600 * 1000;
const ACESSO = new Set(["login", "logout", "inatividade", "desbloqueio", "falha"]);

const horaLocal = (ts) =>
  Number(
    new Date(ts).toLocaleString("en-US", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      hour12: false,
    })
  ) % 24;

/**
 * Monta o painel de auditoria: acessos, atividades e os sinais de uso suspeito
 * (tentativas de PIN recusadas, muitos acessos em pouco tempo, volume alto de
 * consultas, acesso de madrugada e exclusões).
 */
export const analisarAuditoria = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Somente a direção acompanha a auditoria."), { status: 403 });
    }

    const servico = context.getBase44().asServiceRole;
    const brutos = lista(
      await servico.entities.AuditLogs.list({ sort: "-created_date", limit: 400 })
    );

    const eventos = brutos
      .map((registro) => {
        const quando = registro.quando || registro.created_date;
        return {
          id: registro.id,
          usuario_id: registro.usuario_id,
          nome: registro.usuario_nome || registro.usuario_email || "Conta",
          email: registro.usuario_email,
          acao: registro.acao ?? "visualizar",
          entidade: registro.entidade,
          detalhe: registro.detalhe,
          quando,
          ts: new Date(quando).getTime(),
        };
      })
      .filter((evento) => Number.isFinite(evento.ts));

    const agora = Date.now();
    const desde24 = agora - 24 * HORA;
    const recentes = eventos.filter((evento) => evento.ts >= desde24);
    const acessos = eventos.filter((evento) => ACESSO.has(evento.acao));
    const atividades = eventos.filter((evento) => !ACESSO.has(evento.acao));

    const porUsuario = new Map();
    recentes.forEach((evento) => {
      if (!porUsuario.has(evento.usuario_id)) porUsuario.set(evento.usuario_id, []);
      porUsuario.get(evento.usuario_id).push(evento);
    });

    const alertas = [];
    porUsuario.forEach((doUsuario) => {
      const nome = doUsuario[0].nome;

      const falhas = doUsuario.filter((evento) => evento.acao === "falha");
      if (falhas.length >= 3) {
        alertas.push({
          nivel: "alto",
          titulo: "Tentativas de desbloqueio recusadas",
          detalhe: `${nome} teve ${falhas.length} tentativas de PIN recusadas nas últimas 24h.`,
          quando: falhas[0].quando,
        });
      }

      const ultimaHora = doUsuario.filter(
        (evento) => evento.acao === "login" && evento.ts >= agora - HORA
      );
      if (ultimaHora.length >= 5) {
        alertas.push({
          nivel: "alto",
          titulo: "Muitos acessos em pouco tempo",
          detalhe: `${nome} entrou ${ultimaHora.length} vezes na última hora.`,
          quando: ultimaHora[0].quando,
        });
      }

      const consultas = doUsuario.filter(
        (evento) => evento.acao === "visualizar" && evento.ts >= agora - HORA
      );
      if (consultas.length >= 20) {
        alertas.push({
          nivel: "medio",
          titulo: "Volume alto de consultas",
          detalhe: `${nome} abriu ${consultas.length} registros na última hora.`,
          quando: consultas[0].quando,
        });
      }
    });

    const madrugada = recentes.filter((evento) => {
      if (!ACESSO.has(evento.acao)) return false;
      const hora = horaLocal(evento.ts);
      return hora >= 0 && hora < 6;
    });
    if (madrugada.length) {
      alertas.push({
        nivel: "medio",
        titulo: "Acesso fora do horário",
        detalhe: `${madrugada.length} acesso(s) entre 0h e 6h nas últimas 24h.`,
        quando: madrugada[0].quando,
      });
    }

    const exclusoes = recentes.filter((evento) => evento.acao === "excluir");
    if (exclusoes.length) {
      alertas.push({
        nivel: "medio",
        titulo: "Exclusões registradas",
        detalhe: `${exclusoes.length} exclusão(ões) nas últimas 24h.`,
        quando: exclusoes[0].quando,
      });
    }

    return {
      totais: {
        acessos24: acessos.filter((evento) => evento.ts >= desde24).length,
        atividades24: recentes.filter((evento) => !ACESSO.has(evento.acao)).length,
        contasAtivas: new Set(recentes.map((evento) => evento.usuario_id)).size,
        falhas24: recentes.filter((evento) => evento.acao === "falha").length,
        alertas: alertas.length,
      },
      alertas,
      acessos: acessos.slice(0, 40),
      atividades: atividades.slice(0, 40),
      porUsuario: Array.from(porUsuario.entries())
        .map(([id, doUsuario]) => ({
          id,
          nome: doUsuario[0].nome,
          email: doUsuario[0].email,
          total: doUsuario.length,
          ultimo: doUsuario[0].quando,
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 6),
    };
  });