import type { SVGProps } from "react";
import { cx } from "../lib/cx";
import { PALETTE_NAME, paletteIcon, paletteLogo } from "../lib/paletteMark";
import type { IconProps } from "./icons";

/** Marcas con logotipo propio, dibujado. Las demás se escriben «›gen» + producto. */
export type BrandMark = "palette";

/**
 * Logotipo. Sin `mark`, el de texto: "›gen" + producto (work, saas, stock…). Con `mark`, el dibujado de esa marca, en
 * curvas (no carga fuentes) y con los colores que le tocan al tema claro u oscuro.
 *
 * `layout` vale solo con `mark`: `stacked` donde hay lugar y el texto va a la izquierda (centrado parece corrido);
 * `line` en barras y encabezados centrados. Ninguno puede quedar más chico que su mínimo (120 y 140 px de ancho): si no
 * entra, va el ícono (`PaletteIcon`), nunca los dos juntos.
 */
export function BrandLogo({
  product,
  mark,
  layout = "line",
  className,
  "aria-hidden": ariaHidden,
}: {
  product?: string;
  mark?: BrandMark;
  layout?: "stacked" | "line";
  className?: string;
  "aria-hidden"?: boolean;
}) {
  if (mark === "palette") {
    const { viewBox, palette, studio } = paletteLogo[layout];
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={viewBox}
        className={cx("brand-mark brand-mark-palette", `brand-mark-${layout}`, className)}
        focusable="false"
        {...named(ariaHidden ? undefined : PALETTE_NAME)}
      >
        <path className="brand-mark-first" d={palette} />
        <path className="brand-mark-second" d={studio} />
      </svg>
    );
  }
  return (
    <span className={cx("brand-logo", className)} aria-hidden={ariaHidden}>
      <span className="brand-gen">›gen</span>
      {product && <span className="brand-product">{product}</span>}
    </span>
  );
}

/**
 * Ícono de Palette Studio, para donde el logotipo no entra (menú contraído, una fila del menú). Se usa como cualquier otro
 * de `@gen/ui/icons`: decorativo salvo que lleve `aria-label`. Mínimo 16 px. Sus colores son fijos: `color` no lo cambia.
 */
export function PaletteIcon({ size = 24, color: _color, fill: _fill, className, ...props }: IconProps) {
  const { viewBox, radius, transform, letter, step } = paletteIcon;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={viewBox}
      className={cx("brand-icon brand-icon-palette", className)}
      focusable="false"
      {...named(props["aria-label"])}
      {...props}
    >
      <rect className="brand-icon-tile" width="100" height="100" rx={radius} />
      <g transform={transform}>
        <path className="brand-icon-letter" d={letter} />
        <path className="brand-icon-step" d={step} />
      </g>
    </svg>
  );
}

/** Con nombre es una imagen; sin él, decorativo. */
function named(label: string | undefined): SVGProps<SVGSVGElement> {
  return label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
}
