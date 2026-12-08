import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as paquete from "../src";
import { CopyField, DnsStatusBadge, DNS_STATUSES, LogViewer, UsageMeter, VersionList } from "../src";
import { formatBytes, usageLevel } from "../src/components/UsageMeter";
import { shortDigest } from "../src/components/VersionList";
import { cleanLogLine } from "../src/components/LogViewer";

afterEach(cleanup);

it("se exportan desde el paquete", () => {
  for (const n of ["CopyField", "DnsStatusBadge", "UsageMeter", "VersionList", "LogViewer"]) {
    expect((paquete as Record<string, unknown>)[n]).toBeTypeOf("function");
  }
});

describe("CopyField", () => {
  let copiado: string[];
  beforeEach(() => {
    copiado = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn(async (t: string) => void copiado.push(t)) },
    });
  });

  it("muestra el valor de sólo lectura con su rótulo y lo copia", async () => {
    render(<CopyField label="Regla" value="A  app.gen.ar  203.0.113.7  (sin proxy)" />);
    const campo = screen.getByLabelText("Regla") as HTMLInputElement;
    expect(campo.readOnly).toBe(true);
    expect(campo.value).toBe("A  app.gen.ar  203.0.113.7  (sin proxy)");
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: /Copiar/ })));
    expect(copiado).toEqual(["A  app.gen.ar  203.0.113.7  (sin proxy)"]);
    expect(screen.getAllByText("Copiado").length).toBeGreaterThan(0);
  });

  it("sin rótulo visible usa ariaLabel y acepta textos propios", () => {
    render(<CopyField ariaLabel="Valor" value="x" copyLabel="Copy" copiedLabel="Done" />);
    expect(screen.getByLabelText("Valor")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Copy/ })).toBeTruthy();
  });

  it("el botón es de teclado (un button real) y el campo se alcanza con Tab", () => {
    render(<CopyField label="R" value="v" />);
    expect((screen.getByLabelText("R") as HTMLInputElement).tabIndex).toBe(0);
    expect(screen.getByRole("button", { name: /Copiar/ }).tagName).toBe("BUTTON");
  });
});

