import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatStageDuration, StageProgress, type Stage } from "../src/components/StageProgress";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const ETAPAS: Stage[] = [
  { key: "bajar", label: "Bajar el código", state: "success", startedAt: "2026-12-17T10:00:00Z", finishedAt: "2026-12-17T10:00:08Z", log: ["bajado"] },
  { key: "construir", label: "Construir", state: "running", startedAt: "2026-12-17T10:00:08Z", log: ["paso 1"] },
  { key: "revisar", label: "Revisar", state: "pending" },
];

const boton = (nombre: RegExp) => screen.getByRole("button", { name: nombre });

describe("StageProgress", () => {
  it("abre sola la etapa en curso y deja cerrada la que terminó bien", () => {
    render(<StageProgress stages={ETAPAS} />);
    expect(boton(/Construir ?, En curso/).getAttribute("aria-expanded")).toBe("true");
    expect(boton(/Bajar el código ?, Listo/).getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("log", { name: "Registro de Construir" }).textContent).toBe("paso 1");
    expect(screen.queryByRole("button", { name: /Revisar/ })).toBeNull();
  });

  it("abre y cierra con un toque, y respeta lo que la persona eligió aunque cambie el estado", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<StageProgress stages={ETAPAS} onToggle={onToggle} />);
    fireEvent.click(boton(/Bajar el código/));
    expect(onToggle).toHaveBeenCalledWith("bajar", true);
    expect(screen.getByRole("log", { name: "Registro de Bajar el código" })).toBeTruthy();
    rerender(<StageProgress stages={ETAPAS.map((e) => (e.key === "construir" ? { ...e, state: "success" as const } : e))} />);
    expect(boton(/Construir/).getAttribute("aria-expanded")).toBe("false");
    expect(boton(/Bajar el código/).getAttribute("aria-expanded")).toBe("true");
  });

  it("cerrar a mano una etapa en curso vale aunque después falle", () => {
    const { rerender } = render(<StageProgress stages={ETAPAS} />);
    fireEvent.click(boton(/Construir/));
    rerender(<StageProgress stages={ETAPAS.map((e) => (e.key === "construir" ? { ...e, state: "failure" as const } : e))} />);
    expect(boton(/Construir/).getAttribute("aria-expanded")).toBe("false");
  });

  it("no cierra sola la etapa cuyo registro se está usando", () => {
    const { rerender } = render(<StageProgress stages={ETAPAS} />);
    fireEvent.focus(screen.getByRole("log"));
    rerender(<StageProgress stages={ETAPAS.map((e) => (e.key === "construir" ? { ...e, state: "success" as const } : e))} />);
    expect(boton(/Construir/).getAttribute("aria-expanded")).toBe("true");
  });

  it("el reloj en curso no es parte del nombre y el detalle describe el botón; sin nada en curso no quedan relojes", () => {
    vi.useFakeTimers();
    const { rerender } = render(<StageProgress stages={ETAPAS} />);
    expect(screen.getByRole("button", { name: /^Construir ?, En curso$/ })).toBeTruthy();
    expect(vi.getTimerCount()).toBe(1);
    rerender(<StageProgress stages={[{ key: "a", label: "A", state: "failure", detail: "Se rompió", log: [] }]} />);
    expect(vi.getTimerCount()).toBe(0);
    const b = boton(/^A/);
    expect(document.getElementById(b.getAttribute("aria-describedby")!)!.textContent).toBe("Se rompió");
  });

  it("la que falló queda abierta y se anuncia", () => {
    render(<StageProgress stages={[{ key: "a", label: "Construir", state: "failure", detail: "El Dockerfile falló", log: ["error"] }]} />);
    expect(boton(/Construir ?, Falló/).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("Construir: Falló");
    expect(screen.getByText("El Dockerfile falló")).toBeTruthy();
  });

  it("cuenta el tiempo de la etapa en curso y muestra el de las terminadas", () => {
    vi.useFakeTimers({ now: new Date("2026-12-17T10:00:18Z") });
    render(<StageProgress stages={ETAPAS} />);
    expect(boton(/Construir/).textContent).toContain("10 s");
    act(() => void vi.advanceTimersByTime(55_000));
    expect(boton(/Construir/).textContent).toContain("1 min 05 s");
    expect(boton(/Bajar el código/).textContent).toContain("8 s");
  });

  it("el registro se dibuja como texto", () => {
    const { container } = render(<StageProgress stages={[{ key: "a", label: "A", state: "running", log: ["<img src=x onerror=alert(1)>"] }]} />);
    expect(container.querySelector("img")).toBeNull();
  });

  it("formatea la duración", () => {
    expect([formatStageDuration(-5), formatStageDuration(59_999), formatStageDuration(125_000), formatStageDuration(3_780_000)]).toEqual(["0 s", "59 s", "2 min 05 s", "1 h 03 min"]);
  });
});
