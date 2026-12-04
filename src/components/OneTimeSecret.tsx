"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/cx";
import { IconButton } from "./Button";
import { CopyButton } from "./CopyButton";
import { Clock, Eye, EyeOff } from "./icons";

/** "04:32", o "1:04:32" si falta más de una hora. Nunca negativo. */
export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dos = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${dos(m)}:${dos(s)}` : `${dos(m)}:${dos(s)}`;
}

/** Parte `value` en grupos de `size` caracteres ("ABCD1234" → ["ABCD", "1234"]). Sin `size` válido, un solo grupo. */
export function groupChars(value: string, size?: number): string[] {
  if (!size || size < 1 || !Number.isInteger(size)) return [value];
  const grupos: string[] = [];
  for (let i = 0; i < value.length; i += size) grupos.push(value.slice(i, i + size));
  return grupos;
}

function toMillis(expiresAt: Date | string | number | undefined): number | null {
  if (expiresAt === undefined) return null;
  const ms = expiresAt instanceof Date ? expiresAt.getTime() : typeof expiresAt === "number" ? expiresAt : Date.parse(expiresAt);
  return Number.isFinite(ms) ? ms : null;
}

export type OneTimeSecretProps = {
  /** El secreto, en texto. Es lo que se copia. Pasado el vencimiento deja de estar en el DOM. */
  value: string;
  /** Momento absoluto de vencimiento (ISO 8601, epoch en ms o `Date`), p. ej. el `expires_at` del servidor. Sin él no hay cuenta regresiva. */
  expiresAt?: Date | string | number;
  /** Rótulo y nombre accesible del valor ("Código de vinculación"). */
  label?: string;
  /** Agrupa los caracteres de a `group` para leerlos y dictarlos ("ABCD 1234"). Lo copiado es el valor sin separar. */
  group?: number;
  /** Aviso fijo sobre que se muestra una sola vez. Se reemplaza o se oculta con `null`. */
  warning?: ReactNode;
  /** Con `revealable` el valor arranca oculto y se muestra con un botón de ojo. Sin él se ve siempre (hasta vencer). */
  revealable?: boolean;
  /** Con `revealable`: arranca visible. */
  defaultRevealed?: boolean;
  /** Se llama una vez cuando vence. Es el lugar para borrar el secreto del estado de quien lo guarda. */
  onExpire?: () => void;
  /** Texto que reemplaza al aviso cuando vence. */
  expiredMessage?: ReactNode;
  copyLabel?: string;
  copiedLabel?: string;
  showLabel?: string;
  hideLabel?: string;
  /** Texto de la cuenta regresiva; recibe el tiempo formateado ("04:32"). */
  countdownLabel?: (remaining: string) => string;
  className?: string;
};

/**
 * Muestra un secreto que se ve UNA vez (un código de vinculación, una clave de API recién creada): bloque monoespaciado,
 * copiar con confirmación, cuenta regresiva hasta `expiresAt` y, al vencer, el valor se borra del DOM y la copia queda
 * deshabilitada.
 *
 * No persiste nada: no usa localStorage, sessionStorage, cookies ni la URL, y no guarda el valor fuera de las props.
 * Quien lo usa tampoco debe guardarlo en un estado que sobreviva a una recarga (URL, storage, caché del router,
 * estado global persistido); lo ideal es que lo reciba de la respuesta de la acción y lo descarte en `onExpire`.
 */
export function OneTimeSecret({
  value,
  expiresAt,
  label = "Código",
  group,
  warning = "Se muestra una sola vez. Copialo ahora: después no vas a poder verlo.",
  revealable = false,
  defaultRevealed = false,
  onExpire,
  expiredMessage = "Venció. Generá uno nuevo.",
  copyLabel = "Copiar",
  copiedLabel = "Copiado",
  showLabel = "Mostrar",
  hideLabel = "Ocultar",
  countdownLabel = (restante) => `Vence en ${restante}`,
  className,
}: OneTimeSecretProps) {
  const deadline = toMillis(expiresAt);
  // `null` hasta montar: el HTML del servidor nunca lleva el valor y el cliente no depende de la hora del servidor.
  const [now, setNow] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(defaultRevealed);
  const avisado = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const expired = now !== null && deadline !== null && now >= deadline;

  useEffect(() => {
    setNow(Date.now());
    if (deadline === null) return;
    const id = setInterval(() => {
      const ahora = Date.now();
      setNow(ahora);
      if (ahora >= deadline) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  useEffect(() => {
    if (expired && !avisado.current) {
      avisado.current = true;
      onExpireRef.current?.();
    }
    if (!expired) avisado.current = false;
  }, [expired]);

  const mounted = now !== null;
  const visible = mounted && !expired && (!revealable || revealed);
  const remaining = deadline !== null && now !== null ? deadline - now : null;
  const grupos = groupChars(value, group);
  const mascara = groupChars("•".repeat(value.length), group);

  return (
    <div className={cx("one-time-secret", expired && "is-expired", className)}>
      {expired ? (
        <p className="one-time-secret-warning one-time-secret-expired">{expiredMessage}</p>
      ) : (
        warning !== null && <p className="one-time-secret-warning">{warning}</p>
      )}

      <div className="one-time-secret-row">
        <div className="one-time-secret-box" role="group" aria-label={label} aria-disabled={expired || undefined}>
          {visible ? (
            <code className="one-time-secret-value">
              {grupos.map((g, i) => (
                <span key={i} className="one-time-secret-group">
                  {g}
                </span>
              ))}
            </code>
          ) : (
            <>
              <span className="one-time-secret-value is-masked" aria-hidden="true">
                {mascara.map((g, i) => (
                  <span key={i} className="one-time-secret-group">
                    {g}
                  </span>
                ))}
              </span>
              <span className="visually-hidden">{expired ? "Vencido" : "Oculto"}</span>
            </>
          )}
        </div>

        {revealable && (
          <IconButton
            label={revealed ? hideLabel : showLabel}
            aria-pressed={revealed}
            disabled={!mounted || expired}
            onClick={() => setRevealed(!revealed)}
          >
            {revealed ? <EyeOff size={18} /> : <Eye size={18} />}
          </IconButton>
        )}
        <CopyButton text={value} label={copyLabel} copiedLabel={copiedLabel} disabled={!mounted || expired} />
      </div>

      {deadline !== null && (
        <p className="one-time-secret-timer">
          <Clock size={16} aria-hidden="true" />
          {/* `role="timer"` no anuncia cada segundo; el aviso de vencimiento va en la región de estado. */}
          <span role="timer" aria-live="off">
            {expired ? "Vencido" : remaining === null ? "" : countdownLabel(formatRemaining(remaining))}
          </span>
        </p>
      )}
      <span className="visually-hidden" role="status">
        {expired ? "El código venció y se ocultó." : ""}
      </span>
    </div>
  );
}
