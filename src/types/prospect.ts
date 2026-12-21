import type { Timestamp } from "firebase/firestore";

export const PROSPECT_LIMITS = {
  ownerId: 128,
  businessName: 120,
  contactName: 100,
  location: 100,
  channelHandle: 160,
  demoUrl: 300,
  currentWebUrl: 300,
  estimatedValueMax: 10_000_000,
  lostReason: 120,
  dateLength: 10,
  notes: 1500,
} as const;

export const DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})?$/;
export const URL_PATTERN = /^https?:\/\/.+/;

export const CHANNELS = ["WhatsApp", "Instagram", "Email"] as const;
export type ProspectChannel = (typeof CHANNELS)[number];

export const INDUSTRY = [
  "Turismo",
  "Mascotas",
  "Construcción",
  "Gastronomía",
  "Bienes Raises",
  "Comercio",
  "Otros",
] as const;
export type ProspectIndustry = (typeof INDUSTRY)[number];

export const STATUSES = [
  "Por contactar",
  "Contactado",
  "Respondió",
  "Demo enviada",
  "Propuesta enviada",
  "Cliente",
  "No interesado",
] as const;
export type ProspectStatus = (typeof STATUSES)[number];

export const LOST_REASONS = [
  "Sin respuesta",
  "Precio / presupuesto",
  "Ya tiene web",
  "No es el momento",
  "No ve valor",
  "Otro",
] as const;

export interface StatusMeta {
  value: ProspectStatus;
  shortLabel: string;
  description: string;
  color: string;
  bg: string;
  border: string;
}

export const STATUS_META: Record<ProspectStatus, StatusMeta> = {
  "Por contactar": {
    value: "Por contactar",
    shortLabel: "Por contactar",
    description: "Pendiente de primer mensaje",
    color: "#94a3b8",
    bg: "rgba(148, 163, 184, 0.12)",
    border: "rgba(148, 163, 184, 0.3)",
  },
  Contactado: {
    value: "Contactado",
    shortLabel: "Contactado",
    description: "Primer mensaje enviado",
    color: "#60a5fa",
    bg: "rgba(96, 165, 250, 0.12)",
    border: "rgba(96, 165, 250, 0.35)",
  },
  Respondió: {
    value: "Respondió",
    shortLabel: "Respondió",
    description: "Hubo intercambio inicial",
    color: "#22d3ee",
    bg: "rgba(34, 211, 238, 0.12)",
    border: "rgba(34, 211, 238, 0.35)",
  },
  "Demo enviada": {
    value: "Demo enviada",
    shortLabel: "Demo enviada",
    description: "En evaluación de la demo",
    color: "#fbbf24",
    bg: "rgba(251, 191, 36, 0.12)",
    border: "rgba(251, 191, 36, 0.38)",
  },
  "Propuesta enviada": {
    value: "Propuesta enviada",
    shortLabel: "Propuesta",
    description: "Negociando presupuesto",
    color: "#fb923c",
    bg: "rgba(251, 146, 60, 0.13)",
    border: "rgba(251, 146, 60, 0.4)",
  },
  Cliente: {
    value: "Cliente",
    shortLabel: "Cliente",
    description: "Cerrado ganado",
    color: "#34d399",
    bg: "rgba(52, 211, 153, 0.12)",
    border: "rgba(52, 211, 153, 0.38)",
  },
  "No interesado": {
    value: "No interesado",
    shortLabel: "Descartado",
    description: "Sin interés / descartado",
    color: "#f87171",
    bg: "rgba(248, 113, 113, 0.11)",
    border: "rgba(248, 113, 113, 0.32)",
  },
};

