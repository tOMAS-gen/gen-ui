import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable, type DataGroup } from "../src/components/DataTable";
import { SplitLayout } from "../src/components/Layout";

afterEach(cleanup);

type Address = { id: string; name: string };
const COLUMNS = [{ key: "name", header: "Dirección", render: (a: Address) => a.name }];
const A = { id: "a", name: "saas.gen.net.ar" };
const B = { id: "b", name: "tienda.acme.com.ar" };
const GROUPS: DataGroup<Address>[] = [
  { key: "gen.net.ar", label: "gen.net.ar", meta: "1 dirección · todas bien", rows: [A] },
  { key: "acme.com.ar", label: "acme.com.ar", rows: [B], collapsed: true },
];

describe("DataTable: fila elegida", () => {
  const table = (onRowClick = vi.fn()) => render(<DataTable columns={COLUMNS} rows={[A, B]} rowKey={(a) => a.id} isRowSelected={(a) => a.id === "b"} onRowClick={onRowClick} rowLabel={(a) => `Ver ${a.name}`} />);

  it("marca la elegida con aria-selected en la fila y aria-current en su link", () => {
    table();
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.map((r) => r.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    expect(screen.getByRole("link", { name: "Ver tienda.acme.com.ar" }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("link", { name: "Ver saas.gen.net.ar" }).getAttribute("aria-current")).toBeNull();
  });

  it("se elige con un click en la fila o con Enter en el link", () => {
    const onRowClick = vi.fn();
    table(onRowClick);
    fireEvent.click(screen.getByText("saas.gen.net.ar"));
    fireEvent.keyDown(screen.getByRole("link", { name: "Ver tienda.acme.com.ar" }), { key: "Enter" });
    expect(onRowClick.mock.calls.map(([a]) => a.id)).toEqual(["a", "b"]);
  });

  it("sin isRowSelected las filas no llevan aria-selected", () => {
    render(<DataTable columns={COLUMNS} rows={[A]} rowKey={(a) => a.id} />);
    expect(screen.getAllByRole("row")[1].hasAttribute("aria-selected")).toBe(false);
  });
});

describe("DataTable: grupos", () => {
  it("un encabezado de columnas para todos, cada grupo con su resumen, y el plegado sin filas", () => {
    const onToggle = vi.fn();
    render(<DataTable columns={COLUMNS} groups={GROUPS} onToggleGroup={onToggle} rowKey={(a) => a.id} />);
    expect(screen.getAllByRole("columnheader")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "gen.net.ar" }).getAttribute("aria-expanded")).toBe("true");
    const closed = screen.getByRole("button", { name: "acme.com.ar" });
    expect(closed.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByText("1 dirección · todas bien")).toBeTruthy();
    expect(screen.queryByText("tienda.acme.com.ar")).toBeNull();
    fireEvent.click(closed);
    expect(onToggle).toHaveBeenCalledWith("acme.com.ar");
  });

  it("sin onToggleGroup no hay botón y se ven todas las filas", () => {
    render(<DataTable columns={COLUMNS} groups={GROUPS} rowKey={(a) => a.id} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("tienda.acme.com.ar")).toBeTruthy();
  });

  it("sin grupos muestra el vacío", () => {
    render(<DataTable columns={COLUMNS} groups={[]} rowKey={(a: Address) => a.id} empty="Nada todavía" />);
    expect(screen.getByText("Nada todavía")).toBeTruthy();
  });
});

describe("SplitLayout", () => {
  it("muestra el contenido y el panel con su nombre", () => {
    render(
      <SplitLayout asideLabel="Detalle" aside={<p>saas</p>}>
        <p>lista</p>
      </SplitLayout>,
    );
    expect(within(screen.getByRole("complementary", { name: "Detalle" })).getByText("saas")).toBeTruthy();
    expect(screen.getByText("lista")).toBeTruthy();
  });

  it("sin aside no dibuja el panel", () => {
    render(
      <SplitLayout asideLabel="Detalle">
        <p>lista</p>
      </SplitLayout>,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("apilado, al cambiar asideKey lleva el panel a la vista y le da el foco; al montar y lado a lado, no", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    let stacked = true;
    const offset = vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
      return this.tagName === "ASIDE" && stacked ? 600 : 0;
    });
    const view = (key: string) => (
      <SplitLayout asideLabel="Detalle" asideKey={key} aside={<p>{key}</p>}>
        <p>lista</p>
      </SplitLayout>
    );
    const { rerender } = render(view("a"));
    expect(scroll).not.toHaveBeenCalled();
    rerender(view("b"));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(screen.getByRole("complementary"));
    stacked = false;
    rerender(view("c"));
    expect(scroll).toHaveBeenCalledTimes(1);
    offset.mockRestore();
  });

  it("los estilos apilan el panel y lo fijan solo cuando hay ancho", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/styles/components/layout.css"), "utf8");
    expect(css).toContain("container-type: inline-size");
    expect(css).toMatch(/@container \(min-width: 880px\)[\s\S]*position: sticky/);
  });
});
