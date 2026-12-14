import { useEffect, useRef, type ComponentType, type HTMLAttributes, type ReactNode } from "react";
import { cx } from "../lib/cx";
import type { IconProps } from "./icons";

/** Encabezado de página: ícono compacto + título 24/700 + descripción + acciones. */
export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  icon?: ComponentType<IconProps>;
  actions?: ReactNode;
  /** Contenido extra bajo el título (migas, estado…). */
  children?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-heading">
        {Icon && (
          <span className="page-header-icon">
            <Icon size={22} aria-hidden="true" />
          </span>
        )}
        <div className="page-header-copy">
          <h1>{title}</h1>
          {description && <p>{description}</p>}
          {children}
        </div>
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  );
}

/** Columna de bloques de página con 16px entre sí. */
export function PageStack({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("page-stack", className)} {...props} />;
}

/** Panel de sección con título 14/600 y acciones opcionales. */
export function SectionPanel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("section-panel", className)}>
      {(title || actions) && (
        <div className="section-panel-head">
          {title && <h2>{title}</h2>}
          {actions && <div className="section-panel-actions">{actions}</div>}
        </div>
      )}
      {description && <p className="section-panel-description">{description}</p>}
      {children}
    </section>
  );
}

/** Rótulo de sección 11/700 en mayúsculas. */
export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("section-label", className)}>{children}</span>;
}

/** Lista densa de registros (filas con identidad, meta y acciones). */
export function RecordList({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("record-list", className)}>{children}</div>;
}

export function RecordRow({
  title,
  subtitle,
  leading,
  meta,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  leading?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="card">
      <div className="record-row">
        {leading}
        <div className="record-identity">
          <strong>{title}</strong>
          {subtitle && <span className="muted">{subtitle}</span>}
        </div>
        {meta && <div className="record-meta">{meta}</div>}
        {actions && <div className="record-actions">{actions}</div>}
      </div>
    </div>
  );
}

/** Lista clave/valor (dl). */
export function DescriptionList({ items }: { items: { term: ReactNode; detail: ReactNode }[] }) {
  return (
    <dl className="detail-metadata">
      {items.map((it, i) => (
        <div key={i} style={{ display: "contents" }}>
          <dt className="muted">{it.term}</dt>
          <dd>{it.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Contenido principal con un panel lateral fijo a la derecha (lista + detalle). El panel queda pegado mientras la lista
 * scrollea y, cuando el contenedor es angosto, se apila debajo del contenido. Sin `aside`, el contenido ocupa todo.
 *
 * `asideKey` identifica lo que muestra el panel (el id de lo seleccionado): cuando cambia y el panel está apilado, se
 * lleva a la vista y recibe el foco, para que no quede fuera de pantalla. Al montar no hace nada.
 */
export function SplitLayout({
  children,
  aside,
  asideLabel,
  asideKey,
  className,
}: {
  children: ReactNode;
  aside?: ReactNode;
  /** Nombre accesible del panel lateral («Detalle de la dirección»). */
  asideLabel: string;
  asideKey?: string | null;
  className?: string;
}) {
  const main = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const last = useRef(asideKey);

  useEffect(() => {
    if (last.current === asideKey) return;
    last.current = asideKey;
    const el = panel.current;
    if (!asideKey || !el || !main.current || el.offsetTop <= main.current.offsetTop) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView?.({ block: "start" });
  }, [asideKey]);

  return (
    <div className={cx("split-layout", className)}>
      <div className={cx("split-layout-grid", Boolean(aside) && "has-aside")}>
        <div ref={main} className="split-layout-main">
          {children}
        </div>
        {aside ? (
          <aside ref={panel} className="split-layout-aside" aria-label={asideLabel} tabIndex={-1}>
            {aside}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
