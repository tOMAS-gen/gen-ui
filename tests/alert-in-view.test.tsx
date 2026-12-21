import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AlertInView } from "../src/components/AlertInView";

const correr = vi.fn();
beforeEach(() => {
  correr.mockReset();
  Element.prototype.scrollIntoView = correr;
});
afterEach(cleanup);

it("se deja a la vista al aparecer y cuando cambia lo que dice, no en cada dibujo", () => {
  const { rerender } = render(<AlertInView tone="danger">No se pudo guardar.</AlertInView>);
  expect(screen.getByRole("alert").textContent).toBe("No se pudo guardar.");
  expect(correr).toHaveBeenCalledExactlyOnceWith({ block: "nearest" });
  rerender(<AlertInView tone="danger">No se pudo guardar.</AlertInView>);
  expect(correr).toHaveBeenCalledTimes(1);
  rerender(<AlertInView tone="danger">Falta el título.</AlertInView>);
  expect(correr).toHaveBeenCalledTimes(2);
});
