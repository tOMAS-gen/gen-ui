"use client";

import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { cx } from "../lib/cx";

export type DataColumn<T> = {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  /** Clase de la celda (`col-primary`, `col-chips`, `num`…). */
  className?: string;
  align?: "left" | "right" | "center";
  /**
   * La celda tiene controles propios (botones, menú). Con `onRowClick`, la fila deja de ser un link
   * (no puede haber controles dentro de un link): el link pasa a la primera celda que no es
   * interactiva, y los clicks y Enter de esta celda no abren la fila.
   */
  interactive?: boolean;
  /** Queda fija al borde derecho cuando la tabla scrollea (p. ej. las acciones en móvil). Va última. */
  pinned?: boolean;
};

/**
 * Tabla de datos con scroll horizontal propio. Si se pasa `onRowClick`, cada
 * fila es navegable con teclado (Enter) y se anuncia como link. Si alguna
 * columna es `interactive`, el link es la primera celda (no toda la fila).
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  rowLabel,
  caption,
  empty,
  className,
}: {
  columns: DataColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  /** Nombre accesible de la fila clickeable. */
  rowLabel?: (row: T) => string;
  caption?: string;
  /** Contenido cuando no hay filas. */
  empty?: ReactNode;
  className?: string;
}) {
  // Con controles en la fila, el link no puede envolverlos: pasa a la primera celda no interactiva.
  const linkColumn = onRowClick && columns.some((c) => c.interactive) ? columns.find((c) => !c.interactive)?.key : undefined;
  const rowIsLink = Boolean(onRowClick) && linkColumn === undefined;
  const openOnEnter = (row: T) => (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter") onRowClick?.(row);
  };
  // Lo que pasa adentro de una celda interactiva es de sus controles, no de la fila.
  const stopRow = {
    onClick: (e: MouseEvent) => e.stopPropagation(),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") e.stopPropagation();
    },
  };
  const cellClass = (c: DataColumn<T>) => cx(c.pinned && "data-table-pinned") || undefined;

  return (
    <div className="table-scroll-wrapper">
      <table className={cx("data-table", !onRowClick && "data-table-static", className)}>
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cellClass(c)} style={c.align ? { textAlign: c.align } : undefined}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && empty ? (
            <tr className="data-table-empty">
              <td colSpan={columns.length}>{empty}</td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                role={rowIsLink ? "link" : undefined}
                tabIndex={rowIsLink ? 0 : undefined}
                aria-label={rowIsLink && rowLabel ? rowLabel(row) : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={rowIsLink ? openOnEnter(row) : undefined}
              >
                {columns.map((c) => {
                  const content = c.className ? <div className={c.className}>{c.render(row)}</div> : c.render(row);
                  return (
                    <td key={c.key} className={cellClass(c)} style={c.align ? { textAlign: c.align } : undefined} {...(c.interactive && onRowClick ? stopRow : {})}>
                      {c.key === linkColumn ? (
                        <div
                          className="data-table-row-link"
                          role="link"
                          tabIndex={0}
                          aria-label={rowLabel ? rowLabel(row) : undefined}
                          onKeyDown={openOnEnter(row)}
                        >
                          {content}
                        </div>
                      ) : (
                        content
                      )}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
