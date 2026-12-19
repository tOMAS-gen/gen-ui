/** @jsxRuntime automatic */
import type { ReactNode } from "react";
import { Link } from "react-email";
import { useEmailTheme } from "./EmailLayout";

/**
 * Enlace dentro de un párrafo (`EmailText`), para lo que no es la acción principal (esa es `EmailButton`). Va con el color
 * de la marca y subrayado, con estilos en línea (Outlook y Gmail). Sin `children` muestra la dirección; en la versión en
 * texto del correo la dirección queda siempre. Solo enlaza direcciones `http://` o `https://` completas; con cualquier otra
 * (`javascript:`, `data:`, relativa) queda el texto sin enlace.
 */
export function EmailLink({ href, children }: { href: string; children?: ReactNode }) {
  const theme = useEmailTheme();
  if (!/^https?:\/\//i.test(href)) return <>{children ?? href}</>;
  return (
    <Link
      href={href}
      style={{
        color: theme.accentText,
        // `Link` trae `text-decoration-line: none`: se pisa también para los clientes que no leen la forma corta.
        textDecorationLine: "underline",
        textDecoration: "underline",
        wordBreak: "break-word",
      }}
    >
      {children ?? href}
    </Link>
  );
}
