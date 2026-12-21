// Temas de correo: los mismos colores de `src/themes/*.css` y `src/styles/tokens.css` (tema claro), pero como
// valores fijos. Los clientes de correo no soportan variables CSS ni modo oscuro confiable.

import { paletteEmailLogo } from "./paletteLogo";

/** `ui` es la identidad de la propia librería: la usa la galería de gen-ui. Las demás, cada producto. */
export type EmailBrand = "ui" | "gen" | "genstock" | "genwork" | "palette";

/**
 * Logotipo dibujado. Los clientes de correo no muestran SVG y Gmail descarta las imágenes `data:`: va como PNG adjunto y el
 * correo lo nombra por su `cid`. **Quien manda el correo tiene que adjuntarlo** (`emailAttachments`).
 */
export type EmailLogo = {
  cid: string;
  filename: string;
  contentType: string;
  /** Lo que se lee si el cliente no muestra imágenes. */
  alt: string;
  width: number;
  height: number;
  base64: string;
};

export type EmailTheme = {
  /** Color de la marca: botones y detalles. */
  accent: string;
  /** Marca sobre fondo claro con contraste para texto (logotipo, enlaces). */
  accentText: string;
  /** Texto sobre `accent`. */
  onAccent: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  /** Producto al lado del logotipo `›gen` (`›genstock`). El ámbito `gen` va solo con `›gen`. */
  product?: string;
  /** Marcas con logotipo propio: reemplaza al de texto. */
  logo?: EmailLogo;
};

const base = {
  bg: "#f4f5f8",
  surface: "#ffffff",
  text: "#111118",
  muted: "#5c5c70",
  border: "#d2d6de",
};

export const emailThemes: Record<EmailBrand, EmailTheme> = {
  ui: { ...base, accent: "#f97316", accentText: "#c2410c", onAccent: "#171717", product: "ui" },
  gen: { ...base, accent: "#e52713", accentText: "#c8200e", onAccent: "#ffffff" },
  genstock: { ...base, accent: "#13e28e", accentText: "#087a4c", onAccent: "#0c0c0c", product: "stock" },
  genwork: { ...base, accent: "#3b5bfa", accentText: "#3b5bfa", onAccent: "#ffffff", product: "work" },
  palette: { ...base, accent: "#5c0f32", accentText: "#5c0f32", onAccent: "#ffffff", logo: paletteEmailLogo },
};

/** Un adjunto que el HTML del correo usa por su `cid`. La forma es la de nodemailer. */
export type EmailAttachment = { filename: string; cid: string; content: string; encoding: "base64"; contentType: string; contentDisposition: "inline" };

/** Lo que hay que adjuntar al mandar un correo de esa marca: su logotipo dibujado, o nada si el suyo es de texto. */
export function emailAttachments(marca: EmailBrand): EmailAttachment[] {
  const { logo } = emailThemes[marca];
  if (!logo) return [];
  const { filename, cid, base64, contentType } = logo;
  return [{ filename, cid, content: base64, encoding: "base64", contentType, contentDisposition: "inline" }];
}

/** Montserrat si el cliente la tiene; si no, la del sistema. Los correos no cargan fuentes web de forma confiable. */
export const emailFont = 'Montserrat, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
