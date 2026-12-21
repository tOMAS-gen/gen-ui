"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cx } from "../lib/cx";
import { Button, IconButton } from "./Button";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Minus, Plus } from "./icons";

/** La forma del lugar. `corner`: un rectángulo con la esquina de arriba a la izquierda redondeada y grande. */
export type PhotoShape = "rectangle" | "arch" | "corner" | "circle";

/**
 * Qué parte de la foto se ve, sin recortarla. `x` e `y` van de 0 a 1 desde arriba a la izquierda: el punto que queda a la
 * vista. `zoom` es cuánto se acerca; 1 es la foto llenando el lugar.
 */
export type PhotoFraming = { x: number; y: number; zoom: number };

export const CENTERED_FRAMING: PhotoFraming = { x: 0.5, y: 0.5, zoom: 1 };
export const MAX_PHOTO_ZOOM = 4;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const round = (n: number) => Math.round(n * 10_000) / 10_000;

/** Deja el encuadre dentro de lo que vale, con cuatro decimales. */
export function clampFraming({ x, y, zoom }: PhotoFraming, maxZoom = MAX_PHOTO_ZOOM): PhotoFraming {
  return { x: round(clamp(x, 0, 1)), y: round(clamp(y, 0, 1)), zoom: round(clamp(zoom, 1, maxZoom)) };
}

/**
 * Cuánto sobra de la foto, en píxeles, a lo ancho y a lo alto del lugar: es lo que se puede correr. Con 0 en un eje, moverla
 * ahí no cambia nada.
 */
export function framingOverflow(frame: { width: number; height: number }, photo: { width: number; height: number }, zoom: number) {
  if (!(frame.width > 0 && frame.height > 0 && photo.width > 0 && photo.height > 0)) return { x: 0, y: 0 };
  const cover = Math.max(frame.width / photo.width, frame.height / photo.height) * zoom;
  return { x: Math.max(0, photo.width * cover - frame.width), y: Math.max(0, photo.height * cover - frame.height) };
}

/** El encuadre después de arrastrar la foto `dx`, `dy` píxeles: el punto que se agarró queda bajo el dedo. */
export function dragFraming(from: PhotoFraming, delta: { dx: number; dy: number }, overflow: { x: number; y: number }, maxZoom = MAX_PHOTO_ZOOM): PhotoFraming {
  const move = (at: number, d: number, extra: number) => (extra > 0.5 ? at - d / extra : at);
  return clampFraming({ x: move(from.x, delta.dx, overflow.x), y: move(from.y, delta.dy, overflow.y), zoom: from.zoom }, maxZoom);
}

const photoStyle = ({ x, y, zoom }: PhotoFraming): CSSProperties => {
  const point = `${round(x * 100)}% ${round(y * 100)}%`;
  return { objectPosition: point, transformOrigin: point, transform: `scale(${zoom})` };
};
const frameStyle = (ratio: string): CSSProperties => ({ aspectRatio: ratio.replace(":", " / ") });

export type PhotoFrameProps = {
  src: string;
  /** Qué se ve en la foto. Vacío, si al lado ya hay un texto que la nombra. */
  alt: string;
  shape?: PhotoShape;
  /** Ancho:alto del lugar, por ejemplo «4:5». */
  ratio?: string;
  framing?: PhotoFraming;
  className?: string;
};

/** Una foto entera dentro de un lugar con forma y proporción: el archivo no se recorta, solo se acomoda. */
export function PhotoFrame({ src, alt, shape = "rectangle", ratio = "4:5", framing = CENTERED_FRAMING, className }: PhotoFrameProps) {
  return (
    <span className={cx("photo-frame", `photo-frame-${shape}`, className)} style={frameStyle(ratio)}>
      <img src={src} alt={alt} loading="lazy" draggable={false} style={photoStyle(framing)} />
    </span>
  );
}

