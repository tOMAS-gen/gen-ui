import type { ComponentType } from "react";
import { cx } from "../lib/cx";
import { AlertCircle, CheckCircle, Info, type IconProps } from "./icons";
import { StatusPill, type StatusTone } from "./Tag";

/**
 * Cómo está una regla DNS frente a lo que se espera:
 * - `coincide`: la regla real es la esperada.
 * - `falta-cargar`: falta cargarla en el proveedor.
 * - `apunta-a-otro-lado`: existe pero apunta a otra IP o nombre.
 * - `proxy-distinto`: el proxy está prendido o apagado al revés de lo esperado.
 * - `sobra`: existe una regla que ya no se espera.
 * - `sin-verificar`: todavía no se pudo comprobar.
 */
export type DnsStatus = "coincide" | "falta-cargar" | "apunta-a-otro-lado" | "proxy-distinto" | "sobra" | "sin-verificar";

export const DNS_STATUSES: readonly DnsStatus[] = [
  "coincide",
  "falta-cargar",
  "apunta-a-otro-lado",
  "proxy-distinto",
  "sobra",
  "sin-verificar",
];

export const DNS_STATUS_LABELS: Record<DnsStatus, string> = {
  coincide: "Coincide",
  "falta-cargar": "Falta cargar",
  "apunta-a-otro-lado": "Apunta a otro lado",
  "proxy-distinto": "Proxy distinto",
  sobra: "Sobra",
  "sin-verificar": "Sin verificar",
};

const TONE: Record<DnsStatus, StatusTone> = {
  coincide: "success",
  "falta-cargar": "warning",
  "apunta-a-otro-lado": "warning",
  "proxy-distinto": "warning",
  sobra: "warning",
  "sin-verificar": "neutral",
};

const ICON: Record<DnsStatus, ComponentType<IconProps>> = {
  coincide: CheckCircle,
  "falta-cargar": AlertCircle,
  "apunta-a-otro-lado": AlertCircle,
  "proxy-distinto": AlertCircle,
  sobra: AlertCircle,
  "sin-verificar": Info,
};

export type DnsStatusBadgeProps = {
  status: DnsStatus;
  /** Textos propios por estado (otro idioma, otro vocabulario). Los que falten usan `DNS_STATUS_LABELS`. */
  labels?: Partial<Record<DnsStatus, string>>;
  className?: string;
};

/**
 * Insignia del estado de una regla DNS. El estado va en el texto y en el ícono, no sólo en el color: ✅ coincide,
 * ⚠️ las cuatro variantes que piden hacer algo, ❔ sin verificar.
 */
export function DnsStatusBadge({ status, labels, className }: DnsStatusBadgeProps) {
  const Icon = ICON[status];
  return (
    <StatusPill tone={TONE[status]} className={cx("dns-status", `dns-status-${status}`, className)}>
      <Icon size={14} aria-hidden="true" className="dns-status-icon" />
      {labels?.[status] ?? DNS_STATUS_LABELS[status]}
    </StatusPill>
  );
}
