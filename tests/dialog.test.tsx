import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, Suspense, use, useState, type ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Dialog } from "../src/components/Dialog";

/*
 * Regresión de `Dialog`: lo usan todas las pantallas de gen-saas y genwork, así que cada caso
 * reproduce un uso real (cerrar en `onClose`, montarlo con `{x && <Dialog open>}`, pedir
 * confirmación antes de cerrar, anidados) y verifica que el diálogo y el estado del consumidor
 * terminen igual.
 *
 * jsdom no implementa el modal nativo. Lo imitamos como el navegador: `close()` saca `open` y
 * avisa `close` en una tarea aparte; Esc dispara `cancel` y, si nadie lo cancela (o el navegador
 * lo manda como no cancelable), cierra.
 */
beforeAll(() => {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal: () => void; close: () => void };
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  proto.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    setTimeout(() => this.dispatchEvent(new Event("close")), 0);
  };
});

afterEach(cleanup);

const tick = () => act(async () => new Promise<void>((r) => setTimeout(r, 0)));

/** Esc como lo hace el navegador. Chrome manda `cancel` no cancelable si se repite sin interacción. */
async function pressEsc(dialog: HTMLElement, { cancelable = true } = {}) {
  const event = new Event("cancel", { cancelable });
  await act(async () => {
    dialog.dispatchEvent(event);
    if (!event.defaultPrevented) (dialog as HTMLDialogElement).close();
  });
  await tick();
}

function Controlado({ onCloseSpy }: { onCloseSpy?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <span data-testid="estado">{open ? "abierto" : "cerrado"}</span>
      <button onClick={() => setOpen(true)}>Abrir</button>
      <Dialog
        open={open}
        onClose={() => {
          onCloseSpy?.();
          setOpen(false);
        }}
        title="Editar"
        footer={<button onClick={() => setOpen(false)}>Listo</button>}
      >
        <input aria-label="Nombre" />
      </Dialog>
    </>
  );
}

/** Por el título: cerrado, el navegador (y jsdom) no le da nombre accesible. */
const dialog = (title = "Editar") => screen.getByText(title, { selector: "h2" }).closest("dialog") as HTMLDialogElement;
const estado = () => screen.getByTestId("estado").textContent;

describe("Dialog: usos existentes", () => {
  it("controlado: Esc cierra y el consumidor queda en cerrado", async () => {
    render(<Controlado />);
    fireEvent.click(screen.getByText("Abrir"));
    expect(dialog().open).toBe(true);
    await pressEsc(dialog());
    expect(dialog().open).toBe(false);
    expect(estado()).toBe("cerrado");
  });

  it("controlado: clic en el fondo, la X y un botón propio cierran", async () => {
    render(<Controlado />);
    for (const cerrar of [() => fireEvent.click(dialog()), () => fireEvent.click(screen.getByRole("button", { name: "Cerrar", hidden: true })), () => fireEvent.click(screen.getByText("Listo"))]) {
      fireEvent.click(screen.getByText("Abrir"));
      expect(dialog().open).toBe(true);
      cerrar();
      await tick();
      expect(dialog().open).toBe(false);
      expect(estado()).toBe("cerrado");
    }
  });

  it("un clic adentro del diálogo no lo cierra", async () => {
    const onCloseSpy = vi.fn();
    render(<Controlado onCloseSpy={onCloseSpy} />);
    fireEvent.click(screen.getByText("Abrir"));
    fireEvent.click(screen.getByRole("textbox", { name: "Nombre", hidden: true }));
    await tick();
    expect(onCloseSpy).not.toHaveBeenCalled();
    expect(dialog().open).toBe(true);
  });

  it("se puede reabrir después de cerrar con Esc", async () => {
    render(<Controlado />);
    fireEvent.click(screen.getByText("Abrir"));
    await pressEsc(dialog());
    fireEvent.click(screen.getByText("Abrir"));
    expect(dialog().open).toBe(true);
    expect(estado()).toBe("abierto");
  });

  it("montado con `{x && <Dialog open>}` (Instalaciones, Precios): Esc lo desmonta", async () => {
    function Montado() {
      const [ver, setVer] = useState(true);
      return ver ? (
        <Dialog open onClose={() => setVer(false)} title="Historia">
          contenido
        </Dialog>
      ) : (
        <span>desmontado</span>
      );
    }
    render(<Montado />);
    await pressEsc(dialog("Historia"));
    expect(screen.getByText("desmontado")).toBeTruthy();
  });

  it("pedir confirmación antes de cerrar (genwork: CreateSectorDialog, ReminderDialog): Esc no lo cierra hasta que el consumidor decide", async () => {
    let decidir!: (ok: boolean) => void;
    function ConConfirmacion() {
      const [open, setOpen] = useState(true);
      const requestClose = async () => {
        const ok = await new Promise<boolean>((r) => (decidir = r));
        if (ok) setOpen(false);
      };
      return (
        <>
          <span data-testid="estado">{open ? "abierto" : "cerrado"}</span>
          <Dialog open={open} onClose={() => void requestClose()} title="Editar">
            contenido
          </Dialog>
        </>
      );
    }
    render(<ConConfirmacion />);
    await pressEsc(dialog());
    // El consumidor todavía no cerró: el diálogo sigue a la vista (en 0.7.0 el navegador lo cerraba
    // igual y quedaba `open` en true sin diálogo, sin poder reabrirlo).
    expect(dialog().open).toBe(true);
    await act(async () => decidir(false));
    expect(dialog().open).toBe(true);
    await pressEsc(dialog());
    await act(async () => decidir(true));
    await tick();
    expect(dialog().open).toBe(false);
    expect(estado()).toBe("cerrado");
  });

  it("si el navegador cierra igual (Esc repetido llega como no cancelable) y el consumidor no aceptó, vuelve a abrirse", async () => {
    function NoSeCierra() {
      return (
        <Dialog open onClose={() => {}} title="Enviando">
          contenido
        </Dialog>
      );
    }
    render(<NoSeCierra />);
    await pressEsc(dialog("Enviando"), { cancelable: false });
    expect(dialog("Enviando").open).toBe(true);
  });

  it("anidado: Esc en el de adentro cierra sólo ése", async () => {
    function Anidados() {
      const [afuera, setAfuera] = useState(true);
      const [adentro, setAdentro] = useState(true);
      return (
        <>
          <span data-testid="estado">{`${afuera ? "afuera" : "-"} ${adentro ? "adentro" : "-"}`}</span>
          <Dialog open={afuera} onClose={() => setAfuera(false)} title="Afuera">
            <Dialog open={adentro} onClose={() => setAdentro(false)} title="Adentro">
              contenido
            </Dialog>
          </Dialog>
        </>
      );
    }
    render(<Anidados />);
    await pressEsc(dialog("Adentro"));
    expect(dialog("Adentro").open).toBe(false);
    expect(dialog("Afuera").open).toBe(true);
    expect(estado()).toBe("afuera -");
  });
});

