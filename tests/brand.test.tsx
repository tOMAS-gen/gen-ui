import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppShell, AuthLayout, AuthSplit, BrandLogo, NavItem, PaletteIcon, SidebarNav, ToastProvider } from "../src";
import { emailThemes } from "../src/email/themes";
import { Gallery } from "../src/gallery/Gallery";
import { contrastRatio } from "../src/lib/contrast";

const leer = (archivo: string) => readFileSync(path.resolve(__dirname, "../src", archivo), "utf8");

beforeEach(() => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as never;
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("BrandLogo", () => {
  it("sin `mark` es el de texto de siempre, igual para todos los productos", () => {
    const { container } = render(<BrandLogo product="stock" className="x" />);
    expect(container.innerHTML).toBe('<span class="brand-logo x"><span class="brand-gen">›gen</span><span class="brand-product">stock</span></span>');
    cleanup();
    expect(render(<BrandLogo aria-hidden />).container.innerHTML).toBe('<span class="brand-logo" aria-hidden="true"><span class="brand-gen">›gen</span></span>');
  });

  it.each(["stacked", "line"] as const)("Palette Studio %s: dibujado, con nombre y sin texto que dependa de una fuente", (layout) => {
    render(<BrandLogo mark="palette" layout={layout} />);
    const logo = screen.getByRole("img", { name: "Palette Studio" });
    expect(logo.classList.contains(`brand-mark-${layout}`)).toBe(true);
    expect(logo.querySelectorAll("path")).toHaveLength(2);
    expect(logo.querySelector("text")).toBeNull();
    expect(logo.textContent).toBe("");
  });

  it("apilado, «Studio» va más abajo; en una línea, al lado", () => {
    const caja = (layout: "stacked" | "line") => {
      const { container } = render(<BrandLogo mark="palette" layout={layout} />);
      const [, , ancho, alto] = container.querySelector("svg")!.getAttribute("viewBox")!.split(" ").map(Number);
      cleanup();
      return ancho / alto;
    };
    expect(caja("stacked")).toBeCloseTo(2.38, 1);
    expect(caja("line")).toBeCloseTo(7.45, 1);
  });

  it("escondido no se anuncia", () => {
    render(<BrandLogo mark="palette" aria-hidden />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("PaletteIcon", () => {
  it("es decorativo salvo que tenga nombre", () => {
    const { container } = render(<PaletteIcon size={20} />);
    expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("svg")!.getAttribute("width")).toBe("20");
    cleanup();
    render(<PaletteIcon aria-label="Palette Studio" />);
    expect(screen.getByRole("img", { name: "Palette Studio" }).getAttribute("aria-hidden")).toBeNull();
  });
});

describe("dónde va cada uno", () => {
  const conMenu = (
    <AppShell
      brand={<BrandLogo mark="palette" />}
      brandCompact={<PaletteIcon aria-label="Palette Studio" />}
      sidebar={<SidebarNav><NavItem href="/" icon={PaletteIcon} label="Palette Studio" /></SidebarNav>}
    >
      x
    </AppShell>
  );

  it("AppShell: con el menú abierto, el logotipo; contraído, el ícono solo", () => {
    const { container } = render(conMenu);
    const barra = container.querySelector(".shell-topbar")!;
    expect(barra.querySelector(".brand-mark-line")).not.toBeNull();
    expect(barra.querySelector(".brand-icon")).toBeNull();
    fireEvent.click(container.querySelector(".drawer-collapse-desktop")!);
    expect(barra.querySelector(".brand-mark")).toBeNull();
    expect(barra.querySelector(".brand-icon")).not.toBeNull();
    expect(container.querySelector(".rail-link .brand-icon")).not.toBeNull();
  });

  it("AppShell: sin `brandCompact` el logotipo no cambia al contraer", () => {
    const { container } = render(<AppShell product="stock" sidebar={null}>x</AppShell>);
    fireEvent.click(container.querySelector(".drawer-collapse-desktop")!);
    expect(container.querySelector(".shell-topbar .brand-logo")!.textContent).toBe("›genstock");
  });

  it("AuthSplit y AuthLayout: `brand` reemplaza a ›gen", () => {
    for (const pantalla of [
      <AuthSplit key="s" title="Ingresá" brand={<BrandLogo mark="palette" layout="stacked" />}>x</AuthSplit>,
      <AuthLayout key="l" title="Ingresá" brand={<BrandLogo mark="palette" />}>x</AuthLayout>,
    ]) {
      const { container } = render(pantalla);
      expect(container.querySelector(".brand-mark")).not.toBeNull();
      expect(container.querySelector(".brand-gen")).toBeNull();
      cleanup();
    }
    const { container } = render(<AuthSplit title="Ingresá" product="stock">x</AuthSplit>);
    expect(container.querySelector(".auth-split-brand > .brand-logo.auth-split-logo")!.textContent).toBe("›genstock");
  });

  it("el catálogo muestra las dos formas y el ícono", () => {
    render(<ToastProvider><Gallery /></ToastProvider>);
    expect(screen.getAllByRole("img", { name: "Palette Studio" })).toHaveLength(2);
    expect(screen.getByRole("img", { name: "Ícono de Palette Studio" })).toBeTruthy();
  });
});

/* ---- Contraste: se lee del CSS que se publica ---- */

/** Las variables de la regla con exactamente ese selector. */
function variables(css: string, selector: string): Record<string, string> {
  const cuerpo = css.replace(/\/\*[\s\S]*?\*\//g, "").match(new RegExp(`(?:^|})\\s*${selector.replace(/[[\]"().*]/g, "\\$&")}\\s*{([^}]*)}`))?.[1];
  if (!cuerpo) throw new Error(`No está ${selector}`);
  return Object.fromEntries([...cuerpo.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]));
}
/** `color-mix(in srgb, a p%, b)`; con `transparent`, `b` es lo que hay debajo. */
const mezcla = (a: string, b: string, p: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, "0")).join("")}`;

const TOKENS = leer("styles/tokens.css");
const TEMA = leer("themes/palette.css");
const ACOTADO = leer("themes/palette-scope.css");
const MARCA = leer("styles/components/brand.css");
/** La marca acotada, y `body` cuando la marca abarca la pantalla (lo que se monta en portales). */
const ACOTADA = ':is([data-brand="palette"], body:has([data-brand="palette"] :is(.shell, .auth-split, .login-wrap)))';
const SUPERFICIES = ["--bg", "--surface", "--field", "--floating", "--hover-soft"];

describe.each([
  { tema: "claro", base: ":root", acotado: ACOTADA, suave: 0.08 },
  { tema: "oscuro", base: '[data-theme="dark"]', acotado: `[data-theme="dark"] ${ACOTADA}`, suave: 0.14 },
])("contraste AA de Palette Studio en $tema", ({ tema, base, acotado, suave }) => {
  const tokens = variables(TOKENS, base);
  const marca = variables(TEMA, base);

  it.each(SUPERFICIES)("texto y foco sobre %s, también con el fondo de selección", (superficie) => {
    const fondo = tokens[superficie];
    expect(contrastRatio(marca["--accent-text"], fondo)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(marca["--accent"], fondo)).toBeGreaterThanOrEqual(3);
    // En claro el fondo de selección se mezcla con --surface; en oscuro es transparente.
    const seleccion = mezcla(marca["--accent"], tema === "claro" ? tokens["--surface"] : fondo, suave);
    expect(contrastRatio(marca["--accent-text"], seleccion)).toBeGreaterThanOrEqual(4.5);
  });

  it("texto sobre el botón principal", () => {
    expect(contrastRatio(marca["--on-accent"], marca["--accent"])).toBeGreaterThanOrEqual(4.5);
  });

  it("el tema acotado tiene los mismos colores", () => {
    expect(variables(ACOTADO, acotado)).toMatchObject(marca);
  });

  it("un solo rojo de peligro, que se lee en toda superficie y sobre su propio fondo", () => {
    const v = variables(ACOTADO, acotado);
    expect(v).toMatchObject({
      "--danger-soft": "color-mix(in srgb, var(--danger) 8%, var(--surface))",
      "--color-danger": "var(--danger)",
      "--color-danger-bg": "var(--danger-soft)",
      "--color-danger-text": "var(--danger)",
    });
    // Las de los tokens y, en claro, las grises de gen saas.
    const fondos = [...SUPERFICIES.map((s) => tokens[s]), ...(tema === "claro" ? ["#dfe1e6", "#eceef1", "#e4e6ea", "#e1e4e8"] : [])];
    for (const fondo of fondos) expect(contrastRatio(v["--danger"], fondo)).toBeGreaterThanOrEqual(4.5);
    for (const superficie of [tokens["--surface"], ...(tema === "claro" ? ["#eceef1"] : [])])
      expect(contrastRatio(v["--danger"], mezcla(v["--danger"], superficie, 0.08))).toBeGreaterThanOrEqual(4.5);
  });

  it("las dos palabras del logotipo y el ícono", () => {
    const color = (clase: string) => {
      const oscuro = tema === "oscuro" ? '\\[data-theme="dark"\\] ' : "";
      return MARCA.match(new RegExp(`^${oscuro}\\.brand-[a-z]+-palette \\.${clase} { fill: (#[0-9a-f]{6}); }`, "m"))![1];
    };
    for (const superficie of SUPERFICIES) {
      expect(contrastRatio(color("brand-mark-first"), tokens[superficie])).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(color("brand-mark-second"), tokens[superficie])).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(color("brand-icon-tile"), tokens[superficie])).toBeGreaterThanOrEqual(3);
    }
    expect(contrastRatio(color("brand-icon-letter"), color("brand-icon-tile"))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(color("brand-icon-step"), color("brand-icon-tile"))).toBeGreaterThanOrEqual(3);
  });
});

it("contraste AA del correo de Palette Studio", () => {
  const t = emailThemes.palette;
  expect(contrastRatio(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
  for (const fondo of [t.bg, t.surface]) for (const texto of [t.accentText, t.text, t.muted]) expect(contrastRatio(texto, fondo)).toBeGreaterThanOrEqual(4.5);
});

it("ninguna regla deja el logotipo por debajo de su mínimo", () => {
  expect(MARCA).toMatch(/\.brand-mark-line \{[^}]*min-width: 140px/);
  expect(MARCA).toMatch(/\.brand-mark-stacked \{[^}]*min-width: 120px/);
});
