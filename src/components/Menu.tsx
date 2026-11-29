"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreVertical } from "./icons";
import { useLabels } from "./Provider";

export interface MenuItem {
  label: string;
  onSelect: () => void;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
}

/**
 * Menú contextual (⋮) accesible (research R6): botón + popover, Esc y click-fuera
 * cierran, aria-haspopup. `trigger` permite otro ícono (ej. hamburguesa del board).
 *
 * Si todos los ítems están deshabilitados (o no hay ninguno), el botón queda deshabilitado.
 *
 * El popover se renderiza en un portal (`document.body`) con posición `fixed`
 * calculada desde el botón: así no queda recortado por ancestros con overflow
 * (ej. el scroll horizontal del tablero, feature 042) en vez de quedar "atrapado"
 * dentro de la tarjeta/columna.
 */
export function Menu({
  items,
  label,
  trigger,
  className,
}: {
  items: MenuItem[];
  label?: string;
  trigger?: React.ReactNode;
  className?: string;
}) {
  const labels = useLabels();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  // Sin ningún ítem habilitado no hay nada que elegir: el ⋮ queda deshabilitado (como un botón de
  // acción no disponible), en vez de abrir un menú sin foco posible.
  const allDisabled = items.every((item) => item.disabled);

  const place = () => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) setPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
  };

  const toggleOpen = () => {
    if (!open) place();
    setOpen((v) => !v);
  };

  const menuItemSelector = '[role="menuitem"]:not([disabled])';

  // Foco inicial en el primer ítem al abrir (research R6 — sin esto, Tab/flechas
  // arrancan "afuera" del menú recién abierto en vez de sobre el primer ítem).
  useEffect(() => {
    if (!open) return;
    const first = popRef.current?.querySelector<HTMLElement>(menuItemSelector);
    first?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
      btnRef.current?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    // Scroll (incluido el horizontal del tablero o de una tabla) o resize: el menú sigue al botón.
    // Sólo se cierra si el botón quedó fuera de la vista o tapado. Cerrarlo con cualquier scroll lo cerraba
    // con el scroll que el navegador (o Playwright) hace para llevar el botón a la vista al abrirlo.
    const onMove = (e: Event) => {
      if (popRef.current && e.target instanceof Node && popRef.current.contains(e.target)) return;
      const btn = btnRef.current;
      if (!btn || !isInView(btn) || isCovered(btn, popRef.current)) {
        // El foco estaba en un ítem: vuelve al ⋮ (sin traerlo a la vista) en vez de perderse en `body`.
        if (popRef.current?.contains(document.activeElement)) btn?.focus({ preventScroll: true });
        setOpen(false);
        return;
      }
      place();
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open]);

  useEffect(() => {
    if (open && allDisabled) setOpen(false);
  }, [open, allDisabled]);

  return (
    <div className={`menu-wrap ${className ?? ""}`}>
      <button
        ref={btnRef}
        type="button"
        className="icon-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label ?? labels.actions}
        title={label ?? labels.actions}
        disabled={allDisabled}
        onClick={toggleOpen}
      >
        {trigger ?? <MoreVertical size={20} />}
      </button>
      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popRef}
            className="menu-pop"
            role="menu"
            style={{ position: "fixed", top: pos.top, right: pos.right }}
            onKeyDown={(e) => {
              if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const els = Array.from(popRef.current?.querySelectorAll<HTMLElement>(menuItemSelector) ?? []);
              if (els.length === 0) return;
              const current = els.indexOf(document.activeElement as HTMLElement);
              let next: number;
              if (e.key === "Home") next = 0;
              else if (e.key === "End") next = els.length - 1;
              else if (e.key === "ArrowDown") next = current < els.length - 1 ? current + 1 : 0;
              else next = current > 0 ? current - 1 : els.length - 1;
              els[next]?.focus();
            }}
          >
            {items.map((item, i) => (
              <button
                key={i}
                type="button"
                role="menuitem"
                className={`menu-item ${item.danger ? "danger" : ""}`}
                disabled={item.disabled}
                aria-disabled={item.disabled}
                onClick={() => {
                  if (item.disabled) return;
                  setOpen(false);
                  btnRef.current?.focus();
                  item.onSelect();
                }}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}

const CLIPS = /^(auto|scroll|hidden|clip)$/;

/** El botón sigue a la vista: dentro de la ventana y de cada ancestro que lo recorta (scroll u overflow). */
function isInView(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  const visible = (box: { top: number; bottom: number; left: number; right: number }) =>
    rect.bottom > box.top && rect.top < box.bottom && rect.right > box.left && rect.left < box.right;
  if (!visible({ top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth })) return false;
  for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(node);
    if (!CLIPS.test(overflowX) && !CLIPS.test(overflowY)) continue;
    if (!visible(node.getBoundingClientRect())) return false;
  }
  return true;
}

/**
 * Algo tapa el centro del botón: p. ej. la barra fija de `AppShell` (el menú, que va por encima,
 * quedaría flotando sobre ella con el ⋮ escondido abajo) o el botón quedó con `visibility: hidden`.
 */
function isCovered(el: HTMLElement, pop: HTMLElement | null) {
  const rect = el.getBoundingClientRect();
  // Centro de la parte del botón que cae dentro de la ventana (si asoma apenas, el centro real queda afuera).
  const x = (Math.max(rect.left, 0) + Math.min(rect.right, window.innerWidth)) / 2;
  const y = (Math.max(rect.top, 0) + Math.min(rect.bottom, window.innerHeight)) / 2;
  const hit = document.elementFromPoint?.(x, y);
  return !!hit && !el.contains(hit) && !pop?.contains(hit);
}
