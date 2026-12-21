// @vitest-environment node
// Los correos se arman del lado del servidor (react-dom/server), sin DOM.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { render, toPlainText } from "react-email";
import { describe, expect, it } from "vitest";
import {
  EmailButton,
  EmailCode,
  EmailDivider,
  EmailHeading,
  EmailLayout,
  EmailLink,
  EmailText,
  emailAttachments,
  emailThemes,
  type EmailBrand,
} from "../src/email";
import { conAdjuntosALaVista, EjemploInvitacion, MARCA_GALERIA } from "../playground/src/examples/EmailExamples";

const AVISO = "Este es un correo automático, no lo respondas.";

function Ejemplo({ marca }: { marca: EmailBrand }) {
  return (
    <EmailLayout marca={marca} preview="Vista previa del correo">
      <EmailHeading>Hola, Tomi</EmailHeading>
      <EmailText>Te invitaron al panel de ›gen.</EmailText>
    </EmailLayout>
  );
}

describe("emailThemes", () => {
  it("toma los colores de los temas de la librería", () => {
    expect(emailThemes.gen.accent).toBe("#e52713");
    expect(emailThemes.genstock.accent).toBe("#13e28e");
    expect(emailThemes.genwork.accent).toBe("#3b5bfa");
    expect(emailThemes.ui.accent).toBe("#f97316");
  });

  it("usa colores fijos, sin variables CSS (los clientes de correo no las soportan)", () => {
    for (const tema of Object.values(emailThemes)) {
      for (const valor of Object.values(tema)) {
        if (typeof valor === "string") expect(valor).not.toContain("var(");
      }
    }
  });
});

describe("EmailLayout", () => {
  it.each(["ui", "gen", "genstock", "genwork"] as const)("arma el correo de %s con su color y el aviso al pie", async (marca) => {
    const html = await render(<Ejemplo marca={marca} />);

    expect(html).toContain('lang="es"');
    expect(html).toContain(emailThemes[marca].accentText);
    expect(html).toContain("›gen");
    expect(html).toContain(AVISO);
    expect(html).not.toContain("var(");
  });

  it("muestra el producto al lado del logotipo, salvo en gen", async () => {
    const gen = await render(<Ejemplo marca="gen" />);
    const genstock = await render(<Ejemplo marca="genstock" />);

    expect(genstock).toContain(">stock<");
    expect(gen).not.toContain(">saas<");
  });

  it("lleva el texto de vista previa", async () => {
    const html = await render(<Ejemplo marca="gen" />);
    expect(html).toContain("Vista previa del correo");
  });

  it("la versión en texto conserva el título, el texto y el aviso", async () => {
    const texto = toPlainText(await render(<Ejemplo marca="gen" />));

    // En la versión en texto los títulos van en mayúsculas (convención de html-to-text).
    expect(texto).toContain("HOLA, TOMI");
    expect(texto).toContain("Te invitaron al panel de ›gen.");
    expect(texto).toContain(AVISO);
  });
});

const ENLACE = "https://saas.gen.net.ar/crear-contrasena?token=abc123";

function ConPiezas({ marca }: { marca: EmailBrand }) {
  return (
    <EmailLayout marca={marca} preview="Piezas">
      <EmailButton href={ENLACE}>Crear contraseña</EmailButton>
      <EmailDivider />
      <EmailCode>{ENLACE}</EmailCode>
    </EmailLayout>
  );
}

describe("marca con logotipo dibujado (palette)", () => {
  it("lleva el logotipo como imagen adjunta, con su nombre si no se ven imágenes, y nada de ›gen", async () => {
    const html = await render(<Ejemplo marca="palette" />);
    const [adjunto] = emailAttachments("palette");

    expect(html).toContain(`src="cid:${adjunto.cid}"`);
    expect(html).toContain('alt="Palette Studio"');
    // El ejemplo nombra «›gen» en su texto: lo que no va es el logotipo.
    expect(html).not.toContain(">›gen<");
    expect(html).toContain(AVISO);
    expect(html).not.toContain("var(");
  });

  it("el adjunto es un PNG al triple del tamaño en que se muestra", () => {
    const [{ content, encoding, contentDisposition }] = emailAttachments("palette");
    const png = Buffer.from(content, encoding);
    const { width, height } = emailThemes.palette.logo!;

    expect(contentDisposition).toBe("inline");
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width * 3, height * 3]);
  });

  it("las marcas con logotipo de texto no adjuntan nada", () => {
    for (const marca of ["ui", "gen", "genstock", "genwork"] as const) expect(emailAttachments(marca)).toEqual([]);
  });

  it("el botón usa el borravino con texto blanco", async () => {
    const html = await render(<ConPiezas marca="palette" />);
    expect(html).toContain("background-color:#5c0f32");
    expect(html).toContain("color:#ffffff");
  });
});

describe("EmailButton", () => {
  it.each(["gen", "genstock", "genwork"] as const)("en %s usa el color de la marca y su texto encima", async (marca) => {
    const html = await render(<ConPiezas marca={marca} />);
    const tema = emailThemes[marca];

    expect(html).toContain(`href="${ENLACE.replaceAll("&", "&amp;")}"`);
    expect(html).toContain(`background-color:${tema.accent}`);
    expect(html).toContain(`color:${tema.onAccent}`);
    expect(html).toContain("Crear contraseña");
  });

  it("en la versión en texto queda el enlace, para quien no ve HTML", async () => {
    const texto = toPlainText(await render(<ConPiezas marca="gen" />));
    expect(texto).toContain(ENLACE);
  });
});

