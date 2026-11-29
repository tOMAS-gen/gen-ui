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
