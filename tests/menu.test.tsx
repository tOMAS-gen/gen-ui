import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Menu } from "../src/components/Menu";
import { RowActions } from "../src/components/RowActions";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete (document as { elementFromPoint?: unknown }).elementFromPoint;
});

/** jsdom no tiene layout: el botón ⋮ ocupa el rectángulo que diga la prueba. */
function placeButton(top: number) {
  const rect = { top, bottom: top + 32, left: 900, right: 932, width: 32, height: 32, x: 900, y: top, toJSON: () => ({}) };
  vi.spyOn(HTMLButtonElement.prototype, "getBoundingClientRect").mockImplementation(() => rect as DOMRect);
}

const trigger = () => screen.getByRole("button", { name: "Más acciones" });

describe("Menu", () => {
  it("un scroll con el menú abierto no lo cierra: el menú sigue al botón", () => {
    placeButton(600);
    render(<Menu label="Más acciones" items={[{ label: "Bloquear", onSelect: () => {} }]} />);
    fireEvent.click(trigger());
    expect(screen.getByRole("menu").style.top).toBe("636px");

    // El scroll que hace el navegador (o Playwright) para llevar el botón a la vista llega después del clic.
    placeButton(300);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("menu").style.top).toBe("336px");
    expect(screen.getByRole("menuitem", { name: "Bloquear" })).toBeTruthy();
  });

  it("se cierra si el scroll deja el botón fuera de la vista", () => {
    placeButton(300);
    render(<Menu label="Más acciones" items={[{ label: "Bloquear", onSelect: () => {} }]} />);
    fireEvent.click(trigger());
    placeButton(-200);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("se cierra si el botón sale del área visible de un contenedor con scroll (p. ej. una tabla)", () => {
    placeButton(300);
    render(
      <div data-testid="scroller" style={{ overflowX: "auto" }}>
        <Menu label="Más acciones" items={[{ label: "Bloquear", onSelect: () => {} }]} />
      </div>,
    );
    const scroller = screen.getByTestId("scroller");
    scroller.getBoundingClientRect = () => ({ top: 0, bottom: 700, left: 0, right: 1000 }) as DOMRect;
    fireEvent.click(trigger());
    fireEvent.scroll(scroller);
    expect(screen.getByRole("menu")).toBeTruthy();

    scroller.getBoundingClientRect = () => ({ top: 0, bottom: 700, left: 0, right: 600 }) as DOMRect;
    fireEvent.scroll(scroller);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("si se cierra porque el ⋮ salió de la vista, el foco vuelve al ⋮ sin traerlo a la vista", () => {
    placeButton(300);
    render(<Menu label="Más acciones" items={[{ label: "Bloquear", onSelect: () => {} }]} />);
    fireEvent.click(trigger());
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Bloquear" }));
    const focus = vi.spyOn(HTMLButtonElement.prototype, "focus");
    placeButton(-200);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("se cierra si el scroll deja el ⋮ tapado (bajo la barra fija de AppShell), en vez de flotar sobre ella", () => {
    placeButton(300);
    render(
      <>
        <header data-testid="barra" />
        <Menu label="Más acciones" items={[{ label: "Bloquear", onSelect: () => {} }]} />
      </>,
    );
    // Como el navegador: una barra fija de 40px arriba y `null` fuera de la ventana.
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: (_x: number, y: number) => (y < 0 ? null : y < 40 ? screen.getByTestId("barra") : trigger()),
    });
    const scrollTo = (top: number) => {
      placeButton(top);
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
    };

    for (const [top, abierto] of [
      [200, true], // a la vista: el menú lo sigue
      [10, false], // bajo la barra
      [-28, false], // asoma 4px bajo la barra: su centro real ya está fuera de la ventana
    ] as const) {
      if (!screen.queryByRole("menu")) {
        placeButton(300);
        fireEvent.click(trigger());
      }
      scrollTo(top);
      expect(!!screen.queryByRole("menu"), `⋮ en ${top}px`).toBe(abierto);
    }
  });

  it("escucha scroll y resize sólo con el menú abierto: se quitan al cerrar y al desmontar", () => {
    placeButton(300);
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const listeners = (spy: typeof add) => spy.mock.calls.filter(([type]) => type === "scroll" || type === "resize");
    const { unmount } = render(<Menu label="Más acciones" items={[{ label: "Bloquear", onSelect: () => {} }]} />);
    expect(listeners(add)).toHaveLength(0);

    fireEvent.click(trigger());
    expect(listeners(add)).toHaveLength(2);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(listeners(remove)).toEqual(listeners(add));

    fireEvent.click(trigger());
    expect(listeners(add)).toHaveLength(4);
    unmount();
    expect(listeners(remove)).toEqual(listeners(add));
  });

  it("con todos los ítems deshabilitados el ⋮ queda deshabilitado y no abre", () => {
    placeButton(300);
    render(
      <Menu
        label="Más acciones"
        items={[
          { label: "Renombrar", onSelect: () => {}, disabled: true },
          { label: "Eliminar", onSelect: () => {}, disabled: true, danger: true },
        ]}
      />,
    );
    expect((trigger() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(trigger());
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("con al menos un ítem habilitado abre y el foco va a ese ítem", () => {
    placeButton(300);
    render(
      <Menu
        label="Más acciones"
        items={[
          { label: "Renombrar", onSelect: () => {}, disabled: true },
          { label: "Ver registros", onSelect: () => {} },
        ]}
      />,
    );
    expect((trigger() as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(trigger());
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Ver registros" }));
  });

  it("si con el menú abierto todos los ítems pasan a deshabilitados, se cierra", () => {
    placeButton(300);
    const { rerender } = render(<Menu label="Más acciones" items={[{ label: "Bloquear", onSelect: () => {} }]} />);
    fireEvent.click(trigger());
    rerender(<Menu label="Más acciones" items={[{ label: "Bloquear", onSelect: () => {}, disabled: true }]} />);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("RowActions con el menú deshabilitado", () => {
  it("el ⋮ de una fila sin acciones disponibles queda a la vista y deshabilitado, junto a la principal", () => {
    render(
      <RowActions
        label="gen-node-01"
        primary={{ label: "Reiniciar", onSelect: () => {} }}
        items={[{ label: "Apagar", onSelect: () => {}, disabled: true }]}
      />,
    );
    const more = screen.getByRole("button", { name: "Más acciones: gen-node-01" }) as HTMLButtonElement;
    expect(more.disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Reiniciar: gen-node-01" }) as HTMLButtonElement).disabled).toBe(false);
  });
});
