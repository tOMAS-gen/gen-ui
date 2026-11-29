import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "../src/components/DataTable";
import { RowActions, rowActionsColumn } from "../src/components/RowActions";

afterEach(cleanup);

type Server = { id: string; name: string; online: boolean };
const SERVERS: Server[] = [
  { id: "s1", name: "gen-node-01", online: true },
  { id: "s2", name: "gen-node-02", online: false },
];

function Table({ onRowClick, onRestart, onDelete }: { onRowClick: (s: Server) => void; onRestart: (s: Server) => void; onDelete: (s: Server) => void }) {
  return (
    <DataTable
      caption="Servidores"
      rows={SERVERS}
      rowKey={(s) => s.id}
      onRowClick={onRowClick}
      rowLabel={(s) => `Abrir ${s.name}`}
      columns={[
        { key: "name", header: "Servidor", render: (s: Server) => s.name },
        rowActionsColumn((s: Server) => (
          <RowActions
            label={s.name}
            primary={{ label: "Reiniciar", onSelect: () => onRestart(s), disabled: !s.online }}
            items={[
              { label: "Ver registros", onSelect: () => {} },
              s.online && { label: "Apagar", onSelect: () => {} },
              { label: "Eliminar", onSelect: () => onDelete(s), danger: true },
            ]}
          />
        )),
      ]}
    />
  );
}

