import { formatarDataHora } from "@/lib/format";
import { preencherModelo } from "@/lib/modelos";
import { Image } from "@/components/ui/image";
import { LOGO_APAE } from "@/lib/brand";

export default function DocumentSheet({ documento }) {
  const assinado = documento.status === "assinado";
  const titulo = documento.tipo === "atestado" ? "ATESTADO" : "DECLARAÇÃO";
  // A data impressa é a da assinatura; só usa a data de hoje enquanto não assinado.
  const dataEmissao = new Date(documento.assinatura_data || Date.now()).toLocaleDateString(
    "pt-BR",
    { timeZone: "America/Sao_Paulo" }
  );
  // Campos automáticos do modelo (paciente, profissional e data) são resolvidos
  // aqui, para o papel timbrado sair sempre preenchido na impressão.
  const conteudo = preencherModelo(documento.conteudo, {
    paciente: documento.paciente_nome,
    profissional: documento.assinatura_nome || documento.profissional_nome,
    data: dataEmissao,
    terapias: documento.terapias,
    finalidade: documento.finalidade,
  });

  return (
    <article className="print-sheet mx-auto w-full max-w-[760px] rounded-2xl border border-border bg-card p-7 text-foreground card-shadow sm:p-12">
      <header className="flex items-center gap-4 border-b border-border pb-6">
        <Image
          src={LOGO_APAE}
          alt="APAE Oeiras"
          fittingType="fit"
          className="h-16 w-16 shrink-0 object-contain"
        />
        <div className="min-w-0 leading-tight">
          <p className="font-display text-[13px] font-extrabold uppercase leading-snug tracking-tight text-primary">
            Associação de Pais e Amigos dos Excepcionais – APAE
          </p>
          <p className="mt-1 text-xs font-semibold uppercase leading-snug tracking-[0.06em] text-muted-foreground">
            Centro Especializado em Reabilitação Física e Intelectual
          </p>
          <p className="mt-1 text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Alina Nunes
          </p>
        </div>
      </header>

      <h1 className="mt-8 text-center font-display text-xl font-extrabold uppercase tracking-[0.22em] text-primary">
        {titulo}
      </h1>

      <dl className="mt-8 space-y-2 text-sm">
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 font-semibold text-muted-foreground">Paciente</dt>
          <dd className="font-medium">{documento.paciente_nome || "—"}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 font-semibold text-muted-foreground">Finalidade</dt>
          <dd className="font-medium">{documento.finalidade || "—"}</dd>
        </div>
        {documento.terapias && (
          <div className="flex gap-2">
            <dt className="w-28 shrink-0 font-semibold text-muted-foreground">Terapias</dt>
            <dd className="font-medium">{documento.terapias}</dd>
          </div>
        )}
      </dl>

      <div className="mt-6 min-h-[160px] border-t border-border pt-6 text-sm leading-relaxed">
        {conteudo ? (
          <p className="whitespace-pre-line">{conteudo}</p>
        ) : (
          <p className="italic text-muted-foreground">Conteúdo a ser redigido pelo profissional responsável.</p>
        )}
      </div>

      <p className="mt-8 text-right text-sm">Oeiras-PI, {dataEmissao}</p>

      <div className="mt-12 flex flex-col items-center">
        <div className="w-72 border-t border-border" />
        <p className="mt-2 font-heading text-sm font-bold">
          {documento.assinatura_nome || documento.profissional_nome || "Profissional responsável"}
        </p>
        <p className="text-xs text-muted-foreground">
          {documento.profissional_nome || "Profissional da APAE Oeiras"}
        </p>
        {documento.assinatura_registro && (
          <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">
            Registro profissional: {documento.assinatura_registro}
          </p>
        )}
        {assinado ? (
          <p className="mt-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            Assinado digitalmente · {formatarDataHora(documento.assinatura_data)}
          </p>
        ) : (
          <p className="mt-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            Aguardando assinatura digital
          </p>
        )}
      </div>

      <footer className="mt-10 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
        <p>Avenida José Tapety, s/n, Centro, Oeiras – PI. · CNPJ 07.681.885.0001-80 · CNES: 7520999</p>
        <div className="mt-1 flex items-center justify-between gap-3 text-muted-foreground/80">
          <span>Emissão exclusiva para impressão direta (Wi-Fi). Não é permitido baixar este arquivo.</span>
          <span className="shrink-0 font-mono">#{String(documento.id ?? "").slice(0, 8)}</span>
        </div>
      </footer>
    </article>
  );
}