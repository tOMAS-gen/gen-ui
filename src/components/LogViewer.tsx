"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cx } from "../lib/cx";

export type LogViewerProps = {
  /** Líneas del registro, en orden. Siempre texto: nunca se interpreta como HTML. */
  lines: readonly string[];
  /** Cuántas líneas se conservan (las últimas). */
  maxLines?: number;
  /** «Seguir el final» arranca prendido. Mientras esté prendido, las líneas nuevas se ven al llegar. */
  defaultFollow?: boolean;
  onFollowChange?: (follow: boolean) => void;
  /** Alto de la ventana. */
  height?: number | string;
  /** Nombre accesible del registro. */
  label?: string;
  followLabel?: string;
  emptyLabel?: string;
  /** Aviso cuando se descartaron líneas viejas; recibe cuántas. */
  truncatedLabel?: (hidden: number) => string;
  className?: string;
};

/** Quita caracteres de control (salvo tab) que ensucian la vista, como los restos de colores ANSI y los retornos de carro. */
export function cleanLogLine(line: string): string {
  // eslint-disable-next-line no-control-regex
  return line.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "");
}

/**
 * Registro (log) en fuente monoespaciada, con scroll y «Seguir el final». Cada línea se dibuja como texto de React, así
 * que un `<script>` en el registro se ve como tal y no se ejecuta. Si la persona sube con el scroll, deja de seguir; al
 * volver abajo, o al prender el interruptor, vuelve a seguir. Es una región con foco para recorrerla con el teclado.
 */
export function LogViewer({
  lines,
  maxLines = 1000,
  defaultFollow = true,
  onFollowChange,
  height = 280,
  label = "Registro",
  followLabel = "Seguir el final",
  emptyLabel = "Sin líneas todavía.",
  truncatedLabel = (n) => `${n} ${n === 1 ? "línea anterior omitida" : "líneas anteriores omitidas"}`,
  className,
}: LogViewerProps) {
  const [follow, setFollow] = useState(defaultFollow);
  const ref = useRef<HTMLDivElement>(null);
  const limit = Math.max(1, Math.floor(maxLines));
  const hidden = Math.max(0, lines.length - limit);
  const visible = hidden > 0 ? lines.slice(hidden) : lines;

  const followRef = useRef(follow);
  followRef.current = follow;
  const change = (next: boolean) => {
    followRef.current = next;
    setFollow(next);
    onFollowChange?.(next);
  };
  const changeRef = useRef(change);
  changeRef.current = change;

  useLayoutEffect(() => {
    const el = ref.current;
    if (follow && el) el.scrollTop = el.scrollHeight;
  }, [follow, visible.length, lines]);

  // Sólo se apaga solo al subir; no se prende solo al llegar abajo (eso lo decide el interruptor).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 4;
      if (followRef.current && !atBottom && el.scrollHeight > el.clientHeight) changeRef.current(false);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={cx("log-viewer", className)}>
      <div className="log-viewer-bar">
        {hidden > 0 && <span className="log-viewer-truncated">{truncatedLabel(hidden)}</span>}
        <button
          type="button"
          role="switch"
          aria-checked={follow}
          className={cx("log-viewer-follow", follow && "is-on")}
          onClick={() => change(!follow)}
        >
          <span className="log-viewer-follow-box" aria-hidden="true" />
          {followLabel}
        </button>
      </div>
      <div
        ref={ref}
        className="log-viewer-body"
        role="log"
        aria-label={label}
        aria-live="off"
        tabIndex={0}
        style={{ height }}
      >
        {visible.length === 0 ? (
          <span className="log-viewer-empty">{emptyLabel}</span>
        ) : (
          visible.map((line, i) => (
            <div key={hidden + i} className="log-viewer-line">
              {cleanLogLine(line) || " "}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
