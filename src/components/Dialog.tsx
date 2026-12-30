"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/cx";
import { X } from "./icons";
import { useLabels } from "./Provider";

/** En qué orden se abrieron: el último tapa a los demás. */
const openedAt = new WeakMap<HTMLDialogElement, number>();
let opened = 0;
function show(el: HTMLDialogElement) {
  openedAt.set(el, ++opened);
  el.showModal();
}

/**
 * Los que hay que volver a abrir porque React los ocultó sin desmontarlos (una pantalla suspendida). React repite los
 * efectos de adentro hacia afuera: abiertos en ese orden, el de afuera taparía al de adentro. Se juntan y se abren todos
 * al terminar, antes de dibujar, en el orden en que estaban.
 */
let toReopen: { el: HTMLDialogElement; stillOpen: () => boolean }[] = [];
function reopenLater(el: HTMLDialogElement, stillOpen: () => boolean) {
  toReopen.push({ el, stillOpen });
  if (toReopen.length > 1) return;
  queueMicrotask(() => {
    const all = toReopen.sort((a, b) => openedAt.get(a.el)! - openedAt.get(b.el)!);
    toReopen = [];
    for (const { el, stillOpen } of all) if (el.isConnected && !el.open && stillOpen()) show(el);
  });
}

/**
 * Diálogo sobre `<dialog>` nativo: foco atrapado, Esc cierra, scrim y retorno
 * de foco los maneja el navegador. Click en el backdrop también cierra.
 *
 * Es controlado: Esc avisa con `onClose` y el diálogo se cierra cuando `open`
 * pasa a `false` (así quien lo usa puede no cerrarlo, p. ej. mientras envía).
 *
 * También se puede montar sólo mientras hace falta (`{ver && <Dialog open …>}`): al desmontarse se cierra
 * antes de salir de la página, y el foco vuelve al botón que lo abrió.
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
    if (open && !el.open) show(el);
    if (!open && el.open) el.close();
  }, [open, nativeCloses]);

  // El navegador devuelve el foco sólo con `close()`: si el diálogo sale del documento abierto, el foco se pierde.
  // La limpieza de un layout effect corre con el elemento todavía en la página.
  const reopen = useRef(false);
  const wanted = useRef(open);
  useLayoutEffect(() => {
    wanted.current = open;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // No se desmontó: React sólo repitió el efecto (modo estricto) o volvió a mostrar una pantalla suspendida.
    if (reopen.current) reopenLater(el, () => wanted.current);
    reopen.current = false;
    return () => {
      if (!el.open) return;
      reopen.current = true;
      // El aviso de este cierre llega después y no es de quien lo usa: ya lo desmontó.
      el.addEventListener("close", (e) => e.stopImmediatePropagation(), { once: true, capture: true });
      const active = document.activeElement;
      const movedAway = active instanceof HTMLElement && active !== document.body && !el.contains(active);
      el.close();
      if (movedAway) active.focus({ preventScroll: true });
    };
  }, []);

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
