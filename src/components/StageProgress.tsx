"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { cx } from "../lib/cx";
import { Spinner } from "./Button";
import { AlertCircle, CheckCircle, ChevronDown, ChevronRight } from "./icons";
import { LogViewer } from "./LogViewer";

export type StageState = "pending" | "running" | "success" | "failure" | "skipped";

export type Stage = {
  key: string;
  label: string;
  state: StageState;
  /** Cuándo empezó y cuándo terminó; sin `finishedAt` y con `state: "running"`, el tiempo corre solo. */
  startedAt?: Date | string | number | null;
  finishedAt?: Date | string | number | null;
  /** Una línea corta bajo el nombre (por ejemplo, por qué falló). */
  detail?: ReactNode;
  /** Registro de la etapa. Con esto (o con `children`) la etapa se puede abrir. */
  log?: readonly string[];
  /** Aclaración debajo del registro (por ejemplo, «es solo el final»). */
  logNote?: ReactNode;
  /** Contenido propio dentro de la etapa abierta, encima del registro. */
  children?: ReactNode;
};

export const STAGE_STATE_LABELS: Record<StageState, string> = {
  pending: "Falta",
  running: "En curso",
  success: "Listo",
  failure: "Falló",
  skipped: "No se hizo",
};

const toTime = (value: Stage["startedAt"]): number | null => {
  if (value === null || value === undefined) return null;
  const t = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(t) ? null : t;
};

/** «8 s», «2 min 05 s», «1 h 03 min». */
export function formatStageDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  if (total < 60) return `${total} s`;
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return `${minutes} min ${String(total % 60).padStart(2, "0")} s`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
}

function StateIcon({ state }: { state: StageState }) {
  if (state === "running") return <Spinner />;
  if (state === "success") return <CheckCircle size={18} />;
  if (state === "failure") return <AlertCircle size={18} />;
  return <span className="stage-dot" />;
}

/**
 * Avance por etapas, al estilo de una ejecución de trabajos: cada una con su estado (girando, ✓ o ✗), cuánto tardó y su
 * registro, que se abre al tocarla y sigue el final. La que está en curso y la que falló arrancan abiertas; al terminar
 * bien se cierran solas, salvo que la persona las haya tocado o esté usando su registro (foco, clic o rueda adentro).
 * Lo elegido a mano se recuerda por `key`: para empezar de cero con otra ejecución, cambiá la `key` del componente.
 * El tiempo sale solo si hay `startedAt` y, al terminar, `finishedAt`. Todo el texto se dibuja como texto, nunca como HTML.
 */
export function StageProgress({
  stages,
  ariaLabel = "Avance",
  autoOpen = true,
  onToggle,
  stateLabels,
  emptyLogLabel = "Sin líneas todavía.",
  logHeight = 240,
  className,
}: {
  stages: readonly Stage[];
  ariaLabel?: string;
  /** Abrir sola la etapa en curso y la que falló. */
  autoOpen?: boolean;
  onToggle?: (key: string, open: boolean) => void;
  stateLabels?: Partial<Record<StageState, string>>;
  emptyLogLabel?: string;
  logHeight?: number | string;
  className?: string;
}) {
  const base = useId();
  const labels = { ...STAGE_STATE_LABELS, ...stateLabels };
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const running = stages.some((s) => s.state === "running" && toTime(s.startedAt) !== null);
  // `null` hasta montar: el servidor y el navegador no tienen la misma hora.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(timer);
      setNow(null);
    };
  }, [running]);

  const current = stages.find((s) => s.state === "failure") ?? stages.find((s) => s.state === "running") ?? (stages.length > 0 && stages.every((s) => s.state === "success" || s.state === "skipped") ? stages[stages.length - 1] : undefined);

  return (
    <div className={cx("stage-progress", className)}>
      {/* Se anuncia solo el cambio de etapa, no el reloj ni cada línea. */}
      <p className="visually-hidden" role="status">
        {current ? `${current.label}: ${labels[current.state]}` : ""}
      </p>
      <ol className="stage-list" aria-label={ariaLabel}>
        {stages.map((stage, index) => {
          const hasChildren = stage.children != null && stage.children !== false;
          const hasDetail = stage.detail != null && stage.detail !== false && stage.detail !== "";
          const expandable = stage.log !== undefined || hasChildren;
          const open = expandable && (manual[stage.key] ?? (autoOpen && (stage.state === "running" || stage.state === "failure")));
          const start = toTime(stage.startedAt);
          const end = toTime(stage.finishedAt) ?? (stage.state === "running" ? now : null);
          const duration = start !== null && end !== null ? formatStageDuration(end - start) : "";
          const id = `${base}-${index}`;
          const idle = stage.state === "pending" || stage.state === "skipped";
          // Quien está usando el registro no lo pierde cuando la etapa termina y se cerraría sola.
          const pin = () => setManual((m) => (m[stage.key] === undefined ? { ...m, [stage.key]: true } : m));
          const head = (
            <>
              <span className="stage-chevron" aria-hidden="true">
                {expandable ? open ? <ChevronDown size={18} /> : <ChevronRight size={18} /> : null}
              </span>
              <span className="stage-icon" aria-hidden="true">
                <StateIcon state={stage.state} />
              </span>
              <span className="stage-label">{stage.label}</span>
              <span className="visually-hidden">, {labels[stage.state]}</span>
              {/* El reloj que corre queda fuera del nombre del botón: si no, se vuelve a leer cada segundo. */}
              <span className="stage-time" aria-hidden={idle || stage.state === "running" ? true : undefined} suppressHydrationWarning>
                {idle ? labels[stage.state] : duration}
              </span>
            </>
          );
          return (
            <li key={stage.key} className="stage" data-state={stage.state}>
              {expandable ? (
                <button
                  type="button"
                  className="stage-head"
                  aria-expanded={open}
                  aria-controls={open ? id : undefined}
                  aria-describedby={hasDetail ? `${id}-detail` : undefined}
                  onClick={() => {
                    setManual((m) => ({ ...m, [stage.key]: !open }));
                    onToggle?.(stage.key, !open);
                  }}
                >
                  {head}
                </button>
              ) : (
                <div className="stage-head">{head}</div>
              )}
              {hasDetail && (
                <div className="stage-detail" id={`${id}-detail`}>
                  {stage.detail}
                </div>
              )}
              {open && (
                <div className="stage-body" id={id} onFocus={pin} onPointerDown={pin} onWheel={pin} onTouchStart={pin}>
                  {stage.children}
                  {stage.log !== undefined && (
                    <LogViewer label={`Registro de ${stage.label}`} lines={stage.log} height={logHeight} emptyLabel={emptyLogLabel} defaultFollow />
                  )}
                  {stage.logNote != null && stage.logNote !== false && <p className="muted">{stage.logNote}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