describe("RowActions", () => {
  it("muestra la principal y el resto en el menú, con el nombre de la fila", () => {
    render(<Table onRowClick={vi.fn()} onRestart={vi.fn()} onDelete={vi.fn()} />);
    const group = screen.getByRole("group", { name: "Acciones: gen-node-01" });
    expect(within(group).getByRole("button", { name: "Reiniciar: gen-node-01" }).textContent).toBe("Reiniciar");
    const more = within(group).getByRole("button", { name: "Más acciones: gen-node-01" });
    expect(more.getAttribute("aria-haspopup")).toBe("menu");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("la principal deshabilitada no se puede usar", () => {
    const onRestart = vi.fn();
    render(<Table onRowClick={vi.fn()} onRestart={onRestart} onDelete={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Reiniciar: gen-node-02" });
    expect(button.hasAttribute("disabled")).toBe(true);
    fireEvent.click(button);
    expect(onRestart).not.toHaveBeenCalled();
  });

  it("click en una acción no abre la fila", () => {
    const onRowClick = vi.fn();
    const onRestart = vi.fn();
    render(<Table onRowClick={onRowClick} onRestart={onRestart} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Reiniciar: gen-node-01" }));
    expect(onRestart).toHaveBeenCalledWith(SERVERS[0]);
    expect(onRowClick).not.toHaveBeenCalled();
    // La fila sigue respondiendo fuera de las acciones.
    fireEvent.click(screen.getByText("gen-node-01"));
    expect(onRowClick).toHaveBeenCalledWith(SERVERS[0]);
  });

  it("Enter en una acción no navega la fila", () => {
    const onRowClick = vi.fn();
    render(<Table onRowClick={onRowClick} onRestart={vi.fn()} onDelete={vi.fn()} />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Reiniciar: gen-node-01" }), { key: "Enter" });
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("link", { name: "Abrir gen-node-01" }), { key: "Enter" });
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it("el menú omite las entradas condicionales, marca la destructiva y su click no abre la fila", () => {
    const onRowClick = vi.fn();
    const onDelete = vi.fn();
    render(<Table onRowClick={onRowClick} onRestart={vi.fn()} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole("button", { name: "Más acciones: gen-node-02" }));
    let menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["Ver registros", "Eliminar"]);
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Más acciones: gen-node-01" }));
    menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["Ver registros", "Apagar", "Eliminar"]);
    const eliminar = within(menu).getByRole("menuitem", { name: "Eliminar" });
    expect(eliminar.className).toContain("danger");
    fireEvent.click(eliminar);
    expect(onDelete).toHaveBeenCalledWith(SERVERS[0]);
    expect(onRowClick).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("Enter en un ítem del menú (que va en un portal) tampoco navega la fila", () => {
    const onRowClick = vi.fn();
    render(<Table onRowClick={onRowClick} onRestart={vi.fn()} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Más acciones: gen-node-01" }));
    const item = within(screen.getByRole("menu")).getByRole("menuitem", { name: "Ver registros" });
    expect(document.activeElement).toBe(item);
    fireEvent.keyDown(item, { key: "ArrowDown" });
    fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    fireEvent.keyDown(document.activeElement!, { key: " " });
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("con muchas filas no monta ningún menú hasta que se abre uno", () => {
    const rows = Array.from({ length: 300 }, (_, i) => ({ id: `s${i}`, name: `nodo-${i}` }));
    render(
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        onRowClick={() => {}}
        columns={[
          { key: "name", header: "Servidor", render: (r) => r.name },
          rowActionsColumn((r: { name: string }) => <RowActions label={r.name} items={[{ label: "Borrar", onSelect: () => {} }]} />),
        ]}
      />,
    );
    expect(screen.queryAllByRole("menu")).toHaveLength(0);
    expect(screen.queryAllByRole("menuitem")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Más acciones: nodo-150" }));
    expect(screen.getAllByRole("menu")).toHaveLength(1);
  });

  it("principal con href es un link; destructiva va en rojo", () => {
    render(<RowActions label="Pago 42" primary={{ label: "Ver", href: "/pagos/42" }} />);
    const link = screen.getByRole("link", { name: "Ver: Pago 42" });
    expect(link.getAttribute("href")).toBe("/pagos/42");
    cleanup();
    render(<RowActions primary={{ label: "Quitar", danger: true, onSelect: () => {} }} />);
    expect(screen.getByRole("button", { name: "Quitar" }).className).toContain("btn-danger");
    expect(screen.queryByRole("button", { name: "Más acciones" })).toBeNull();
  });

  it("sin acciones no muestra nada; sólo con ítems, sólo el menú", () => {
    const { container } = render(<RowActions primary={false} items={[null, undefined, false]} />);
    expect(container.innerHTML).toBe("");
    cleanup();
    render(<RowActions items={[{ label: "Duplicar", onSelect: () => {} }]} />);
    expect(screen.getByRole("button", { name: "Más acciones" })).toBeTruthy();
  });

  it("rowActionsColumn: encabezado sólo para lectores y alineada a la derecha", () => {
    render(<Table onRowClick={vi.fn()} onRestart={vi.fn()} onDelete={vi.fn()} />);
    const header = screen.getByRole("columnheader", { name: "Acciones" });
    expect(header.querySelector(".visually-hidden")).toBeTruthy();
    expect(header.style.textAlign).toBe("right");
    const col = rowActionsColumn(() => null, { key: "acciones", header: "Gestionar" });
    expect(col.key).toBe("acciones");
    expect(col.align).toBe("right");
  });
});

describe("DataTable con una columna interactiva", () => {
  it("la fila deja de ser un link: el link (con su nombre) pasa a la primera celda y no contiene controles", () => {
    render(<Table onRowClick={vi.fn()} onRestart={vi.fn()} onDelete={vi.fn()} />);
    const row = screen.getByText("gen-node-01").closest("tr")!;
    expect(row.getAttribute("role")).toBeNull();
    expect(row.hasAttribute("tabindex")).toBe(false);
    const link = screen.getByRole("link", { name: "Abrir gen-node-01" });
    expect(link.closest("td")).toBe(row.querySelector("td"));
    expect(link.getAttribute("tabindex")).toBe("0");
    // Ningún link tiene adentro botones u otros links (controles anidados).
    for (const l of screen.getAllByRole("link")) {
      expect(within(l).queryAllByRole("button")).toHaveLength(0);
    }
  });

  it("el link de la celda abre la fila con Enter y la fila sigue respondiendo al click", () => {
    const onRowClick = vi.fn();
    render(<Table onRowClick={onRowClick} onRestart={vi.fn()} onDelete={vi.fn()} />);
    fireEvent.keyDown(screen.getByRole("link", { name: "Abrir gen-node-02" }), { key: "Enter" });
    expect(onRowClick).toHaveBeenLastCalledWith(SERVERS[1]);
    fireEvent.click(screen.getByText("gen-node-01").closest("tr")!.querySelectorAll("td")[0]);
    expect(onRowClick).toHaveBeenLastCalledWith(SERVERS[0]);
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });

  it("los clicks en la celda interactiva (también fuera de los botones) no abren la fila", () => {
    const onRowClick = vi.fn();
    render(<Table onRowClick={onRowClick} onRestart={vi.fn()} onDelete={vi.fn()} />);
    const actionsCell = screen.getByRole("group", { name: "Acciones: gen-node-01" }).closest("td")!;
    fireEvent.click(actionsCell);
    fireEvent.keyDown(actionsCell, { key: "Enter" });
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("una columna interactiva propia (sin RowActions) también saca sus clicks de la fila", () => {
    const onRowClick = vi.fn();
    const onVerify = vi.fn();
    render(
      <DataTable
        rows={SERVERS}
        rowKey={(s) => s.id}
        onRowClick={onRowClick}
        columns={[
          { key: "name", header: "Servidor", render: (s: Server) => s.name },
          { key: "check", header: "Verificar", interactive: true, render: (s: Server) => <button onClick={() => onVerify(s)}>Verificar</button> },
        ]}
      />,
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Verificar" })[0]);
    expect(onVerify).toHaveBeenCalledWith(SERVERS[0]);
    expect(onRowClick).not.toHaveBeenCalled();
    // Sin rowLabel, el link se nombra con el contenido de la celda.
    expect(screen.getByRole("link", { name: "gen-node-01" })).toBeTruthy();
  });

  it("sin columnas interactivas la fila sigue siendo el link, como antes", () => {
    render(
      <DataTable
        rows={SERVERS}
        rowKey={(s) => s.id}
        onRowClick={vi.fn()}
        rowLabel={(s) => `Abrir ${s.name}`}
        columns={[{ key: "name", header: "Servidor", render: (s: Server) => s.name }]}
      />,
    );
    expect(screen.getByRole("link", { name: "Abrir gen-node-01" }).tagName).toBe("TR");
  });

  it("sin onRowClick no hay links y la columna de acciones no cambia nada más", () => {
    render(
      <DataTable
        rows={SERVERS}
        rowKey={(s) => s.id}
        columns={[{ key: "name", header: "Servidor", render: (s: Server) => s.name }, rowActionsColumn((s: Server) => <RowActions label={s.name} primary={{ label: "Ver", onSelect: () => {} }} />)]}
      />,
    );
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("la columna de acciones queda fija al borde derecho (encabezado y celdas)", () => {
    render(<Table onRowClick={vi.fn()} onRestart={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByRole("columnheader", { name: "Acciones" }).className).toContain("data-table-pinned");
    const cell = screen.getByRole("group", { name: "Acciones: gen-node-01" }).closest("td")!;
    expect(cell.className).toContain("data-table-pinned");
    expect(screen.getByText("gen-node-01").closest("td")!.className).toBe("");
    const col = rowActionsColumn(() => null);
    expect(col.interactive).toBe(true);
    expect(col.pinned).toBe(true);
  });

  it("el CSS fija la columna con sticky a la derecha y con fondo propio", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/styles/components/table.css"), "utf8");
    const rule = css.match(/\.data-table \.data-table-pinned \{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain("position: sticky");
    expect(rule).toContain("right: 0");
    expect(rule).toContain("background: var(--surface)");
  });
});
