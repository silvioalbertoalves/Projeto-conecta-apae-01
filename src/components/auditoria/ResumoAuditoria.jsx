const CARDS = [
  { chave: "acessos24", rotulo: "Acessos (24h)" },
  { chave: "atividades24", rotulo: "Atividades (24h)" },
  { chave: "contasAtivas", rotulo: "Contas com acesso" },
  { chave: "falhas24", rotulo: "Tentativas recusadas" },
];

export default function ResumoAuditoria({ totais }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {CARDS.map(({ chave, rotulo }) => (
        <div key={chave} className="rounded-2xl border border-border bg-card p-4 card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {rotulo}
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground">
            {totais?.[chave] ?? 0}
          </p>
        </div>
      ))}
    </div>
  );
}