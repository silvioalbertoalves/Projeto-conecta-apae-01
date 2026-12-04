import { cn } from "@/lib/utils";
import { Stethoscope, HeartPulse } from "lucide-react";

const ROLES = [
  { key: "paciente", label: "Paciente", icon: HeartPulse },
  { key: "profissional", label: "Profissional", icon: Stethoscope },
];

export default function RoleSwitch({ role, className, onSelect }) {
  const interativo = typeof onSelect === "function";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-muted/70 p-1",
        className
      )}
      aria-label={`Perfil ativo: ${role === "profissional" ? "Profissional" : "Paciente"}`}
    >
      {ROLES.map(({ key, label, icon: Icon }) => {
        const active = role === key;
        const visual = cn(
          "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
          active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"
        );

        if (!interativo) {
          return (
            <span key={key} className={visual}>
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </span>
          );
        }

        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            disabled={active}
            aria-pressed={active}
            className={cn(visual, !active && "hover:bg-card hover:text-foreground")}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}