export type PhotoFrameEditorLabels = {
  photo: string;
  hint: string;
  zoom: string;
  zoomIn: string;
  zoomOut: string;
  left: string;
  right: string;
  up: string;
  down: string;
  center: string;
  move: string;
};
export const PHOTO_FRAME_EDITOR_LABELS: PhotoFrameEditorLabels = {
  photo: "Acomodar la foto",
  hint: "Arrastrá la foto para moverla. También podés usar los botones o las flechas del teclado.",
  zoom: "Acercar la foto",
  zoomIn: "Acercar",
  zoomOut: "Alejar",
  left: "Mover la foto a la izquierda",
  right: "Mover la foto a la derecha",
  up: "Mover la foto hacia arriba",
  down: "Mover la foto hacia abajo",
  center: "Centrar",
  move: "Mover la foto",
};

export type PhotoFrameEditorProps = Omit<PhotoFrameProps, "framing"> & {
  value: PhotoFraming;
  onChange: (framing: PhotoFraming) => void;
  maxZoom?: number;
  disabled?: boolean;
  labels?: Partial<PhotoFrameEditorLabels>;
};

/** Píxeles que mueve cada toque de una flecha (con Mayúsculas, cinco veces más) y cuánto acerca cada paso. */
const STEP = 12;
const ZOOM_STEP = 0.1;

type Point = { x: number; y: number };
const middle = (points: Point[]): Point => ({ x: points.reduce((t, p) => t + p.x, 0) / points.length, y: points.reduce((t, p) => t + p.y, 0) / points.length });
const spread = ([a, b]: Point[]) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Acomodar una foto en su lugar: arrastrando (con dos dedos, también acerca), con las flechas y `+`/`-`, o con los botones.
 * Se ve igual que `PhotoFrame`. Mientras el dedo está sobre la foto la página no se corre.
 */