describe("EmailLink", () => {
  const PAGINA = "https://genstock.ar/descargas";
  const correo = (marca: EmailBrand, texto?: string) => (
    <EmailLayout marca={marca} preview="Enlace">
      <EmailText>
        Descargala de <EmailLink href={PAGINA}>{texto}</EmailLink>
      </EmailText>
    </EmailLayout>
  );

  it.each(["gen", "genstock", "genwork"] as const)("en %s es un <a> subrayado con el color de enlace de la marca", async (marca) => {
    const html = await render(correo(marca));
    const enlace = html.match(/<a [^>]*>[^<]*<\/a>/)?.[0] ?? "";

    expect(enlace).toContain(`href="${PAGINA}"`);
    expect(enlace).toContain(`color:${emailThemes[marca].accentText}`);
    expect(enlace).toContain("text-decoration:underline");
    expect(enlace).not.toContain("text-decoration-line:none");
    expect(enlace).toContain(`>${PAGINA}</a>`);
  });

  it("en la versión en texto queda la dirección, con o sin texto propio", async () => {
    expect(toPlainText(await render(correo("gen")))).toContain(PAGINA);
    const conTexto = toPlainText(await render(correo("gen", "la página de descargas"))).replace(/\s+/g, " ");
    expect(conTexto).toContain("la página de descargas");
    expect(conTexto).toContain(PAGINA);
  });

  const suelto = (href: string, texto: string) =>
    render(
      <EmailLayout marca="gen" preview="Enlace">
        <EmailLink href={href}>{texto}</EmailLink>
      </EmailLayout>,
    );

  it.each(["javascript:alert(1)", " JaVaScRiPt:alert(1)", "data:text/html,hola", "//genstock.ar", "/descargas"])(
    "con %s queda el texto, sin enlace",
    async (href) => {
      const html = await suelto(href, "ver más");
      expect(html).toContain("ver más");
      expect(html).not.toContain("<a ");
      expect(html).not.toContain(href);
    },
  );

  it("escapa la dirección y el texto", async () => {
    const html = await suelto('https://genstock.ar/?a=1&b="><script>', "<b>ver</b>");
    expect(html).toContain('href="https://genstock.ar/?a=1&amp;b=&quot;&gt;&lt;script&gt;"');
    expect(html).toContain("&lt;b&gt;ver&lt;/b&gt;</a>");
    expect(html).not.toContain("<script>");
  });
});

describe("EmailCode", () => {
  it("muestra el código en letra de ancho fijo, con borde del tema", async () => {
    const html = await render(<ConPiezas marca="genwork" />);

    // Las comillas del nombre de la fuente salen como &quot; en el HTML.
    expect(html).toMatch(/font-family:[^>]*monospace/);
    expect(html).toContain(`border:1px solid ${emailThemes.genwork.border}`);
    expect(html).toContain(">https://saas.gen.net.ar/crear-contrasena?token=abc123<");
  });
});

describe("EmailDivider", () => {
  it("es una línea con el color de borde del tema", async () => {
    const html = await render(<ConPiezas marca="gen" />);
    expect(html).toMatch(new RegExp(`<hr[^>]*${emailThemes.gen.border}`));
  });
});

describe("correo de ejemplo de la galería", () => {
  it("el ejemplo principal usa el tema UI, como el resto del catálogo", () => {
    expect(MARCA_GALERIA).toBe("ui");
  });

  it("en la vista previa el logotipo adjunto se ve: no queda ningún cid suelto", async () => {
    const html = conAdjuntosALaVista(await render(<EjemploInvitacion marca="palette" />), "palette");
    expect(html).toContain('src="data:image/png;base64,');
    expect(html).not.toContain("cid:");
  });

  it("la invitación se arma con todas las piezas y el logotipo ›genui", async () => {
    const html = await render(<EjemploInvitacion />);

    expect(html).toContain(emailThemes.ui.accent);
    expect(html).toContain(">ui<");
    expect(html).toContain("Crear contraseña");
    expect(html).toContain("Este es un correo automático, no lo respondas.");
  });
});

describe("compilación en la app", () => {
  it("cada .tsx de src/email declara JSX automático: tsx y esbuild compilan node_modules sin el tsconfig de la app", () => {
    const dir = path.resolve(__dirname, "../src/email");
    const sinPragma = readdirSync(dir)
      .filter((nombre) => nombre.endsWith(".tsx"))
      .filter((nombre) => !readFileSync(path.join(dir, nombre), "utf8").startsWith("/** @jsxRuntime automatic */"));

    expect(sinPragma).toEqual([]);
  });
});

describe("dependencias", () => {
  it("fuera de src/email nada importa react-email: las apps que solo usan la interfaz no lo necesitan", () => {
    const raiz = path.resolve(__dirname, "../src");
    const archivos = (dir: string): string[] =>
      readdirSync(dir).flatMap((nombre) => {
        const ruta = path.join(dir, nombre);
        return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
      });

    const conReactEmail = archivos(raiz)
      .filter((ruta) => !ruta.startsWith(path.join(raiz, "email")) && /\.(ts|tsx)$/.test(ruta))
      .filter((ruta) => /from ["']react-email["']/.test(readFileSync(ruta, "utf8")));

    expect(conReactEmail).toEqual([]);
  });
});
