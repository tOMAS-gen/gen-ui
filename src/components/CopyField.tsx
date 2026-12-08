"use client";

import { useId } from "react";
import { cx } from "../lib/cx";
import { CopyButton } from "./CopyButton";

export type CopyFieldProps = {
  /** El valor, siempre como texto: es lo que se ve y lo que se copia (una regla DNS, una URL, un comando). */
  value: string;
  /** Rótulo visible. También es el nombre accesible del valor. */
  label?: string;
  /** Nombre accesible si no hay `label` visible. */
  ariaLabel?: string;
  copyLabel?: string;
  copiedLabel?: string;
  className?: string;
};

/**
 * Valor de sólo lectura, en fuente monoespaciada, con un botón «Copiar» al lado. Para lo que alguien tiene que llevarse
 * a otra herramienta tal cual (la regla que se carga en Cloudflare). El valor es un campo de sólo lectura: se alcanza
 * con Tab, se selecciona entero al enfocarlo y se desplaza si es más largo que el ancho.
 */
export function CopyField({
  value,
  label,
  ariaLabel,
  copyLabel = "Copiar",
  copiedLabel = "Copiado",
  className,
}: CopyFieldProps) {
  const id = useId();
  return (
    <div className={cx("copy-field", className)}>
      {label && (
        <label className="copy-field-label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="copy-field-row">
        <input
          id={id}
          className="copy-field-value"
          type="text"
          readOnly
          value={value}
          aria-label={label ? undefined : ariaLabel}
          spellCheck={false}
          onFocus={(e) => e.currentTarget.select()}
        />
        <CopyButton text={value} label={copyLabel} copiedLabel={copiedLabel} />
      </div>
    </div>
  );
}