/*
 * El foco. El modal nativo recuerda qué tenía el foco al abrirse y `close()` se lo devuelve, aunque el foco esté en otro
 * lado; si el `<dialog>` sale del documento sin cerrarse, no hace nada. jsdom no lo trae: se imita acá.
 */
describe("Dialog: el foco vuelve a quien lo abrió", () => {
  const proto = HTMLDialogElement.prototype;
  let showModal: () => void;
  let close: () => void;
  const previo = new WeakMap<HTMLDialogElement, Element | null>();
  beforeAll(() => {
    ({ showModal, close } = proto);
    proto.showModal = function () {
      previo.set(this, document.activeElement);
      showModal.call(this);
      this.querySelector<HTMLElement>("input, button")?.focus();
    };
    proto.close = function () {
      if (!this.open) return;
      close.call(this);
      (previo.get(this) as HTMLElement | null)?.focus();
    };
  });
  afterAll(() => void Object.assign(proto, { showModal, close }));

  /** Como lo usan las pantallas: montado sólo mientras se ve. */
  function Pantalla({ alCerrar, antesDeCerrar }: { alCerrar?: () => void; antesDeCerrar?: () => void }) {
    const [ver, setVer] = useState(false);
    const [conBoton, setConBoton] = useState(true);
    const cerrar = () => {
      antesDeCerrar?.();
      alCerrar?.();
      setVer(false);
    };
    return (
      <>
        {conBoton && <button onClick={() => setVer(true)}>Abrir</button>}
        <button>Otro</button>
        {ver && (
          <Dialog open onClose={cerrar} title="Editar" footer={<button onClick={cerrar}>Cancelar</button>}>
            <input aria-label="Nombre" />
            <button onClick={() => { setConBoton(false); setVer(false); }}>Borrar</button>
          </Dialog>
        )}
      </>
    );
  }
  const abrir = () => {
    const boton = screen.getByText("Abrir");
    boton.focus();
    fireEvent.click(boton);
    expect(document.activeElement).not.toBe(boton);
    return boton;
  };

  it.each([
    ["Esc", () => pressEsc(dialog())],
    ["la X", async () => void fireEvent.click(screen.getByRole("button", { name: "Cerrar", hidden: true }))],
    ["Cancelar", async () => void fireEvent.click(screen.getByText("Cancelar"))],
  ])("con %s, desmontado por la pantalla: vuelve al botón y avisa una sola vez", async (_que, cerrar) => {
    const alCerrar = vi.fn();
    render(<Pantalla alCerrar={alCerrar} />);
    const boton = abrir();
    await cerrar();
    await tick();
    expect(screen.queryByText("Editar")).toBeNull();
    expect(document.activeElement).toBe(boton);
    expect(alCerrar).toHaveBeenCalledTimes(1);
  });

  it("si la pantalla ya llevó el foco a otro lado, no lo roba", async () => {
    render(<Pantalla antesDeCerrar={() => screen.getByText("Otro").focus()} />);
    abrir();
    fireEvent.click(screen.getByText("Cancelar"));
    await tick();
    expect(document.activeElement).toBe(screen.getByText("Otro"));
  });

  it("si el botón que lo abrió ya no está, no falla", async () => {
    render(<Pantalla />);
    abrir();
    fireEvent.click(screen.getByText("Borrar"));
    await tick();
    expect(screen.queryByText("Editar")).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it("en modo estricto se abre, no se cierra solo y el foco vuelve igual", async () => {
    const alCerrar = vi.fn();
    render(<StrictMode><Pantalla alCerrar={alCerrar} /></StrictMode>);
    const boton = abrir();
    await tick();
    expect(dialog().open).toBe(true);
    expect(alCerrar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Cancelar"));
    await tick();
    expect(document.activeElement).toBe(boton);
    expect(alCerrar).toHaveBeenCalledTimes(1);
  });

  it("una pantalla que se suspende y vuelve conserva el diálogo abierto", async () => {
    let listo!: () => void;
    let espera: Promise<void> | null = null;
    const Contenido = () => {
      if (espera) use(espera);
      return null;
    };
    const alCerrar = vi.fn();
    const ver = () => (
      <Suspense fallback="esperando">
        <Dialog open onClose={alCerrar} title="Editar">contenido</Dialog>
        <Contenido />
      </Suspense>
    );
    const { rerender } = render(ver());
    expect(dialog().open).toBe(true);
    espera = new Promise((r) => (listo = r));
    await act(async () => rerender(ver()));
    expect(screen.getByText("esperando")).toBeTruthy();
    await act(async () => listo());
    await tick();
    expect(dialog().open).toBe(true);
    expect(alCerrar).not.toHaveBeenCalled();
  });

  describe("varios abiertos y una pantalla que se suspende y vuelve", () => {
    let listo!: () => void;
    let espera: Promise<void> | null = null;
    const Contenido = () => {
      if (espera) use(espera);
      return null;
    };
    const D = ({ title, open = true, children }: { title: string; open?: boolean; children?: ReactNode }) => (
      <Dialog open={open} onClose={() => {}} title={title}>
        {children ?? "contenido"}
      </Dialog>
    );
    /** Los abre de a uno, suspende y vuelve. Devuelve en qué orden se reabrieron: el último queda arriba. */
    async function idaYVuelta(ver: (abiertos: number) => ReactNode, alVolver = 2) {
      const pantalla = (n: number) => (
        <Suspense fallback="esperando">
          {ver(n)}
          <Contenido />
        </Suspense>
      );
      espera = null;
      const { rerender } = render(pantalla(1));
      rerender(pantalla(2));
      const orden: string[] = [];
      const abrirModal = proto.showModal;
      proto.showModal = function () {
        orden.push(this.querySelector("h2")!.textContent!);
        abrirModal.call(this);
      };
      try {
        espera = new Promise((r) => (listo = r));
        await act(async () => rerender(pantalla(2)));
        expect(screen.getByText("esperando")).toBeTruthy();
        if (alVolver !== 2) await act(async () => rerender(pantalla(alVolver)));
        await act(async () => listo());
        await tick();
      } finally {
        proto.showModal = abrirModal;
      }
      return orden;
    }

    it("anidados: el de adentro queda arriba del de afuera", async () => {
      expect(await idaYVuelta((n) => <D title="Afuera"><D title="Adentro" open={n > 1} /></D>)).toEqual(["Afuera", "Adentro"]);
      expect(dialog("Afuera").open && dialog("Adentro").open).toBe(true);
    });

    it("hermanos: arriba queda el último que se había abierto, aunque esté antes en la página", async () => {
      expect(await idaYVuelta((n) => <><D title="Segundo" open={n > 1} /><D title="Primero" /></>)).toEqual(["Primero", "Segundo"]);
    });

    it("el que se cerró mientras tanto no vuelve", async () => {
      await idaYVuelta((n) => <D title="Afuera"><D title="Adentro" open={n > 1} /></D>, 1);
      expect(dialog("Afuera").open).toBe(true);
      expect(dialog("Adentro").open).toBe(false);
    });
  });
});
