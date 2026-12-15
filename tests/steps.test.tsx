import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Steps } from "../src/components/Steps";

afterEach(cleanup);

const ITEMS = [
  { key: "repo", label: "Repositorio" },
  { key: "dir", label: "Dirección" },
  { key: "fin", label: "Revisar" },
];

describe("Steps", () => {
  it("marca el paso actual con aria-current y numera", () => {
    render(<Steps items={ITEMS} current="dir" />);
    const steps = screen.getAllByRole("listitem");
    expect(steps.map((s) => s.getAttribute("aria-current"))).toEqual([null, "step", null]);
    expect(steps.map((s) => s.textContent)).toEqual(["1Repositorio", "2Dirección", "3Revisar"]);
  });

  it("solo los pasos hechos se pueden tocar, y solo con onSelect", () => {
    const onSelect = vi.fn();
    const { rerender } = render(<Steps items={ITEMS} current="dir" onSelect={onSelect} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /Repositorio/ }));
    expect(onSelect).toHaveBeenCalledWith("repo");
    rerender(<Steps items={ITEMS} current="dir" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
