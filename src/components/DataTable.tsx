"use client";

import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { cx } from "../lib/cx";
import { ChevronDown, ChevronRight } from "./icons";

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

/** Un grupo de filas con su encabezado (por ejemplo, un dominio con sus direcciones). */
export type DataGroup<T> = {
  key: string;
  label: ReactNode;
  /** Resumen a la derecha del encabezado («4 direcciones · todas bien»). */
  meta?: ReactNode;
  rows: T[];
  /** Solo se pliega si la tabla recibe `onToggleGroup`. */
  collapsed?: boolean;
};

/**
 * Tabla de datos con scroll horizontal propio. Si se pasa `onRowClick`, cada
 * fila es navegable con teclado (Enter) y se anuncia como link. Si alguna
 * columna es `interactive`, el link es la primera celda (no toda la fila).
 *
 * Con `isRowSelected` se marca la fila elegida (`aria-selected`, y `aria-current` en su link); como un link no admite
 * `aria-selected`, el link pasa a la primera celda. Con `groups` (en vez de `rows`) las filas van agrupadas bajo un
 * encabezado, plegable con `onToggleGroup`, todas en la misma tabla y con las mismas columnas.
 */
export function DataTable<T>({
  columns,
  rows = [],
  groups,
  onToggleGroup,
  isRowSelected,
  rowKey,
  onRowClick,
  rowLabel,
  caption,
  empty,
  className,
}: {
  columns: DataColumn<T>[];
  rows?: T[];
  /** Filas agrupadas. Reemplaza a `rows`. */
  groups?: DataGroup<T>[];
  onToggleGroup?: (key: string) => void;
  isRowSelected?: (row: T) => boolean;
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
  const linkColumn = onRowClick && (isRowSelected || columns.some((c) => c.interactive)) ? columns.find((c) => !c.interactive)?.key : undefined;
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

  const renderRow = (row: T) => {
    const selected = isRowSelected?.(row);
    return (
      <tr
        key={rowKey(row)}
        role={rowIsLink ? "link" : undefined}
        tabIndex={rowIsLink ? 0 : undefined}
        aria-label={rowIsLink && rowLabel ? rowLabel(row) : undefined}
        aria-selected={selected}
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
                  aria-current={selected ? "true" : undefined}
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
    );
  };
  const isEmpty = groups ? groups.length === 0 : rows.length === 0;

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
        {isEmpty && empty ? (
          <tbody>
            <tr className="data-table-empty">
              <td colSpan={columns.length}>{empty}</td>
            </tr>
          </tbody>
        ) : groups ? (
          groups.map((group) => {
            const collapsible = Boolean(onToggleGroup);
            const open = !(collapsible && group.collapsed);
            const Chevron = open ? ChevronDown : ChevronRight;
            return (
              <tbody key={group.key}>
                <tr className="data-table-group">
                  <th scope="rowgroup" colSpan={columns.length}>
                    <div className="data-table-group-head">
                      {collapsible ? (
                        <button type="button" className="data-table-group-toggle" aria-expanded={open} onClick={() => onToggleGroup?.(group.key)}>
                          <Chevron size={18} aria-hidden="true" />
                          {group.label}
                        </button>
                      ) : (
                        <span className="data-table-group-label">{group.label}</span>
                      )}
                      {group.meta != null && <span className="data-table-group-meta">{group.meta}</span>}
                    </div>
                  </th>
                </tr>
                {open && group.rows.map(renderRow)}
              </tbody>
            );
          })
        ) : (
          <tbody>{rows.map(renderRow)}</tbody>
        )}
      </table>
    </div>
  );
}
