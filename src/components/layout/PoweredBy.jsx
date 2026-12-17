// Assinatura discreta exibida no rodapé de todas as páginas.
const LOGO_SHADOW =
  "https://base44.app/api/apps/6b1220a5be5a0ddb022606bb/files/mp/public/6b1220a5be5a0ddb022606bb/7aabdac18caac0f7b5fead674be406af_shadow-master.png";

export default function PoweredBy() {
  return (
    <div className="no-print mt-8 flex flex-col items-center gap-1.5 pb-2">
      <img
        src={LOGO_SHADOW}
        alt="Shadow Master"
        className="h-7 w-7 object-contain opacity-70"
      />
      <p className="text-center text-[10px] font-medium tracking-[0.12em] text-muted-foreground/70">
        Powered by Shadow Master
      </p>
    </div>
  );
}