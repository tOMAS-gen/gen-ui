"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/cx";
import { X } from "./icons";
import { useLabels } from "./Provider";

/**
 * Diálogo sobre `<dialog>` nativo: foco atrapado, Esc cierra, scrim y retorno
 * de foco los maneja el navegador. Click en el backdrop también cierra.
 *
 * Es controlado: Esc avisa con `onClose` y el diálogo se cierra cuando `open`
 * pasa a `false` (así quien lo usa puede no cerrarlo, p. ej. mientras envía).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  allowOverflow,
  closeDisabled,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Botonera al pie (alineada a la derecha). */
  footer?: ReactNode;
  /** Deja que un popover interno se desborde del rectángulo del diálogo. */
  allowOverflow?: boolean;
  /** No se puede cerrar por ahora (p. ej. mientras envía): la X queda deshabilitada y Esc y el fondo no avisan. */
  closeDisabled?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const labels = useLabels();
  // Cuenta los cierres del navegador: si `open` sigue en true después de avisar, se vuelve a abrir.
  const [nativeCloses, setNativeCloses] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open, nativeCloses]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cx("dialog", allowOverflow && "dialog--overflow-visible", className)}
      // React propaga `close` y `cancel` por el árbol: los de un diálogo anidado no son de éste.
      onClose={(e) => {
        if (e.target !== e.currentTarget) return;
        onClose();
        // Chrome cierra igual con un Esc repetido (llega `cancel` no cancelable): si quien lo usa no
        // pasó `open` a false, el diálogo vuelve, en vez de quedar oculto con `open` en true.
        setNativeCloses((n) => n + 1);
      }}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (!closeDisabled) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !closeDisabled) onClose();
      }}
    >
      <div className="dialog-body">
        <div className="dialog-header">
          <h2 id={titleId} className="dialog-title">
            {title}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} disabled={closeDisabled} aria-label={labels.close}>
            <X size={18} />
          </button>
        </div>
        {description && (
          <p id={descriptionId} className="dialog-description">
            {description}
          </p>
        )}
        {children}
        {footer && <div className="dialog-actions">{footer}</div>}
      </div>
    </dialog>
  );
}
