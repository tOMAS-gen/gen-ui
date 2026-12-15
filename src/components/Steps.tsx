"use client";

import { cx } from "../lib/cx";

export type StepItem = { key: string; label: string };

/**
 * Indicador de pasos de un asistente: «1 Repositorio · 2 Dirección · …». El paso actual lleva `aria-current="step"`. Con
 * `onSelect`, los pasos ya hechos (los anteriores al actual) se pueden tocar para volver; los que faltan, nunca.
 */
export function Steps({
  items,
  current,
  onSelect,
  ariaLabel = "Pasos",
  className,
}: {
  items: StepItem[];
  /** `key` del paso en el que se está. */
  current: string;
  onSelect?: (key: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const at = items.findIndex((i) => i.key === current);
  return (
    <ol className={cx("steps", className)} aria-label={ariaLabel}>
      {items.map((item, index) => {
        const state = index < at ? "done" : index === at ? "current" : "pending";
        const content = (
          <>
            <span className="step-number">{index + 1}</span>
            {item.label}
          </>
        );
        return (
          <li key={item.key} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            {state === "done" && onSelect ? (
              <button type="button" className="step" onClick={() => onSelect(item.key)}>
                {content}
              </button>
            ) : (
              <span className="step">{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
