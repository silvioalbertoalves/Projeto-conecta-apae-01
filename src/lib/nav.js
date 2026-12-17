import {
  LayoutDashboard,
  CalendarDays,
  FileText,
  Pill,
  MessagesSquare,
  CalendarHeart,
  Megaphone,
  User,
  Clock,
  AlertTriangle,
  Building2,
  UserCheck,
  ShieldCheck,
  ScrollText,
  BarChart3,
  FileCheck2,
} from "lucide-react";

export const PATIENT_NAV = [
  { to: "/", label: "Início", icon: LayoutDashboard },
  { to: "/agenda", label: "Minha agenda", icon: CalendarDays },
  { to: "/documentos", label: "Documentos", icon: FileText },
  { to: "/medicamentos", label: "Medicações", icon: Pill },
  { to: "/ouvidoria", label: "Ouvidoria", icon: MessagesSquare },
  { to: "/avisos", label: "Avisos", icon: Megaphone },
  { to: "/calendario", label: "Calendário", icon: CalendarHeart },
  { to: "/perfil", label: "Meu perfil", icon: User },
];

export const PROFESSIONAL_NAV = [
  { to: "/", label: "Início", icon: LayoutDashboard },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/documentos", label: "Solicitações", icon: FileText },
  { to: "/escala", label: "Escalas e horas", icon: Clock },
  { to: "/faltas", label: "Justificar faltas", icon: AlertTriangle },
  { to: "/ouvidoria", label: "Ouvidoria", icon: MessagesSquare },
  { to: "/avisos", label: "Avisos internos", icon: Megaphone },
  { to: "/calendario", label: "Calendário", icon: CalendarHeart },
  { to: "/perfil", label: "Meu perfil", icon: User },
];

export function navFor(role, isAdmin = false) {
  const base = role === "profissional" ? PROFESSIONAL_NAV : PATIENT_NAV;
  if (!isAdmin) return base;
  return [
    base[0],
    { to: "/gestao", label: "Painel de gestão", icon: ShieldCheck },
    { to: "/documentos-emitidos", label: "Documentos emitidos", icon: FileCheck2 },
    { to: "/relatorios", label: "Relatórios", icon: BarChart3 },
    { to: "/central", label: "Central de Regulação", icon: Building2 },
    { to: "/aprovacoes", label: "Aprovações", icon: UserCheck },
    { to: "/auditoria", label: "Auditoria", icon: ScrollText },
    ...base.slice(1),
  ];
}

export const ROLE_LABEL = {
  paciente: "Paciente",
  profissional: "Profissional",
};