import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CENTERED_FRAMING, clampFraming, dragFraming, framingOverflow, PhotoFrame, PhotoFrameEditor, type PhotoFraming } from "../src/components/PhotoFrame";

// Un lugar de 200 × 250 y una foto apaisada de 1000 × 500: llenándolo mide 500 × 250 y sobran 300 a lo ancho.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(200);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(250);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLImageElement.prototype, "naturalHeight", "get").mockReturnValue(500);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Editor({ inicial = CENTERED_FRAMING, alCambiar, disabled }: { inicial?: PhotoFraming; alCambiar?: (f: PhotoFraming) => void; disabled?: boolean }) {
  const [value, setValue] = useState(inicial);
  return (
    <PhotoFrameEditor
      src="foto.jpg"
      alt="Los novios"
      value={value}
      disabled={disabled}
      onChange={(f) => {
        setValue(f);
        alCambiar?.(f);
      }}
    />
  );
}
const lugar = () => screen.getByRole("group", { name: "Acomodar la foto: Los novios" });
const foto = () => screen.getByAltText("Los novios");
const boton = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const dedo = (tipo: "pointerDown" | "pointerMove" | "pointerUp", pointerId: number, clientX: number, clientY: number) => {
  const e = new MouseEvent(tipo.toLowerCase(), { bubbles: true, clientX, clientY, button: 0 });
  Object.defineProperty(e, "pointerId", { value: pointerId });
  fireEvent(lugar(), e);
};

describe("las cuentas del encuadre", () => {
  it("cuánto sobra de la foto en cada eje, también acercada", () => {
    const f = { width: 1000, height: 500 };
    expect(framingOverflow({ width: 200, height: 250 }, f, 1)).toEqual({ x: 300, y: 0 });
    expect(framingOverflow({ width: 200, height: 250 }, f, 2)).toEqual({ x: 800, y: 250 });
    expect(framingOverflow({ width: 0, height: 0 }, f, 1)).toEqual({ x: 0, y: 0 });
  });
  it("arrastrar a la derecha muestra lo de la izquierda; donde no sobra, no se mueve", () => {
    expect(dragFraming(CENTERED_FRAMING, { dx: 30, dy: 40 }, { x: 300, y: 0 })).toEqual({ x: 0.4, y: 0.5, zoom: 1 });
    expect(dragFraming(CENTERED_FRAMING, { dx: 9999, dy: 0 }, { x: 300, y: 0 }).x).toBe(0);
  });
  it("nada queda fuera de lo que vale", () => {
    expect(clampFraming({ x: -1, y: 3, zoom: 9 })).toEqual({ x: 0, y: 1, zoom: 4 });
    expect(clampFraming({ x: 0.123456, y: 0.5, zoom: 0.2 })).toEqual({ x: 0.1235, y: 0.5, zoom: 1 });
  });
});

describe("PhotoFrame", () => {
  it("dibuja el encuadre con la forma y la proporción del lugar", () => {
    const { container } = render(<PhotoFrame src="foto.jpg" alt="Los novios" shape="arch" ratio="3:4" framing={{ x: 0.1, y: 0.8, zoom: 1.8 }} />);
    expect(container.firstElementChild!.className).toBe("photo-frame photo-frame-arch");
    expect((container.firstElementChild as HTMLElement).style.aspectRatio).toBe("3 / 4");
    expect(foto().style.objectPosition).toBe("10% 80%");
    expect(foto().style.transformOrigin).toBe("10% 80%");
    expect(foto().style.transform).toBe("scale(1.8)");
  });
});

describe("PhotoFrameEditor", () => {
  it("se arrastra, y la foto acompaña al dedo", () => {
    render(<Editor />);
    dedo("pointerDown", 1, 100, 100);
    dedo("pointerMove", 1, 115, 100);
    dedo("pointerMove", 1, 130, 100);
    expect(foto().style.objectPosition).toBe("40% 50%");
    dedo("pointerUp", 1, 130, 100);
    dedo("pointerMove", 1, 10, 100);
    expect(foto().style.objectPosition).toBe("40% 50%");
  });
  it("con dos dedos se acerca, y al levantar uno no salta", () => {
    const alCambiar = vi.fn();
    render(<Editor alCambiar={alCambiar} />);
    dedo("pointerDown", 1, 90, 100);
    dedo("pointerDown", 2, 110, 100);
    dedo("pointerMove", 1, 80, 100);
    dedo("pointerMove", 2, 120, 100);
    const ultimo = alCambiar.mock.lastCall![0] as PhotoFraming;
    expect(ultimo.zoom).toBe(2);
    dedo("pointerUp", 2, 120, 100);
    dedo("pointerMove", 1, 80, 100);
    expect(alCambiar.mock.lastCall![0]).toEqual(ultimo);
  });
  it("con el teclado: flechas y más o menos", () => {
    render(<Editor />);
    fireEvent.keyDown(lugar(), { key: "ArrowRight" });
    expect(foto().style.objectPosition).toBe("46% 50%");
    fireEvent.keyDown(lugar(), { key: "ArrowLeft", shiftKey: true });
    expect(foto().style.objectPosition).toBe("66% 50%");
    fireEvent.keyDown(lugar(), { key: "+" });
    expect(foto().style.transform).toBe("scale(1.1)");
    // Un atajo del navegador (Ctrl y +) no toca la foto.
    fireEvent.keyDown(lugar(), { key: "+", ctrlKey: true });
    expect(foto().style.transform).toBe("scale(1.1)");
  });
  it("con botones: solo se ofrece mover hacia donde sobra foto; centrar deja todo como al principio", () => {
    render(<Editor />);
    expect(boton("Mover la foto hacia arriba").disabled).toBe(true);
    expect(boton("Mover la foto a la izquierda").disabled).toBe(false);
    expect([boton("Alejar").disabled, boton("Centrar").disabled]).toEqual([true, true]);
    fireEvent.change(screen.getByRole("slider", { name: "Acercar la foto" }), { target: { value: "2" } });
    expect(boton("Mover la foto hacia arriba").disabled).toBe(false);
    fireEvent.click(boton("Mover la foto hacia arriba"));
    expect(foto().style.objectPosition).toBe("50% 54.8%");
    fireEvent.click(boton("Centrar"));
    expect([foto().style.objectPosition, foto().style.transform]).toEqual(["50% 50%", "scale(1)"]);
  });
  it("deshabilitado no se mueve de ninguna manera", () => {
    const alCambiar = vi.fn();
    render(<Editor disabled alCambiar={alCambiar} />);
    dedo("pointerDown", 1, 100, 100);
    dedo("pointerMove", 1, 130, 100);
    fireEvent.keyDown(lugar(), { key: "ArrowRight" });
    expect(alCambiar).not.toHaveBeenCalled();
    expect(lugar().tabIndex).toBe(-1);
    expect(screen.getAllByRole("button").every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
  });
});