describe("DnsStatusBadge", () => {
  it("cada estado tiene su texto en español", () => {
    const esperado = {
      coincide: "Coincide",
      "falta-cargar": "Falta cargar",
      "apunta-a-otro-lado": "Apunta a otro lado",
      "proxy-distinto": "Proxy distinto",
      sobra: "Sobra",
      "sin-verificar": "Sin verificar",
    } as const;
    for (const s of DNS_STATUSES) {
      const { container, unmount } = render(<DnsStatusBadge status={s} />);
      expect(container.textContent).toBe(esperado[s]);
      unmount();
    }
  });

  it("coincide es éxito, las cuatro variantes son advertencia y sin verificar es neutro", () => {
    const tono = (s: (typeof DNS_STATUSES)[number]) => {
      const { container, unmount } = render(<DnsStatusBadge status={s} />);
      const clase = (container.firstElementChild as HTMLElement).className;
      unmount();
      return clase;
    };
    expect(tono("coincide")).toContain("status-success");
    for (const s of ["falta-cargar", "apunta-a-otro-lado", "proxy-distinto", "sobra"] as const) expect(tono(s)).toContain("status-warning");
    expect(tono("sin-verificar")).toContain("status-neutral");
  });

  it("los textos se cambian por prop y el ícono no se lee", () => {
    const { container } = render(<DnsStatusBadge status="sobra" labels={{ sobra: "Extra" }} />);
    expect(container.textContent).toBe("Extra");
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("UsageMeter", () => {
  it("formatBytes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(-5)).toBe("0 B");
    expect(formatBytes(NaN)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1,5 KB");
    expect(formatBytes(5 * 1024 ** 3)).toBe("5 GB");
    expect(formatBytes(1024 ** 2 - 1)).toBe("1 MB");
    expect(formatBytes(1.2 * 1024 ** 3)).toBe("1,2 GB");
  });

  it("usageLevel: 80 % advertencia, 95 % peligro", () => {
    expect(usageLevel(79.9)).toBe("ok");
    expect(usageLevel(80)).toBe("warning");
    expect(usageLevel(94.9)).toBe("warning");
    expect(usageLevel(95)).toBe("danger");
    expect(usageLevel(120)).toBe("danger");
  });

  const GB = 1024 ** 3;
  it("normal: texto usado de tope y sin aviso", () => {
    const { container } = render(<UsageMeter label="Volumen" used={1.2 * GB} total={5 * GB} />);
    expect(screen.getByText("1,2 GB de 5 GB (24 %)")).toBeTruthy();
    expect(container.querySelector(".usage-meter-ok")).toBeTruthy();
    expect(container.querySelector(".usage-meter-note")).toBeNull();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("24");
  });

  it("al 80 % advierte y al 95 % es peligro, con texto además del color", () => {
    const { container, rerender } = render(<UsageMeter used={80} total={100} />);
    expect(container.querySelector(".usage-meter-warning")).toBeTruthy();
    expect(container.querySelector(".progress-warning")).toBeTruthy();
    expect(screen.getByText("Se está llenando")).toBeTruthy();
    rerender(<UsageMeter used={95} total={100} />);
    expect(container.querySelector(".progress-danger")).toBeTruthy();
    expect(screen.getByText("Casi sin lugar")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-label")).toContain("Casi sin lugar");
  });

  it("umbrales propios y sin tope", () => {
    const { container, rerender } = render(<UsageMeter used={50} total={100} warningAt={50} dangerAt={60} />);
    expect(container.querySelector(".usage-meter-warning")).toBeTruthy();
    rerender(<UsageMeter used={10} total={0} />);
    expect(container.querySelector(".usage-meter-ok")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
  });

  it("pasado el tope la barra queda llena y el porcentaje es el real", () => {
    render(<UsageMeter used={120} total={100} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
    expect(screen.getByText(/120 B de 100 B \(120 %\)/)).toBeTruthy();
  });
});

describe("VersionList", () => {
  const versiones = [
    { id: "3", label: "v3", digest: "sha256:9f86d081884c7d65", at: "2026-12-03T15:00:00Z", state: "actual" as const },
    { id: "2", label: "v2", digest: "sha256:aaaaaaaabbbbbbbb", at: "2026-12-02T15:00:00Z", state: "anterior" as const },
    { id: "1", label: "v1", at: "2026-12-01T15:00:00Z", state: "fallida" as const },
  ];

  it("shortDigest", () => {
    expect(shortDigest("sha256:9f86d081884c")).toBe("9f86d08");
    expect(shortDigest("9f86d081884c", 4)).toBe("9f86");
  });

  it("marca la actual, muestra estados y huella corta", () => {
    const { container } = render(<VersionList versions={versiones} timeZone="UTC" />);
    expect(container.querySelectorAll("[aria-current='true']")).toHaveLength(1);
    expect(screen.getByText("Actual")).toBeTruthy();
    expect(screen.getByText("Anterior")).toBeTruthy();
    expect(screen.getByText("Fallida")).toBeTruthy();
    expect(screen.getByText("9f86d08").getAttribute("title")).toBe("sha256:9f86d081884c7d65");
    expect(container.querySelector("time")?.getAttribute("datetime")).toBe("2026-12-03T15:00:00.000Z");
  });

  it("«Volver a esta» sólo en las anteriores y llama con la versión", () => {
    const onRollback = vi.fn();
    render(<VersionList versions={versiones} onRollback={onRollback} />);
    const botones = screen.getAllByRole("button");
    expect(botones).toHaveLength(1);
    fireEvent.click(botones[0]);
    expect(onRollback).toHaveBeenCalledWith(versiones[1]);
  });

  it("canRollback, busy y sin callback", () => {
    const onRollback = vi.fn();
    const { rerender } = render(<VersionList versions={versiones} onRollback={onRollback} canRollback={() => true} busy />);
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect((screen.getAllByRole("button")[0] as HTMLButtonElement).disabled).toBe(true);
    rerender(<VersionList versions={versiones} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("vacía muestra el aviso y una fecha inválida no rompe", () => {
    const { rerender } = render(<VersionList versions={[]} />);
    expect(screen.getByText("Todavía no hay versiones.")).toBeTruthy();
    rerender(<VersionList versions={[{ id: "x", label: "x", at: "no es fecha", state: "anterior" }]} />);
    expect(screen.getByText("x")).toBeTruthy();
  });
});

describe("LogViewer", () => {
  it("dibuja el contenido como texto: nada de HTML inyectado", () => {
    const malo = `<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>`;
    const { container } = render(<LogViewer lines={[malo]} />);
    expect(container.querySelector("img, script")).toBeNull();
    expect(container.querySelector(".log-viewer-line")?.textContent).toBe(malo);
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined();
  });

  it("es una región de registro con foco", () => {
    render(<LogViewer lines={["a"]} label="Construcción" />);
    const log = screen.getByRole("log", { name: "Construcción" });
    expect(log.tabIndex).toBe(0);
  });

  it("maxLines se queda con las últimas y avisa cuántas omitió", () => {
    const { container } = render(<LogViewer lines={["1", "2", "3", "4", "5"]} maxLines={2} />);
    expect([...container.querySelectorAll(".log-viewer-line")].map((n) => n.textContent)).toEqual(["4", "5"]);
    expect(screen.getByText("3 líneas anteriores omitidas")).toBeTruthy();
  });

  it("vacío muestra el aviso", () => {
    render(<LogViewer lines={[]} />);
    expect(screen.getByText("Sin líneas todavía.")).toBeTruthy();
  });

  it("seguir el final: arranca prendido, se apaga y avisa, y al prender baja al final", () => {
    const onFollowChange = vi.fn();
    render(<LogViewer lines={["a", "b"]} onFollowChange={onFollowChange} />);
    const log = screen.getByRole("log");
    Object.defineProperty(log, "scrollHeight", { configurable: true, value: 500 });
    const sw = screen.getByRole("switch", { name: "Seguir el final" });
    expect(sw.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(onFollowChange).toHaveBeenLastCalledWith(false);
    log.scrollTop = 0;
    fireEvent.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("true");
    expect(log.scrollTop).toBe(500);
  });

  it("al subir con el scroll deja de seguir; con defaultFollow={false} arranca apagado", () => {
    const { rerender } = render(<LogViewer lines={["a"]} />);
    const log = screen.getByRole("log");
    Object.defineProperty(log, "scrollHeight", { configurable: true, value: 500 });
    Object.defineProperty(log, "clientHeight", { configurable: true, value: 100 });
    log.scrollTop = 10;
    fireEvent.scroll(log);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    cleanup();
    render(<LogViewer lines={["a"]} defaultFollow={false} />);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    void rerender;
  });

  it("cleanLogLine saca colores ANSI y caracteres de control", () => {
    expect(cleanLogLine("\u001b[31mfallo\u001b[0m\r")).toBe("fallo");
    expect(cleanLogLine("a\tb")).toBe("a\tb");
  });
});
