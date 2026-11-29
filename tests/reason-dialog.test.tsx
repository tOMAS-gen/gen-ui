import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import * as paquete from "../src";
import { Dialog } from "../src/components/Dialog";
import { GenUIProvider } from "../src/components/Provider";
import { ReasonDialog, reasonError, type ReasonDialogProps } from "../src/components/ReasonDialog";
import { ToastProvider } from "../src/components/Toast";

// jsdom no implementa el modal nativo: alcanza con reflejar `open`.
beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal: () => void; close: () => void };
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(cleanup);

/** Promesa que se resuelve o rechaza desde la prueba, para ver el estado "enviando". */
function deferred() {
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function Harness(props: Partial<ReasonDialogProps> & { onConfirm: ReasonDialogProps["onConfirm"]; onCloseSpy?: () => void }) {
  const [open, setOpen] = useState(true);
  const { onCloseSpy, ...rest } = props;
  return (
    <ToastProvider>
      <span data-testid="estado">{open ? "abierto" : "cerrado"}</span>
      <ReasonDialog
        open={open}
        title="¿Revocar la licencia?"
        description="El inventario queda en bloqueo parcial."
        confirmLabel="Revocar"
        danger
        hint="Queda en el historial."
        {...rest}
        onClose={() => {
          onCloseSpy?.();
          setOpen(false);
        }}
      />
    </ToastProvider>
  );
}

const field = () => screen.getByRole("textbox", { name: /Motivo/ });
const confirmButton = () => screen.getByRole("button", { name: "Revocar" });

describe("reasonError", () => {
  it("exige el motivo y su largo, sin contar los espacios de los bordes", () => {
    expect(reasonError("")).toBe("Contá el motivo.");
    expect(reasonError("   ")).toBe("Contá el motivo.");
    expect(reasonError(" ab ")).toBe("Contá el motivo con al menos 3 caracteres.");
    expect(reasonError("abc")).toBeNull();
    expect(reasonError("abcdef", { maxLength: 5 })).toBe("El motivo puede tener hasta 5 caracteres.");
  });

  it("opcional: vacío vale, pero lo escrito respeta el mínimo", () => {
    expect(reasonError("", { required: false })).toBeNull();
    expect(reasonError("a", { required: false })).toBe("Contá el motivo con al menos 3 caracteres.");
    expect(reasonError("a", { required: false, minLength: 1 })).toBeNull();
  });
});

describe("ReasonDialog", () => {
  it("es un diálogo con nombre y descripción, y el foco arranca en el campo", () => {
    render(<Harness onConfirm={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: "¿Revocar la licencia?" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toBe("El inventario queda en bloqueo parcial.");
    expect(document.activeElement).toBe(field());
    expect(field().getAttribute("aria-required")).toBe("true");
    expect(field().getAttribute("maxlength")).toBe("500");
    expect(screen.getByText("Queda en el historial.")).toBeTruthy();
  });

  it("destructivo: el botón de confirmar es rojo; si no, el primario", () => {
    const { unmount } = render(<Harness onConfirm={vi.fn()} />);
    expect(confirmButton().className).toContain("btn-danger");
    unmount();
    render(<Harness onConfirm={vi.fn()} danger={false} confirmLabel="Reanudar" />);
    expect(screen.getByRole("button", { name: "Reanudar" }).className).toContain("btn-primary");
  });

  it("valida al confirmar: el error queda en el campo y no llama a onConfirm", () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    fireEvent.click(confirmButton());
    expect(onConfirm).not.toHaveBeenCalled();
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(field().getAttribute("aria-describedby")).toContain("-error");
    expect(screen.getAllByText("Contá el motivo.").length).toBeGreaterThan(0);

    fireEvent.change(field(), { target: { value: "ab" } });
    expect(field().getAttribute("aria-invalid")).toBeNull();
    fireEvent.click(confirmButton());
    expect(screen.getAllByText("Contá el motivo con al menos 3 caracteres.").length).toBeGreaterThan(0);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("Enter confirma con el motivo recortado y, al resolver, cierra y muestra el toast", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<Harness onConfirm={onConfirm} successMessage="Licencia revocada." />);
    fireEvent.change(field(), { target: { value: "  creada por error  " } });
    await act(async () => {
      fireEvent.keyDown(field(), { key: "Enter" });
    });
    expect(onConfirm).toHaveBeenCalledWith("creada por error");
    expect(screen.getByTestId("estado").textContent).toBe("cerrado");
    expect(screen.getByText("Licencia revocada.")).toBeTruthy();
  });

  it("Enter con el campo vacío no hace nada: ni confirma ni marca error (destructivo y obligatorio)", () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.change(field(), { target: { value: "   " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(field().getAttribute("aria-invalid")).toBeNull();
    expect(screen.queryByText("Contá el motivo.")).toBeNull();
    expect(screen.getByTestId("estado").textContent).toBe("abierto");
  });

  it("Enter con un motivo escrito pero corto no confirma y marca el error", () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    fireEvent.change(field(), { target: { value: "ab" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(field().getAttribute("aria-invalid")).toBe("true");
  });

  it("opcional: Enter con el campo vacío no confirma; con el botón sí, y Enter confirma lo escrito", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<Harness onConfirm={onConfirm} required={false} confirmLabel="Descartar" />);
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.change(field(), { target: { value: " \n " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByTestId("estado").textContent).toBe("abierto");

    fireEvent.change(field(), { target: { value: "duplicado" } });
    await act(async () => {
      fireEvent.keyDown(field(), { key: "Enter" });
    });
    expect(onConfirm).toHaveBeenCalledWith("duplicado");
  });

  it("opcional: Enter vacío tampoco confirma si no es destructivo", () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} required={false} danger={false} confirmLabel="Pedir" />);
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByTestId("estado").textContent).toBe("abierto");
  });

  it("Shift+Enter no confirma (agrega un renglón)", () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    fireEvent.change(field(), { target: { value: "motivo largo" } });
    fireEvent.keyDown(field(), { key: "Enter", shiftKey: true });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("mientras envía: spinner, campo de sólo lectura y no se puede cerrar ni volver a enviar", async () => {
    const pendiente = deferred();
    const onConfirm = vi.fn(() => pendiente.promise);
    const onCloseSpy = vi.fn();
    render(<Harness onConfirm={onConfirm} onCloseSpy={onCloseSpy} />);
    fireEvent.change(field(), { target: { value: "se vendió el equipo" } });
    fireEvent.click(confirmButton());

    expect(confirmButton().getAttribute("aria-busy")).toBe("true");
    expect(confirmButton().hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Cancelar" }).hasAttribute("disabled")).toBe(true);
    expect(field().hasAttribute("readonly")).toBe(true);

    // Esc (evento cancel del <dialog>), la X y otro Enter no hacen nada.
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onCloseSpy).not.toHaveBeenCalled();
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await act(async () => pendiente.resolve());
    expect(onCloseSpy).toHaveBeenCalledTimes(1);
  });

  it("si onConfirm falla, queda abierto con lo escrito y muestra el error del servidor adentro", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error("La licencia ya estaba revocada."));
    render(<Harness onConfirm={onConfirm} />);
    fireEvent.change(field(), { target: { value: "creada por error" } });
    await act(async () => {
      fireEvent.click(confirmButton());
    });
    expect(screen.getByTestId("estado").textContent).toBe("abierto");
    expect(screen.getByRole("alert").textContent).toContain("La licencia ya estaba revocada.");
    expect((field() as HTMLTextAreaElement).value).toBe("creada por error");
    expect(field().hasAttribute("readonly")).toBe(false);
    expect(document.activeElement).toBe(field());
  });

  it("un error sin mensaje muestra el genérico", async () => {
    render(<Harness onConfirm={() => Promise.reject(new Error(""))} />);
    fireEvent.change(field(), { target: { value: "creada por error" } });
    await act(async () => {
      fireEvent.click(confirmButton());
    });
    expect(screen.getByRole("alert").textContent).toContain("No se pudo completar. Probá de nuevo.");
  });

  it("Esc y Cancelar cierran sin confirmar", () => {
    const onConfirm = vi.fn();
    const onCloseSpy = vi.fn();
    render(<Harness onConfirm={onConfirm} onCloseSpy={onCloseSpy} />);
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(onCloseSpy).toHaveBeenCalled();
    expect(screen.getByTestId("estado").textContent).toBe("cerrado");
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("opcional: muestra «(opcional)» y confirma vacío con \"\"", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<Harness onConfirm={onConfirm} required={false} confirmLabel="Descartar" />);
    expect(screen.getByText("(opcional)")).toBeTruthy();
    expect(field().getAttribute("aria-required")).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    });
    expect(onConfirm).toHaveBeenCalledWith("");
  });

  it("respeta etiqueta, mínimo y tope propios, y los textos del provider", () => {
    const onConfirm = vi.fn();
    render(
      <GenUIProvider labels={{ reasonTooShort: "Mínimo {min}." }}>
        <Harness onConfirm={onConfirm} label="Por qué cambia" minLength={10} maxLength={300} />
      </GenUIProvider>,
    );
    const input = screen.getByRole("textbox", { name: "Por qué cambia" });
    expect(input.getAttribute("maxlength")).toBe("300");
    expect(screen.getByText("0 / 300")).toBeTruthy();
    fireEvent.change(input, { target: { value: "corto" } });
    fireEvent.click(confirmButton());
    expect(screen.getAllByText("Mínimo 10.").length).toBeGreaterThan(0);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("al volver a abrir empieza de cero", async () => {
    function Reabrible() {
      const [open, setOpen] = useState(true);
      return (
        <ToastProvider>
          <button onClick={() => setOpen(true)}>Abrir</button>
          <ReasonDialog open={open} onClose={() => setOpen(false)} title="Anular" confirmLabel="Anular" onConfirm={() => Promise.reject(new Error("Falló"))} />
        </ToastProvider>
      );
    }
    render(<Reabrible />);
    fireEvent.change(field(), { target: { value: "otro acuerdo" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Anular" }));
    });
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Abrir", hidden: true }));
    expect((field() as HTMLTextAreaElement).value).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("Dialog", () => {
  it("Esc avisa con onClose y deja el cierre a `open` (controlado)", () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Algo">
        contenido
      </Dialog>,
    );
    const event = new Event("cancel", { cancelable: true });
    fireEvent(screen.getByRole("dialog"), event);
    expect(onClose).toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
  });

  it("sin descripción no pone aria-describedby", () => {
    render(
      <Dialog open onClose={() => {}} title="Algo">
        contenido
      </Dialog>,
    );
    expect(screen.getByRole("dialog").hasAttribute("aria-describedby")).toBe(false);
  });
});

describe("exportaciones", () => {
  it("el paquete exporta ReasonDialog, reasonError, RowActions y rowActionsColumn", () => {
    expect(typeof paquete.ReasonDialog).toBe("function");
    expect(typeof paquete.reasonError).toBe("function");
    expect(typeof paquete.RowActions).toBe("function");
    expect(typeof paquete.rowActionsColumn).toBe("function");
    expect(typeof paquete.PromptDialog).toBe("function");
  });
});

describe("ReasonDialog: casos de borde", () => {
  it("doble clic en confirmar envía una sola vez", async () => {
    const pendiente = deferred();
    const onConfirm = vi.fn(() => pendiente.promise);
    render(<Harness onConfirm={onConfirm} />);
    fireEvent.change(field(), { target: { value: "se vendió el equipo" } });
    fireEvent.click(confirmButton());
    fireEvent.click(confirmButton());
    fireEvent.keyDown(field(), { key: "Enter", repeat: true });
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await act(async () => pendiente.resolve());
  });

  it("el Enter que cierra la composición del IME no confirma (también en Safari, keyCode 229)", () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    fireEvent.change(field(), { target: { value: "にほんご" } });
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(field(), { key: "Enter", keyCode: 229 });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("10.000 caracteres pegados: no envía y avisa el tope", () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    fireEvent.change(field(), { target: { value: "x".repeat(10_000) } });
    fireEvent.click(confirmButton());
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getAllByText("El motivo puede tener hasta 500 caracteres.").length).toBeGreaterThan(0);
  });

  it("la respuesta de un envío viejo no cierra ni marca error en una apertura nueva", async () => {
    const pendiente = deferred();
    let cerrarALaFuerza!: () => void;
    let abrir!: () => void;
    const onClose = vi.fn();
    function Forzado() {
      const [open, setOpen] = useState(true);
      cerrarALaFuerza = () => setOpen(false);
      abrir = () => setOpen(true);
      return (
        <ToastProvider>
          <ReasonDialog open={open} onClose={onClose} title="Anular" confirmLabel="Anular" onConfirm={() => pendiente.promise} />
        </ToastProvider>
      );
    }
    render(<Forzado />);
    fireEvent.change(field(), { target: { value: "otro acuerdo" } });
    fireEvent.click(screen.getByRole("button", { name: "Anular" }));
    act(() => cerrarALaFuerza());
    act(() => abrir());
    await act(async () => pendiente.reject(new Error("Falló el viejo")));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(field().hasAttribute("readonly")).toBe(false);
  });

  it("mientras envía la X queda deshabilitada", async () => {
    const pendiente = deferred();
    render(<Harness onConfirm={() => pendiente.promise} />);
    const x = screen.getByRole("button", { name: "Cerrar" });
    expect(x.hasAttribute("disabled")).toBe(false);
    fireEvent.change(field(), { target: { value: "creada por error" } });
    fireEvent.click(confirmButton());
    expect(x.hasAttribute("disabled")).toBe(true);
    await act(async () => pendiente.resolve());
  });

  it("el mismo error del campo dos veces seguidas cambia la región viva (se vuelve a anunciar)", () => {
    render(<Harness onConfirm={vi.fn()} />);
    const live = () => document.querySelector('[aria-live="assertive"]')!.textContent;
    fireEvent.click(confirmButton());
    const primero = live();
    fireEvent.click(confirmButton());
    const segundo = live();
    expect(primero?.trim()).toBe("Contá el motivo.");
    expect(segundo?.trim()).toBe("Contá el motivo.");
    expect(segundo).not.toBe(primero);
  });

  it("el mismo error del servidor dos veces seguidas monta un aviso nuevo", async () => {
    render(<Harness onConfirm={() => Promise.reject(new Error("Sin conexión."))} />);
    fireEvent.change(field(), { target: { value: "creada por error" } });
    await act(async () => {
      fireEvent.click(confirmButton());
    });
    const primero = screen.getByRole("alert");
    await act(async () => {
      fireEvent.click(confirmButton());
    });
    const segundo = screen.getByRole("alert");
    expect(segundo.textContent).toContain("Sin conexión.");
    expect(segundo).not.toBe(primero);
  });
});

describe("Dialog closeDisabled", () => {
  it("deshabilita la X y Esc y el fondo no avisan", () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Enviando" closeDisabled>
        contenido
      </Dialog>,
    );
    expect(screen.getByRole("button", { name: "Cerrar" }).hasAttribute("disabled")).toBe(true);
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(screen.getByRole("dialog"), cancel);
    expect(cancel.defaultPrevented).toBe(true);
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
  });
});
