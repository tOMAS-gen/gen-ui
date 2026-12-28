import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatusPill } from "../src";

afterEach(cleanup);

const css = readFileSync(path.resolve(__dirname, "../src/styles/components/tag.css"), "utf8");
const layout = readFileSync(path.resolve(__dirname, "../src/styles/components/layout.css"), "utf8");
const regla = (selector: string, de = css) => de.match(new RegExp(`(?:^|\\n)${selector.replace(/[.>]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";

describe("StatusPill", () => {
  it("sin `wrap` es la de siempre: un renglón y el texto suelto", () => {
    const { container } = render(
      <StatusPill tone="success" dot>
        En línea
      </StatusPill>,
    );
    expect(container.innerHTML).toBe(
      '<span class="status-pill status-success"><span class="status-pill-dot" aria-hidden="true"></span>En línea</span>',
    );
    expect(regla(".status-pill")).toContain("white-space: nowrap");
  });

  it("con `wrap` el texto puede seguir en otro renglón, sin pasarse del ancho", () => {
    const { container } = render(
      <StatusPill tone="info" dot wrap className="propia">
        Programada para el miércoles
      </StatusPill>,
    );
    const pill = container.firstElementChild!;
    expect(pill.className).toBe("status-pill status-pill-wrap status-info propia");
    expect(pill.textContent).toBe("Programada para el miércoles");
    expect(pill.querySelector(".status-pill-text")).not.toBeNull();
    expect(regla(".status-pill-wrap")).toContain("max-width: 100%");
    expect(regla(".status-pill-wrap")).toContain("white-space: inherit");
    // Tiene que ganarle al renglón único de `.status-pill`: misma fuerza, así que va después.
    expect(css.indexOf(".status-pill-wrap {")).toBeGreaterThan(css.indexOf(".status-pill {"));
  });

  it("con `wrap` el punto queda a la altura del primer renglón", () => {
    const punto = regla(".status-pill-wrap > .status-pill-dot");
    expect(punto).toContain("align-self: flex-start");
    expect(punto).toContain("margin-top: calc((1lh - 6px) / 2)");
  });

  it("con `wrap` una palabra larga se corta dentro de la pill", () => {
    expect(regla(".status-pill-text")).toContain("min-width: 0");
    expect(regla(".status-pill-text")).toContain("overflow-wrap: break-word");
  });

  it("las acciones de `RecordRow` y el detalle de `DescriptionList` no pasan el ancho disponible", () => {
    expect(regla(".record-actions", layout)).toContain("max-width: 100%");
    expect(layout.match(/grid-template-columns: ([^;]+);\n\s+gap: 4px;/)?.[1]).toBe("minmax(0, 1fr)");
  });
});
