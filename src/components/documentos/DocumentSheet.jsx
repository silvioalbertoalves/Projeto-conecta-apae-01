import { formatarDataHora, formatarDataLonga } from "@/lib/format";

export default function DocumentSheet({ documento }) {
  const assinado = documento.status === "assinado";
  const titulo = documento.tipo === "atestado" ? "ATESTADO" : "DECLARAÇÃO";

  return (
    <article className="print-sheet mx-auto w-full max-w-[760px] rounded-2xl border border-border bg-white p-7 text-slate-900 card-shadow sm:p-12">
      <header className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#0F2942] text-sm font-extrabold text-white">
            AP
          </span>
          <div className="leading-tight">
            <p className="font-display text-lg font-extrabold tracking-tight text-[#0F2942]">APAEPI</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
              Associação de Assistência e Pesquisa
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Oeiras · CNPJ 00.000.000/0001-00 · contato@apaepi.org
            </p>
          </div>
        </div>
        <div className="text-right text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          Documento
          <br />
          eletrônico
        </div>
      </header>

      <h1 className="mt-8 text-center font-display text-xl font-extrabold uppercase tracking-[0.22em] text-[#0F2942]">
        {titulo}
      </h1>

      <dl className="mt-8 space-y-2 text-sm">
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 font-semibold text-slate-500">Paciente</dt>
          <dd className="font-medium">{documento.paciente_nome || "—"}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 font-semibold text-slate-500">Finalidade</dt>
          <dd className="font-medium">{documento.finalidade || "—"}</dd>
        </div>
        {documento.terapias && (
          <div className="flex gap-2">
            <dt className="w-28 shrink-0 font-semibold text-slate-500">Terapias</dt>
            <dd className="font-medium">{documento.terapias}</dd>
          </div>
        )}
      </dl>

      <div className="mt-6 min-h-[160px] border-t border-slate-200 pt-6 text-sm leading-relaxed">
        {documento.conteudo ? (
          <p className="whitespace-pre-line">{documento.conteudo}</p>
        ) : (
          <p className="italic text-slate-400">Conteúdo a ser redigido pelo profissional responsável.</p>
        )}
      </div>

      <p className="mt-8 text-right text-sm">
        {formatarDataLonga(new Date().toISOString().slice(0, 10))}
      </p>

      <div className="mt-12 flex flex-col items-center">
        <div className="h-px w-72 bg-slate-300" />
        <p className="mt-2 font-heading text-sm font-bold">
          {documento.assinatura_nome || documento.profissional_nome || "Profissional responsável"}
        </p>
        <p className="text-[11px] text-slate-500">
          {documento.profissional_nome || "Profissional da APAEPI"}
        </p>
        {assinado ? (
          <p className="mt-2 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-700">
            Assinado digitalmente · gov.br · {formatarDataHora(documento.assinatura_data)}
          </p>
        ) : (
          <p className="mt-2 rounded-full bg-amber-50 px-3 py-1 text-[10px] font-semibold text-amber-700">
            Aguardando assinatura digital
          </p>
        )}
      </div>

      <footer className="mt-10 flex items-center justify-between gap-3 border-t border-slate-200 pt-4 text-[10px] text-slate-400">
        <span>Emissão exclusiva para impressão direta (Wi-Fi). Não é permitido baixar este arquivo.</span>
        <span className="shrink-0 font-mono">#{String(documento.id ?? "").slice(0, 8)}</span>
      </footer>
    </article>
  );
}