export interface Prospect {
  id: string;
  ownerId: string;
  businessName: string;
  industry: ProspectIndustry;
  contactName: string;
  location: string;
  channel: ProspectChannel;
  channelHandle: string;
  status: ProspectStatus;
  demoUrl: string;
  currentWebUrl: string;
  estimatedValue: number;
  lostReason: string;
  lastContactAt: string;
  nextFollowUpAt: string;
  closedAt: string;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ProspectDraft {
  businessName: string;
  industry: ProspectIndustry;
  contactName: string;
  location: string;
  channel: ProspectChannel;
  channelHandle: string;
  status: ProspectStatus;
  demoUrl: string;
  currentWebUrl: string;
  estimatedValue: number;
  lostReason: string;
  lastContactAt: string;
  nextFollowUpAt: string;
  closedAt: string;
  notes: string;
}

export type ViewMode = "lista" | "kanban" | "embudo";

export type FollowUpTone = "none" | "ok" | "today" | "overdue" | "stale";

export interface FollowUpInfo {
  tone: FollowUpTone;
  label: string;
  needsAction: boolean;
  daysOverdueOrIdle: number;
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const base = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, "0");
  const d = String(base.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysBetween(fromIso: string, toIso: string): number {
  if (!fromIso || !toIso) return 0;
  const a = new Date(`${fromIso}T12:00:00`).getTime();
  const b = new Date(`${toIso}T12:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "";
  const [, month, day] = isoDate.split("-");
  const months = [
    "ene",
    "feb",
    "mar",
    "abr",
    "may",
    "jun",
    "jul",
    "ago",
    "sep",
    "oct",
    "nov",
    "dic",
  ];
  const idx = Number(month) - 1;
  return `${Number(day)} ${months[idx] ?? month}`;
}

export function formatUsd(amount: number): string {
  if (!amount || amount <= 0) return "";
  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function normalizeSafeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function buildChannelHref(
  channel: ProspectChannel,
  rawHandle: string,
): string | null {
  const handle = rawHandle.trim();
  if (!handle) return null;

  if (channel === "WhatsApp") {
    if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(handle))
      return handle;
    let digits = handle.replace(/[^\d]/g, "");
    if (!digits) return null;
    // Normalización rápida para números locales uruguayos (ej. 099 123 456 -> 59899123456)
    if (digits.startsWith("09") && digits.length === 9) {
      digits = `598${digits.slice(1)}`;
    } else if (digits.length === 8 && digits.startsWith("9")) {
      digits = `598${digits}`;
    }
    return `https://wa.me/${digits}`;
  }

  if (channel === "Instagram") {
    if (/^https?:\/\/(www\.)?instagram\.com\//i.test(handle)) return handle;
    const clean = handle.replace(/^@+/, "").replace(/\/.*$/, "").trim();
    if (!clean) return null;
    return `https://instagram.com/${encodeURIComponent(clean)}`;
  }

  if (channel === "Email") {
    const clean = handle.replace(/^mailto:/i, "").trim();
    if (!clean || !clean.includes("@")) return null;
    return `mailto:${encodeURIComponent(clean)}`;
  }

  return null;
}

export function getFollowUpInfo(
  prospect: Prospect,
  alertDays: number,
): FollowUpInfo {
  if (prospect.status === "Cliente" || prospect.status === "No interesado") {
    return {
      tone: "none",
      label: "",
      needsAction: false,
      daysOverdueOrIdle: 0,
    };
  }

  const today = todayIso();

  if (prospect.nextFollowUpAt) {
    const diff = daysBetween(prospect.nextFollowUpAt, today);
    if (diff > 0) {
      return {
        tone: "overdue",
        label: `Vencido hace ${diff}d`,
        needsAction: true,
        daysOverdueOrIdle: diff,
      };
    }
    if (diff === 0) {
      return {
        tone: "today",
        label: "Seguimiento hoy",
        needsAction: true,
        daysOverdueOrIdle: 0,
      };
    }
  }

  if (prospect.lastContactAt) {
    const idle = daysBetween(prospect.lastContactAt, today);
    if (idle >= alertDays) {
      return {
        tone: "stale",
        label: `${idle}d sin escribir`,
        needsAction: true,
        daysOverdueOrIdle: idle,
      };
    }
    return {
      tone: "ok",
      label: prospect.nextFollowUpAt
        ? `Próx: ${formatShortDate(prospect.nextFollowUpAt)}`
        : `Últ: ${formatShortDate(prospect.lastContactAt)}`,
      needsAction: false,
      daysOverdueOrIdle: idle,
    };
  }

  if (prospect.status === "Por contactar") {
    return {
      tone: "none",
      label: "Sin contactar aún",
      needsAction: false,
      daysOverdueOrIdle: 0,
    };
  }

  return {
    tone: "stale",
    label: "Sin fecha de contacto",
    needsAction: true,
    daysOverdueOrIdle: alertDays,
  };
}

export function getEmptyDraft(
  defaultChannel: ProspectChannel = "WhatsApp",
  defaultIndustry: ProspectIndustry = "Turismo",
): ProspectDraft {
  return {
    businessName: "",
    industry: defaultIndustry,
    contactName: "",
    location: "",
    channel: defaultChannel,
    channelHandle: "",
    status: "Por contactar",
    demoUrl: "",
    currentWebUrl: "",
    estimatedValue: 0,
    lostReason: "",
    lastContactAt: "",
    nextFollowUpAt: "",
    closedAt: "",
    notes: "",
  };
}

export function isClosedThisMonth(prospect: Prospect): boolean {
  if (prospect.status !== "Cliente") return false;
  const now = new Date();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  if (prospect.closedAt && prospect.closedAt.startsWith(prefix)) return true;
  if (!prospect.closedAt && prospect.updatedAt) {
    const d = prospect.updatedAt.toDate();
    return (
      d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    );
  }
  return false;
}

export function exportProspectsToCsv(prospects: Prospect[]): void {
  const headers = [
    "Negocio",
    "Contacto",
    "Localidad",
    "Canal",
    "Dato de contacto",
    "Estado",
    "Valor USD",
    "Demo URL",
    "Web actual",
    "Último contacto",
    "Próximo seguimiento",
    "Fecha cierre",
    "Motivo descarte",
    "Notas",
  ];

  const escape = (val: string | number) => {
    const s = String(val ?? "");
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = prospects.map((p) =>
    [
      p.businessName,
      p.contactName,
      p.location,
      p.channel,
      p.channelHandle,
      p.status,
      p.estimatedValue || "",
      p.demoUrl,
      p.currentWebUrl,
      p.lastContactAt,
      p.nextFollowUpAt,
      p.closedAt,
      p.lostReason,
      p.notes,
    ]
      .map(escape)
      .join(","),
  );

  const csv = `\uFEFF${[headers.map(escape).join(","), ...rows].join("\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `prospectos-${todayIso()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