export function PhotoFrameEditor({ src, alt, shape = "rectangle", ratio = "4:5", value, onChange, maxZoom = MAX_PHOTO_ZOOM, disabled, labels, className }: PhotoFrameEditorProps) {
  const L = { ...PHOTO_FRAME_EDITOR_LABELS, ...labels };
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [photo, setPhoto] = useState({ width: 0, height: 0 });
  const [place, setPlace] = useState({ width: 0, height: 0 });
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const start = useRef<{ from: PhotoFraming; at: Point; spread: number } | null>(null);
  // El último valor pedido: varios movimientos entre dos dibujos no se pisan.
  const current = useRef(value);
  useEffect(() => {
    current.current = value;
  }, [value]);

  const measure = useCallback(() => {
    const img = image.current;
    const box = frame.current;
    if (img?.naturalWidth) setPhoto({ width: img.naturalWidth, height: img.naturalHeight });
    if (box) setPlace({ width: box.clientWidth, height: box.clientHeight });
  }, []);
  // La imagen puede haber cargado antes de que React escuche su evento, y el lugar medir 0 hasta que se abre el diálogo.
  useEffect(() => {
    measure();
    if (typeof ResizeObserver === "undefined" || !frame.current) return;
    const observer = new ResizeObserver(measure);
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [measure, src]);

  const overflow = (zoom: number) => framingOverflow(place, photo, zoom);
  const set = (next: PhotoFraming) => {
    const last = current.current;
    if (disabled || (next.x === last.x && next.y === last.y && next.zoom === last.zoom)) return;
    current.current = next;
    onChange(next);
  };
  const move = (dx: number, dy: number) => set(dragFraming(current.current, { dx, dy }, overflow(current.current.zoom), maxZoom));
  const zoomTo = (zoom: number) => set(clampFraming({ ...current.current, zoom }, maxZoom));

  /** Un dedo que se suma o se levanta empieza de nuevo desde donde quedó: la foto no salta. */
  const restart = () => {
    const points = [...pointers.current.values()];
    start.current = points.length ? { from: current.current, at: middle(points), spread: points.length === 2 ? spread(points) : 0 } : null;
    setDragging(points.length > 0);
  };
  const onPointerDown = (e: ReactPointerEvent) => {
    if (disabled || e.button !== 0 || pointers.current.size === 2) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    restart();
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !start.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const points = [...pointers.current.values()];
    const { from, at, spread: opened } = start.current;
    const zoom = points.length === 2 && opened > 0 ? clampFraming({ ...from, zoom: from.zoom * (spread(points) / opened) }, maxZoom).zoom : from.zoom;
    const now = middle(points);
    set(dragFraming({ ...from, zoom }, { dx: now.x - at.x, dy: now.y - at.y }, overflow(zoom), maxZoom));
  };
  const onPointerEnd = (e: ReactPointerEvent) => {
    if (pointers.current.delete(e.pointerId)) restart();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? STEP * 5 : STEP;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => move(-step, 0),
      ArrowRight: () => move(step, 0),
      ArrowUp: () => move(0, -step),
      ArrowDown: () => move(0, step),
      "+": () => zoomTo(current.current.zoom + ZOOM_STEP),
      "=": () => zoomTo(current.current.zoom + ZOOM_STEP),
      "-": () => zoomTo(current.current.zoom - ZOOM_STEP),
    };
    const action = e.ctrlKey || e.metaKey || e.altKey ? undefined : actions[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  };

  const extra = overflow(value.zoom);
  const stuckX = extra.x <= 0.5;
  const stuckY = extra.y <= 0.5;
  const centered = value.x === 0.5 && value.y === 0.5 && value.zoom === 1;

  return (
    <div className={cx("photo-frame-editor", disabled && "is-disabled", className)}>
      <div
        ref={frame}
        className={cx("photo-frame", `photo-frame-${shape}`, "photo-frame-editable", dragging && "is-dragging")}
        style={frameStyle(ratio)}
        role="group"
        aria-label={`${L.photo}${alt ? `: ${alt}` : ""}`}
        aria-describedby={`${id}-hint`}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
      >
        <img ref={image} src={src} alt={alt} draggable={false} onLoad={measure} style={photoStyle(value)} />
      </div>
      <p className="field-hint" id={`${id}-hint`}>
        {L.hint}
      </p>
      <div className="photo-frame-controls">
        <div className="photo-frame-zoom">
          <IconButton label={L.zoomOut} disabled={disabled || value.zoom <= 1} onClick={() => zoomTo(current.current.zoom - ZOOM_STEP)}>
            <Minus size={18} />
          </IconButton>
          <input
            type="range"
            aria-label={L.zoom}
            aria-valuetext={`${Math.round(value.zoom * 100)} %`}
            min={1}
            max={maxZoom}
            step={0.01}
            value={value.zoom}
            disabled={disabled}
            onChange={(e) => zoomTo(Number(e.target.value))}
          />
          <IconButton label={L.zoomIn} disabled={disabled || value.zoom >= maxZoom} onClick={() => zoomTo(current.current.zoom + ZOOM_STEP)}>
            <Plus size={18} />
          </IconButton>
        </div>
        <div className="photo-frame-move" role="group" aria-label={L.move}>
          <IconButton label={L.left} disabled={disabled || stuckX} onClick={() => move(-STEP, 0)}>
            <ArrowLeft size={18} />
          </IconButton>
          <IconButton label={L.up} disabled={disabled || stuckY} onClick={() => move(0, -STEP)}>
            <ArrowUp size={18} />
          </IconButton>
          <IconButton label={L.down} disabled={disabled || stuckY} onClick={() => move(0, STEP)}>
            <ArrowDown size={18} />
          </IconButton>
          <IconButton label={L.right} disabled={disabled || stuckX} onClick={() => move(STEP, 0)}>
            <ArrowRight size={18} />
          </IconButton>
          <Button size="sm" variant="ghost" disabled={disabled || centered} onClick={() => set(CENTERED_FRAMING)}>
            {L.center}
          </Button>
        </div>
      </div>
    </div>
  );
}
