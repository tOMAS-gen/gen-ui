import { useEffect, useState } from "react";
import { render } from "react-email";
import {
  EmailButton,
  EmailCode,
  EmailDivider,
  EmailHeading,
  EmailLayout,
  EmailLink,
  EmailText,
  emailAttachments,
  type EmailBrand,
} from "../../../src/email";

const ENLACE = "https://saas.gen.net.ar/crear-contrasena?token=ejemplo";

/** Como el resto del catálogo, el ejemplo principal usa la identidad de gen-ui. */
export const MARCA_GALERIA: EmailBrand = "ui";

/** Invitación de ejemplo: usa todas las piezas de `@gen/ui/email`. */
export function EjemploInvitacion({ marca = MARCA_GALERIA }: { marca?: EmailBrand }) {
  return (
    <EmailLayout marca={marca} preview="Te invitaron al panel de ›gen">
      <EmailHeading>Te invitaron al panel</EmailHeading>
      <EmailText>Hola, Tomi. Para entrar, creá tu contraseña con el botón de abajo.</EmailText>
      <EmailButton href={ENLACE}>Crear contraseña</EmailButton>
      <EmailText muted>El enlace sirve una sola vez y vence en 24 horas.</EmailText>
      <EmailDivider />
      <EmailText muted>Si el botón no funciona, copiá este enlace en el navegador:</EmailText>
      <EmailCode>{ENLACE}</EmailCode>
      <EmailText muted>
        ¿Necesitás ayuda? Mirá <EmailLink href="https://saas.gen.net.ar/ayuda">cómo entrar al panel</EmailLink>.
      </EmailText>
    </EmailLayout>
  );
}

/** El navegador no tiene los adjuntos del correo: en la vista previa, cada `cid:` pasa a la imagen misma. */
export function conAdjuntosALaVista(html: string, marca: EmailBrand): string {
  return emailAttachments(marca).reduce(
    (listo, { cid, contentType, content }) => listo.replaceAll(`cid:${cid}`, `data:${contentType};base64,${content}`),
    html,
  );
}

/** Vista previa del correo como lo arma React Email (el mismo HTML que se envía), dentro de un iframe. */
function VistaPrevia({ marca, title }: { marca: EmailBrand; title: string }) {
  const [html, setHtml] = useState("");

  useEffect(() => {
    let vigente = true;
    render(<EjemploInvitacion marca={marca} />).then((resultado) => {
      if (vigente) setHtml(conAdjuntosALaVista(resultado, marca));
    });
    return () => {
      vigente = false;
    };
  }, [marca]);

  return <iframe className="email-examples-frame" title={title} srcDoc={html} />;
}

/** El correo con logotipo de texto y, abajo, con uno dibujado, que viaja como imagen adjunta. */
export function EmailExamples() {
  return (
    <div className="email-examples">
      <VistaPrevia marca={MARCA_GALERIA} title="Correo de invitación" />
      <VistaPrevia marca="palette" title="Correo con logotipo dibujado (Palette Studio)" />
    </div>
  );
}
