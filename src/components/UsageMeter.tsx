import { cx } from "../lib/cx";
import { ProgressBar } from "./ProgressBar";

const UNITS = ["B", "KB", "MB", "GB", "TB", "PB"];

/**
 * Bytes legibles en base 1024, con coma decimal y sin ceros sobrantes: 0 → "0 B", 1536 → "1,5 KB", 5 GB → "5 GB".
 * Un valor negativo, `NaN` o infinito se muestra como "0 B".
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  let i = Math.min(UNITS.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  let value = bytes / 1024 ** i;
  // 1023,96 KB se redondea a "1024" y debería leerse "1 MB".
  if (Math.round(value * 10) / 10 >= 1024 && i < UNITS.length - 1) {
    i += 1;
    value = bytes / 1024 ** i;
  }
  const text = (i === 0 ? String(Math.round(value)) : (Math.round(value * 10) / 10).toFixed(1)).replace(/\.0$/, "").replace(".", ",");
  return `${text} ${UNITS[i]}`;
}

export type UsageLevel = "ok" | "warning" | "danger";

/** Nivel según el porcentaje usado: `danger` desde `dangerAt`, `warning` desde `warningAt`, si no `ok`. */
export function usageLevel(percent: number, warningAt = 80, dangerAt = 95): UsageLevel {
  if (percent >= dangerAt) return "danger";
  if (percent >= warningAt) return "warning";
  return "ok";
}

export type UsageMeterProps = {
  /** Bytes usados. */
  used: number;
  /** Tope en bytes. Con 0 o menos no hay tope y el medidor queda vacío. */
  total: number;
  /** Rótulo y nombre accesible ("Volumen"). */
  label?: string;
  /** Porcentaje desde el que pasa a advertencia. */
  warningAt?: number;
  /** Porcentaje desde el que pasa a peligro. */
  dangerAt?: number;
  /** Texto que acompaña al nivel, para que no dependa del color. `null` lo oculta. */
  warningLabel?: string | null;
  dangerLabel?: string | null;
  /** Arma el texto del valor; recibe lo usado y el tope ya formateados y el porcentaje entero. */
  formatValue?: (used: string, total: string, percent: number) => string;
  size?: "md" | "sm";
  className?: string;
};

/**
 * Medidor de uso de un volumen: «1,2 GB de 5 GB (24 %)». Pasa a advertencia al 80 % y a peligro al 95 %, con un texto
 * además del color. Si lo usado pasa del tope, la barra queda llena y el porcentaje muestra el valor real.
 */
export function UsageMeter({
  used,
  total,
  label = "Uso",
  warningAt = 80,
  dangerAt = 95,
  warningLabel = "Se está llenando",
  dangerLabel = "Casi sin lugar",
  formatValue = (u, t, p) => `${u} de ${t} (${p} %)`,
  size = "md",
  className,
}: UsageMeterProps) {
  const safeUsed = Number.isFinite(used) && used > 0 ? used : 0;
  const percent = total > 0 ? Math.round((safeUsed / total) * 100) : 0;
  const level = usageLevel(total > 0 ? (safeUsed / total) * 100 : 0, warningAt, dangerAt);
  const text = formatValue(formatBytes(safeUsed), total > 0 ? formatBytes(total) : "—", percent);
  const note = level === "danger" ? dangerLabel : level === "warning" ? warningLabel : null;

  return (
    <div className={cx("usage-meter", `usage-meter-${level}`, className)}>
      <div className="usage-meter-head">
        <span className="usage-meter-label">{label}</span>
        {note && <span className="usage-meter-note">{note}</span>}
      </div>
      <ProgressBar
        value={Math.min(100, percent)}
        size={size}
        tone={level === "ok" ? "accent" : level}
        label={text}
        ariaLabel={`${label}: ${text}${note ? `. ${note}` : ""}`}
      />
    </div>
  );
}
