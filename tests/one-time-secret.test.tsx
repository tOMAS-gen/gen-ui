import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OneTimeSecret, formatRemaining, groupChars } from "../src/components/OneTimeSecret";
import * as paquete from "../src";

const CODIGO = "K7QX92MTR4HB";
const T0 = new Date("2026-12-04T12:00:00Z").getTime();

let copiado: string[];
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  copiado = [];
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn(async (t: string) => void copiado.push(t)) },
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const avanzar = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe("helpers", () => {
  it("formatRemaining", () => {
    expect(formatRemaining(272_000)).toBe("04:32");
    expect(formatRemaining(3_725_000)).toBe("1:02:05");
    expect(formatRemaining(-5)).toBe("00:00");
    expect(formatRemaining(1)).toBe("00:01");
  });
  it("groupChars", () => {
    expect(groupChars("ABCD1234EF", 4)).toEqual(["ABCD", "1234", "EF"]);
    expect(groupChars("ABCD", undefined)).toEqual(["ABCD"]);
    expect(groupChars("ABCD", 0)).toEqual(["ABCD"]);
  });
  it("se exporta desde el paquete", () => {
    expect(paquete.OneTimeSecret).toBe(OneTimeSecret);
  });
});

describe("OneTimeSecret", () => {
  it("muestra el valor, el aviso por defecto y la cuenta regresiva", () => {
    render(<OneTimeSecret value={CODIGO} expiresAt={T0 + 272_000} label="Código de vinculación" />);
    const grupo = screen.getByRole("group", { name: "Código de vinculación" });
    expect(grupo.textContent).toBe(CODIGO);
    expect(screen.getByText(/Se muestra una sola vez/)).toBeTruthy();
    expect(screen.getByRole("timer").textContent).toBe("Vence en 04:32");
  });

  it("agrupa los caracteres sin cambiar lo copiado", async () => {
    render(<OneTimeSecret value={CODIGO} group={4} />);
    expect(screen.getByRole("group").querySelectorAll(".one-time-secret-group")).toHaveLength(3);
    expect(screen.getByRole("group").textContent).toBe(CODIGO);
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: /Copiar/ })));
    expect(copiado).toEqual([CODIGO]);
  });

  it("confirma la copia y lo anuncia", async () => {
    render(<OneTimeSecret value={CODIGO} />);
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: /Copiar/ })));
    const aviso = document.querySelector("[aria-live=polite]")!;
    expect(aviso.textContent).toBe("Copiado");
  });

  it("la cuenta regresiva baja y al vencer borra el valor, deshabilita copiar y avisa una sola vez", () => {
    const onExpire = vi.fn();
    render(<OneTimeSecret value={CODIGO} expiresAt={T0 + 3000} onExpire={onExpire} />);
    avanzar(1000);
    expect(screen.getByRole("timer").textContent).toBe("Vence en 00:02");
    avanzar(2000);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).not.toContain(CODIGO);
    expect(screen.getByRole("timer").textContent).toBe("Vencido");
    expect(screen.getByRole("status").textContent).toMatch(/venció/);
    expect(screen.getByText(/Venció\. Generá uno nuevo/)).toBeTruthy();
    expect((screen.getByRole("button", { name: /Copiar/ }) as HTMLButtonElement).disabled).toBe(true);
    avanzar(5000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("si ya venció al montar, nunca pone el valor en el DOM", () => {
    const onExpire = vi.fn();
    render(<OneTimeSecret value={CODIGO} expiresAt={new Date(T0 - 1000).toISOString()} onExpire={onExpire} />);
    expect(document.body.textContent).not.toContain(CODIGO);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("sin expiresAt no hay cuenta regresiva ni vencimiento", () => {
    render(<OneTimeSecret value={CODIGO} />);
    avanzar(60_000);
    expect(screen.queryByRole("timer")).toBeNull();
    expect(screen.getByRole("group").textContent).toBe(CODIGO);
  });

  it("revealable: arranca oculto, el ojo lo muestra y lo oculta con aria-pressed", () => {
    render(<OneTimeSecret value={CODIGO} revealable />);
    expect(document.body.textContent).not.toContain(CODIGO);
    expect(screen.getByRole("group").textContent).toMatch(/Oculto/);
    const ojo = screen.getByRole("button", { name: "Mostrar" });
    expect(ojo.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(ojo);
    expect(screen.getByRole("group").textContent).toBe(CODIGO);
    const ocultar = screen.getByRole("button", { name: "Ocultar" });
    expect(ocultar.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(ocultar);
    expect(document.body.textContent).not.toContain(CODIGO);
  });

  it("el aviso se reemplaza o se quita", () => {
    const { rerender } = render(<OneTimeSecret value={CODIGO} warning={<b>Anotalo ya</b>} />);
    expect(screen.getByText("Anotalo ya")).toBeTruthy();
    rerender(<OneTimeSecret value={CODIGO} warning={null} />);
    expect(screen.queryByText("Anotalo ya")).toBeNull();
    expect(document.querySelector(".one-time-secret-warning")).toBeNull();
  });

  it("no persiste nada: ni storage, ni cookies, ni la URL", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const replace = vi.spyOn(history, "replaceState");
    const push = vi.spyOn(history, "pushState");
    const url = location.href;
    render(<OneTimeSecret value={CODIGO} expiresAt={T0 + 2000} revealable />);
    fireEvent.click(screen.getByRole("button", { name: "Mostrar" }));
    avanzar(3000);
    expect(setItem).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(location.href).toBe(url);
    expect(document.cookie).toBe("");
  });
});
