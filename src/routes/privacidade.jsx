import { createFileRoute } from "@tanstack/react-router";
import {
  DPO_CONTATO,
  DPO_NOME,
  INSTITUICAO,
  POLITICA_ATUALIZADA_EM,
  POLITICA_VERSAO,
} from "@/lib/lgpd";
import PoweredBy from "@/components/layout/PoweredBy";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Termos de Uso e Política de Privacidade · Conecta Apae Oeiras" },
      {
        name: "description",
        content:
          "Termos de Uso e Política de Privacidade do Conecta Apae Oeiras, com o contato do Encarregado de Dados (DPO).",
      },
    ],
  }),
  component: PrivacidadePage,
});

function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-3xl space-y-8">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
            {INSTITUICAO}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Termos de Uso e Política de Privacidade
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Versão {POLITICA_VERSAO} · atualizada em {POLITICA_ATUALIZADA_EM}
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-bold">1. Termos de Uso</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            O Conecta Apae Oeiras é destinado a pacientes, profissionais e gestores da APAE
            Oeiras. Cada pessoa acessa apenas o que o seu perfil permite: pacientes veem os
            próprios atendimentos, documentos e medicações; profissionais veem os registros dos
            pacientes que atendem; a gestão acompanha a unidade. A conta é pessoal e
            intransferível, e o acesso pode ser encerrado em caso de uso indevido.
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            As informações clínicas registradas não substituem a avaliação presencial dos
            profissionais responsáveis. Dados de cadastro devem ser mantidos corretos e
            atualizados pelo próprio usuário.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-bold">2. Dados coletados</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Coletamos apenas o necessário para o atendimento: nome, e-mail, telefone, data de
            nascimento, contato de emergência, informações de saúde declaradas pelo próprio
            usuário, agendamentos, documentos emitidos, medicações, manifestações de ouvidoria e
            registros de frequência dos profissionais.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-bold">3. Finalidade e base legal</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Os dados são tratados para prestar atendimento e acompanhamento, emitir documentos,
            organizar a agenda da unidade, cumprir obrigações legais e manter a segurança da
            informação. O tratamento se apoia no consentimento do titular, na tutela da saúde por
            profissionais habilitados e no cumprimento de obrigação legal, conforme a Lei
            13.709/2018 (LGPD).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-bold">4. Compartilhamento</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Os dados não são vendidos nem cedidos para publicidade. O acesso é restrito aos
            profissionais envolvidos no atendimento e à gestão da unidade. Manifestações da
            ouvidoria são encaminhadas ao supervisor geral.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-bold">5. Segurança</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Toda a plataforma exige autenticação. O acesso é separado por perfil, as senhas são
            tratadas pela plataforma, as sessões são encerradas após 20 minutos de inatividade e
            as ações sobre dados de pacientes ficam registradas em uma trilha de auditoria
            acessível apenas à gestão.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-bold">6. Direitos do titular</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Você pode consultar e corrigir seus dados em "Meu perfil", solicitar informações
            sobre o tratamento, revogar o consentimento e excluir definitivamente a sua conta e os
            registros ligados a ela pela própria plataforma.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-bold">7. Encarregado de Dados (DPO)</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Para exercer seus direitos ou esclarecer dúvidas sobre privacidade, fale com o
            Encarregado de Dados da {INSTITUICAO}, {DPO_NOME}:{" "}
            <a href={`mailto:${DPO_CONTATO}`} className="font-semibold text-primary hover:underline">
              {DPO_CONTATO}
            </a>
            .
          </p>
        </section>

        <footer className="border-t border-border pt-4 text-xs text-muted-foreground">
          {INSTITUICAO} · Conecta Apae Oeiras · Versão {POLITICA_VERSAO}
        </footer>
      </div>
      <PoweredBy />
    </div>
  );
}