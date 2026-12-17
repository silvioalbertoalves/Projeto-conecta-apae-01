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
  Stethoscope,
  FilePlus2,
  ClipboardList,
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
  { to: "/prontuarios", label: "Prontuários", icon: ClipboardList },
  { to: "/documentos", label: "Solicitações", icon: FileText },
  { to: "/cid", label: "Consulta CID", icon: Stethoscope },
  { to: "/escala", label: "Escalas e horas", icon: Clock },
  { to: "/faltas", label: "Justificar faltas", icon: AlertTriangle },
  { to: "/ouvidoria", label: "Ouvidoria", icon: MessagesSquare },
  { to: "/avisos", label: "Avisos internos", icon: Megaphone },
  { to: "/calendario", label: "Calendário", icon: CalendarHeart },
  { to: "/perfil", label: "Meu perfil", icon: User },
];

// Atalhos que ficam em destaque na barra do profissional: um toque em cada.
export const PROFESSIONAL_QUICK = [
  { to: "/escala", label: "Escala", short: "Escala", icon: Clock },
  { to: "/prontuarios", label: "Prontuários", short: "Prontuário", icon: ClipboardList },
  { to: "/cid", label: "Consulta CID", short: "CID", icon: Stethoscope },
  { to: "/documentos", label: "Emissão de documentos", short: "Documentos", icon: FilePlus2 },
];

export function quickNavFor(role) {
  return role === "profissional" ? PROFESSIONAL_QUICK : [];
}

export function navFor(role, isAdmin = false) {
  const base = role === "profissional" ? PROFESSIONAL_NAV : PATIENT_NAV;
  if (!isAdmin) return base;
  const gestao = [
    { to: "/gestao", label: "Painel de gestão", icon: ShieldCheck },
    { to: "/documentos-emitidos", label: "Documentos emitidos", icon: FileCheck2 },
    { to: "/relatorios", label: "Relatórios", icon: BarChart3 },
    { to: "/central", label: "Central de Regulação", icon: Building2 },
    { to: "/aprovacoes", label: "Aprovações", icon: UserCheck },
    { to: "/auditoria", label: "Auditoria", icon: ScrollText },
    { to: "/cid", label: "Consulta CID", icon: Stethoscope },
  ];
  // A direção vê a consulta CID mesmo no perfil de paciente, sem repetir o item.
  const vistos = new Set(gestao.map((item) => item.to));
  return [base[0], ...gestao, ...base.slice(1).filter((item) => !vistos.has(item.to))];
}

export const ROLE_LABEL = {
  paciente: "Paciente",
  profissional: "Profissional",
};