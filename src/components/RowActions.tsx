"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { Button, ButtonLink } from "./Button";
import type { DataColumn } from "./DataTable";
import { Menu, type MenuItem } from "./Menu";
import { useLabels } from "./Provider";

/** La acción visible de la fila: un botón (`onSelect`) o un link (`href`). */
export type RowAction = {
  label: string;
  icon?: ReactNode;
  /** Destructiva: botón rojo. */
  danger?: boolean;
  disabled?: boolean;
} & ({ onSelect: () => void; href?: never } | { href: string; onSelect?: never });

/** Una entrada que se omite: permite armar la lista con condiciones (`puede && {…}`). */
type Omitted = false | null | undefined;

/**
 * Acciones de una fila de `DataTable` (o de cualquier lista): una principal a la vista y el resto
 * en un menú ⋮. Los clicks y Enter/Espacio adentro no llegan a la fila, así que conviven con
 * `onRowClick`.
 *
 * - `primary` es un botón chico; con `href` es un link (`ButtonLink`). `danger` lo pinta de rojo.
 * - `items` va al `Menu` (mismo tipo `MenuItem`: `danger`, `disabled`, `icon`). Sin ítems, no hay menú.
 * - `label` es el nombre de la fila ("gen-node-01"): se suma al nombre accesible de cada control
 *   ("Reiniciar: gen-node-01", "Más acciones: gen-node-01"), porque en una tabla hay uno por fila.
 * - Si no queda ninguna acción, no muestra nada.
 */
export function RowActions({
  primary,
  items = [],
  label,
}: {
  primary?: RowAction | Omitted;
  items?: (MenuItem | Omitted)[];
  label?: string;
}) {
  const labels = useLabels();
  const rest = items.filter((item): item is MenuItem => Boolean(item));
  if (!primary && rest.length === 0) return null;

  const named = (text: string) => (label ? `${text}: ${label}` : undefined);
  const moreLabel = label ? `${labels.moreActions}: ${label}` : labels.moreActions;

  // Enter de un botón no debe activar la fila (`DataTable` navega con Enter). Esc sí sube:
  // el menú lo escucha en `document` para cerrarse.
  const stopKeys = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") e.stopPropagation();
  };

  return (
    <div
      className="row-actions"
      role="group"
      aria-label={named(labels.actions)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={stopKeys}
    >
      {primary &&
        (primary.href && !primary.disabled ? (
          <ButtonLink href={primary.href} size="sm" variant={primary.danger ? "danger" : "default"} icon={primary.icon} aria-label={named(primary.label)}>
            {primary.label}
          </ButtonLink>
        ) : (
          <Button
            size="sm"
            variant={primary.danger ? "danger" : "default"}
            icon={primary.icon}
            disabled={primary.disabled}
            aria-label={named(primary.label)}
            onClick={primary.onSelect}
          >
            {primary.label}
          </Button>
        ))}
      {rest.length > 0 && <Menu items={rest} label={moreLabel} />}
    </div>
  );
}

/**
 * Columna de acciones para `DataTable`: encabezado "Acciones" sólo para lectores de pantalla,
 * alineada a la derecha, `interactive` (con `onRowClick`, el link de la fila pasa a la primera
 * celda) y `pinned` (fija al borde derecho cuando la tabla scrollea, p. ej. en móvil).
 * `render` devuelve un `<RowActions>` (o lo que haga falta).
 *
 * ```tsx
 * columns={[...cols, rowActionsColumn((s) => <RowActions label={s.name} primary={…} items={[…]} />)]}
 * ```
 */
export function rowActionsColumn<T>(render: (row: T) => ReactNode, { key = "actions", header }: { key?: string; header?: string } = {}): DataColumn<T> {
  return {
    key,
    header: <RowActionsHeader text={header} />,
    align: "right",
    interactive: true,
    pinned: true,
    render,
  };
}

function RowActionsHeader({ text }: { text?: string }) {
  const labels = useLabels();
  return <span className="visually-hidden">{text ?? labels.actions}</span>;
}
