"use client";

import { cx } from "../lib/cx";
import { Button } from "./Button";
import { StatusPill, type StatusTone } from "./Tag";

export type VersionState = "actual" | "anterior" | "fallida";

export type VersionItem = {
  id: string;
  /** Nombre de la versión: un commit corto, una etiqueta ("v2.4.0"). */
  label: string;
  /** Huella de la imagen o del build ("sha256:9f86d0…"); se muestra recortada y entera en `title`. */
  digest?: string;
  /** Cuándo se publicó (Date, ISO 8601 o epoch en ms). */
  at: Date | string | number;
  state: VersionState;
};

export const VERSION_STATE_LABELS: Record<VersionState, string> = {
  actual: "Actual",
  anterior: "Anterior",
  fallida: "Fallida",
};

const TONE: Record<VersionState, StatusTone> = { actual: "success", anterior: "neutral", fallida: "danger" };

/** Huella corta: sin el prefijo del algoritmo ("sha256:") y con `length` caracteres. */
export function shortDigest(digest: string, length = 7): string {
  const bare = digest.includes(":") ? digest.slice(digest.indexOf(":") + 1) : digest;
  return bare.slice(0, Math.max(1, length));
}

function toDate(at: Date | string | number): Date | null {
  const d = at instanceof Date ? at : new Date(at);
  return Number.isNaN(d.getTime()) ? null : d;
}

export type VersionListProps = {
  versions: VersionItem[];
  /** «Volver a esta». Se llama con la versión elegida. Sin él no hay botones. */
  onRollback?: (version: VersionItem) => void;
  /** Qué filas llevan el botón. Por defecto sólo las `anterior`: la actual ya está puesta y una fallida no anduvo. */
  canRollback?: (version: VersionItem) => boolean;
  /** Deshabilita todos los botones (una vuelta atrás en curso). */
  busy?: boolean;
  rollbackLabel?: string;
  stateLabels?: Partial<Record<VersionState, string>>;
  emptyLabel?: string;
  /** Largo de la huella corta. */
  digestLength?: number;
  /** Zona horaria de las fechas (la del navegador si no se indica). */
  timeZone?: string;
  /** Nombre accesible de la lista. */
  label?: string;
  className?: string;
};

/**
 * Lista de versiones de un servicio: nombre, huella corta, fecha y estado (actual / anterior / fallida), con «Volver a
 * esta» por fila. La actual queda marcada con `aria-current` y el estado va en texto, no sólo en color.
 */
export function VersionList({
  versions,
  onRollback,
  canRollback = (v) => v.state === "anterior",
  busy,
  rollbackLabel = "Volver a esta",
  stateLabels,
  emptyLabel = "Todavía no hay versiones.",
  digestLength = 7,
  timeZone,
  label = "Versiones",
  className,
}: VersionListProps) {
  if (versions.length === 0) return <p className={cx("version-list-empty muted", className)}>{emptyLabel}</p>;
  const format = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", timeZone, hourCycle: "h23" });

  return (
    <ul className={cx("version-list", className)} aria-label={label}>
      {versions.map((v) => {
        const date = toDate(v.at);
        return (
          <li key={v.id} className={cx("version-row", `version-row-${v.state}`)} aria-current={v.state === "actual" ? "true" : undefined}>
            <div className="version-main">
              <span className="version-label">{v.label}</span>
              {v.digest && (
                <code className="version-digest" title={v.digest}>
                  {shortDigest(v.digest, digestLength)}
                </code>
              )}
              {date && (
                <time className="version-date" dateTime={date.toISOString()}>
                  {format.format(date)}
                </time>
              )}
            </div>
            <StatusPill tone={TONE[v.state]}>{stateLabels?.[v.state] ?? VERSION_STATE_LABELS[v.state]}</StatusPill>
            {onRollback && canRollback(v) && (
              <Button size="sm" variant="outline" disabled={busy} aria-label={`${rollbackLabel}: ${v.label}`} onClick={() => onRollback(v)}>
                {rollbackLabel}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
