import { cx } from "../lib/cx";

/** Logotipo de texto "›gen" + producto (work, saas, stock…). */
export function BrandLogo({ product, className, "aria-hidden": ariaHidden }: { product?: string; className?: string; "aria-hidden"?: boolean }) {
  return (
    <span className={cx("brand-logo", className)} aria-hidden={ariaHidden}>
      <span className="brand-gen">›gen</span>
      {product && <span className="brand-product">{product}</span>}
    </span>
  );
}
