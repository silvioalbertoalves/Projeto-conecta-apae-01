import { AlertTriangle } from "lucide-react";

export default function AlertsBanner({ alerts = [] }) {
  if (!alerts.length) return null;

  return (
    <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-destructive">
            Aviso importante
          </p>
          {alerts.map((alert) => (
            <p key={alert.text} className="text-sm text-foreground">
              {alert.text}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}